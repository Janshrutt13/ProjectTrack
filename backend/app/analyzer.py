import hashlib,json
from datetime import datetime,timezone
from pathlib import PurePosixPath
from .schemas import AnalysisBundle,Evidence,Node,Edge,Graph,SourceFile,Technology,Flow,FlowStep,Coverage
from .repository import Snapshot
from .parser import JavaScriptAnalyzer,SOURCE_EXT,resolve_import
from .education import education
from .security import AnalysisError

def stable(prefix:str,value:str)->str:return prefix+'-'+hashlib.sha256(value.encode()).hexdigest()[:14]

TECH_CATEGORY={'react':'Frontend','next':'Frontend','vue':'Frontend','express':'Backend','fastify':'Backend','@prisma/client':'Database','mongoose':'Database','pg':'Database','redis':'Database','bullmq':'Infrastructure','vitest':'Testing','jest':'Testing','typescript':'Infrastructure','commander':'Backend'}

def analyze_snapshot(snapshot:Snapshot,fixture:bool=False)->AnalysisBundle:
    parser=JavaScriptAnalyzer();parsed={};evidence=[];files=[];nodes=[];edges=[];warnings=list(snapshot.warnings);unresolved=[]
    def proof(path,line=1,end=None,explanation='Source implementation'):
        end=end or line; eid=stable('ev',f'{path}:{line}:{end}')
        if not any(e.id==eid for e in evidence):evidence.append(Evidence(id=eid,path=path,startLine=line,endLine=end,commitSha=snapshot.sha,explanation=explanation))
        return eid
    # Supported code plus context is retained; other languages are explicitly limited.
    for path,content in snapshot.files.items():
        if PurePosixPath(path).suffix in SOURCE_EXT:parsed[path]=parser.parse(path,content)
    for path,content in snapshot.files.items():
        p=parsed.get(path); lower=path.lower(); role='utility module'
        if p:
            imports=[imp for imp,_ in p.imports]
            if any(imp in ('react','react-dom','react-dom/client','next') for imp in imports) or lower.endswith(('.jsx','.tsx')):role='frontend'
            if p.routes:role='api route'
            elif 'middleware' in lower:role='middleware'
            elif any('worker' in fn.lower() for fn,_ in p.calls) or 'worker' in lower:role='worker'
            elif any(imp in ('@prisma/client','mongoose','pg','mysql2') for imp in imports):role='database'
            elif 'service' in lower:role='service'
        else:role='configuration'
        eid=proof(path,1,min(len(content.split('\n')),50))
        fid=stable('file',path); reasons=[]
        if PurePosixPath(path).stem in ('main','index','app','server','cli'):reasons.append('Conventional entry-point filename; verify invocation in configuration.')
        if p and p.routes:reasons.append('Contains statically recognized HTTP route declarations.')
        if p and p.imports:reasons.append(f'Contains {len(p.imports)} import declarations.')
        if not reasons:reasons.append('Provides source or configuration context for the repository.')
        files.append(SourceFile(id=fid,path=path,language='tsx' if path.endswith('.tsx') else 'typescript' if path.endswith('.ts') else 'javascript' if p else 'json' if path.endswith('.json') else 'text',content=content,role=role,reasons=reasons,symbols=p.symbols[:100] if p else [],evidenceIds=[eid]))
        if p:
            nodes.append(Node(id=fid,label=PurePosixPath(path).name,type=role,responsibility=f'{len(p.symbols)} named symbols; {len(p.imports)} imports. Role inferred from syntax and file conventions.',classification='inferred',evidenceIds=[eid],fileId=fid,group=path.split('/')[0] if '/' in path else 'root'))
            if p.errors:warnings.append(f'Parser found syntax errors in {path}; relationships may be incomplete.')
    paths=set(parsed)
    for path,p in parsed.items():
        for target,line in p.imports:
            source=stable('file',path); resolved=resolve_import(path,target,paths);eid=proof(path,line,explanation=f'Static import of {target}')
            if resolved:dest=stable('file',resolved)
            elif target.startswith('.') or target.startswith('@/') or target.startswith('~/'):
                unresolved.append(f'{path}: {target}');continue
            else:
                package='/'.join(target.split('/')[:2]) if target.startswith('@') else target.split('/')[0]
                dest=stable('dep',package)
                existing=next((n for n in nodes if n.id==dest),None)
                if existing:
                    if eid not in existing.evidenceIds:existing.evidenceIds.append(eid)
                else:nodes.append(Node(id=dest,label=package,type='external dependency',responsibility='Imported package or runtime module. Import does not establish remote network communication.',evidenceIds=[eid],group='Dependencies'))
            edge_id=stable('edge',f'{source}:{dest}')
            if not any(e.id==edge_id for e in edges):edges.append(Edge(id=edge_id,source=source,target=dest,type='IMPORTS',explanation=f'{path} imports {target}. This establishes a static dependency, not a runtime call.',evidenceIds=[eid]))
    techs={}
    for f in files:
        if PurePosixPath(f.path).name=='package.json':
            try:manifest=json.loads(f.content)
            except (ValueError,TypeError):continue
            if not isinstance(manifest,dict):continue
            for key in ('dependencies','devDependencies'):
                deps=manifest.get(key,{})
                if not isinstance(deps,dict):continue
                for name in list(deps)[:100]:
                    if name in TECH_CATEGORY:
                        declaration=next((line for line,text in enumerate(f.content.split('\n'),1) if json.dumps(name) in text),1)
                        techs[name]=Technology(name=name,category=TECH_CATEGORY[name],description='Declared in a dependency manifest; actual runtime usage is not established.',usage='installed',evidenceIds=[proof(f.path,declaration,explanation=f'Dependency manifest declaration of {name}')])
    for node in nodes:
        if node.type=='external dependency':
            name=node.label
            if name in TECH_CATEGORY or len(techs)<25:techs[name]=Technology(name=name,category=TECH_CATEGORY.get(name,'External dependencies'),description='A source import was found. Refer to the cited declaration; execution and deployment are not verified.',usage='imported',evidenceIds=node.evidenceIds)
    graph=Graph(nodes=nodes,edges=edges,groups=sorted({n.group for n in nodes}))
    # Knowledge graph includes actual named symbols and route declarations.
    kg_nodes=list(nodes);kg_edges=list(edges)
    for path,p in parsed.items():
        parent=stable('file',path)
        for symbol in p.symbols[:100]:
            eid=proof(path,symbol.startLine,symbol.endLine,f'{symbol.kind} {symbol.name}')
            sid=stable('symbol',f'{path}:{symbol.startLine}:{symbol.name}')
            kg_nodes.append(Node(id=sid,label=symbol.name,type=symbol.kind,responsibility='Named syntax node extracted by Tree-sitter.',evidenceIds=[eid],fileId=parent,group=path))
            kg_edges.append(Edge(id=stable('contains',sid),source=parent,target=sid,type='CONTAINS',explanation='This file declares the named symbol.',evidenceIds=[eid]))
        for route,line in p.routes:
            eid=proof(path,line,explanation='HTTP-style method call with a literal path; receiver identity is not type-checked.')
            rid=stable('route',f'{path}:{line}:{route}')
            kg_nodes.append(Node(id=rid,label=route,type='api route',responsibility='HTTP-style route candidate; confirm framework receiver in source.',classification='inferred',evidenceIds=[eid],fileId=parent,group=path))
            kg_edges.append(Edge(id=stable('route-edge',rid),source=parent,target=rid,type='CONTAINS',explanation='The source contains this route-shaped call.',classification='inferred',evidenceIds=[eid]))
    incoming={n.id:sum(e.target==n.id for e in edges) for n in nodes}
    for file in files:
        if incoming.get(file.id):file.reasons.append(f'Imported by {incoming[file.id]} other analyzed modules.')
    files.sort(key=lambda f:(f.path not in parsed,-incoming.get(f.id,0),-len(f.reasons),f.path))
    # Walk dependency paths, explicitly not runtime traces.
    flows=[]
    for source in [n for n in nodes if n.fileId][:8]:
        chain=[source];used={source.id}
        for _ in range(5):
            outgoing=next((e for e in edges if e.source==chain[-1].id and e.target not in used),None)
            if not outgoing:break
            node=next(n for n in nodes if n.id==outgoing.target);chain.append(node);used.add(node.id)
        if len(chain)>1:flows.append(Flow(id=stable('flow',source.id),title=f'Dependency walkthrough: {source.label}',description='Statically inferred dependency walkthrough, not a captured request trace. Import order does not imply execution order; arguments, return values and error propagation require source inspection.',steps=[FlowStep(nodeId=n.id,title=n.label,explanation=n.responsibility,evidenceIds=n.evidenceIds[:3]) for n in chain]))
    if len(kg_nodes)>5000 or len(kg_edges)>10000 or len(evidence)>10000:
        raise AnalysisError('repository_limit','Repository relationships exceed the supported graph size. Analyze a smaller repository.')
    lessons,questions,interviews,resources=education(graph,files,list(techs.values()),evidence)
    limits=['JavaScript / TypeScript syntax analysis only. Dynamic imports, aliases, reflection, runtime dispatch and cross-file call resolution may remain unresolved.','File roles and dependency walkthroughs are inferred. No repository code was executed.','Secret redaction is heuristic; inspect downloaded bundles before sharing them.']
    if not parsed:warnings.append('Unsupported language: no JavaScript or TypeScript source was found. Showing configuration and metadata only.')
    overview=f'{snapshot.repository.rsplit("/",1)[-1]} contains {len(parsed)} JavaScript/TypeScript source files and {len(edges)} resolved import relationships. '
    roles=sorted({n.type for n in nodes if n.fileId})
    overview+='Detected responsibilities: '+(', '.join(roles) or 'configuration only')+'. '
    if snapshot.description:overview+='Repository description (author supplied, not independently verified): '+snapshot.description
    else:overview+='Business purpose and user-facing capabilities require source interpretation; the deterministic analyzer does not infer product intent.'
    return AnalysisBundle(repository=snapshot.repository,branch=snapshot.branch,commitSha=snapshot.sha,analyzedAt=datetime.now(timezone.utc).isoformat(),fixture=fixture,overview=overview,techStack=list(techs.values()),architecture=graph,knowledgeGraph=Graph(nodes=kg_nodes,edges=kg_edges,groups=sorted({n.group for n in kg_nodes})),systemFlows=flows,importantCode=files,learningModules=lessons,assessmentQuestions=questions,interviewQuestions=interviews,resources=resources,evidence=evidence,analysisWarnings=warnings,coverageMetadata=Coverage(analyzedFiles=len(parsed),skippedFiles=snapshot.skipped,languages=sorted({'TypeScript' if p.endswith(('.ts','.tsx')) else 'JavaScript' for p in parsed}),unresolvedDependencies=unresolved,limitations=limits,partial=not bool(parsed) or any(p.errors for p in parsed.values())))

def validate_references(bundle:AnalysisBundle):
    files={f.path:f for f in bundle.importantCode};ev={e.id for e in bundle.evidence}
    def check(ids,pool):
        if any(i not in pool for i in ids):raise AnalysisError('invalid_analysis','Generated analysis contains invalid references.',502)
    for e in bundle.evidence:
        f=files.get(e.path)
        if not f or e.endLine<e.startLine or e.endLine>len(f.content.split('\n')) or e.commitSha!=bundle.commitSha:raise AnalysisError('invalid_analysis','Source evidence failed validation.',502)
    for g in (bundle.architecture,bundle.knowledgeGraph):
        ids={n.id for n in g.nodes}
        if len(ids)!=len(g.nodes):raise AnalysisError('invalid_analysis','Duplicate graph identifiers.',502)
        for n in g.nodes:check(n.evidenceIds,ev)
        for e in g.edges:check([e.source,e.target],ids);check(e.evidenceIds,ev)
    for flow in bundle.systemFlows:
        for step in flow.steps:check([step.nodeId],{n.id for n in bundle.architecture.nodes});check(step.evidenceIds,ev)
    modules={m.id for m in bundle.learningModules}
    for collection in (bundle.learningModules,bundle.assessmentQuestions,bundle.interviewQuestions,bundle.systemFlows,bundle.evidence,bundle.importantCode):
        if len({item.id for item in collection})!=len(collection):raise AnalysisError('invalid_analysis','Duplicate entity identifiers.',502)
    nodes={n.id for n in bundle.architecture.nodes};resources={r.id for r in bundle.resources}
    for module in bundle.learningModules:
        check(module.prerequisites,modules);check(module.evidenceIds,ev);check(module.nodeIds,nodes);check(module.resourceIds,resources)
    for q in bundle.assessmentQuestions+bundle.interviewQuestions:
        check([q.moduleId],modules);check(q.evidenceIds,ev)
        if q.options and (q.correctIndex is None or q.correctIndex<0 or q.correctIndex>=len(q.options)):raise AnalysisError('invalid_analysis','Invalid objective answer.',502)
        if not q.options and q.correctIndex is not None:raise AnalysisError('invalid_analysis','Written question cannot have an objective answer.',502)
    visiting=set();visited=set();lookup={m.id:m for m in bundle.learningModules}
    def visit(key):
        if key in visiting:raise AnalysisError('invalid_analysis','Cyclic learning prerequisites.',502)
        if key in visited:return
        visiting.add(key)
        for prerequisite in lookup[key].prerequisites:visit(prerequisite)
        visiting.remove(key);visited.add(key)
    for key in modules:visit(key)
