from .schemas import Lesson, Question, Resource, Graph, SourceFile

REGISTRY={
 'react':('React documentation','https://react.dev/learn','Rendering and component composition'),
 'next':('Next.js documentation','https://nextjs.org/docs','Routing and rendering boundaries'),
 'express':('Express documentation','https://expressjs.com/','HTTP routing and middleware'),
 'typescript':('TypeScript handbook','https://www.typescriptlang.org/docs/handbook/intro.html','Types and module boundaries'),
 '@prisma/client':('Prisma documentation','https://www.prisma.io/docs','Queries, schemas and data modeling'),
 'bullmq':('BullMQ documentation','https://docs.bullmq.io/','Jobs, workers and retry behavior'),
 'redis':('Redis documentation','https://redis.io/docs/latest/','Data structures and cache semantics'),
 'vitest':('Vitest documentation','https://vitest.dev/guide/','Testing behavior and assertions'),
 'commander':('Commander documentation','https://github.com/tj/commander.js#readme','Command-line parsing'),
}
CONCEPTS={
 'frontend':('Component composition','A component separates a reusable part of the interface. Imports show which implementations it depends on; they do not prove when a component renders.','Smaller components improve reuse but add interfaces to maintain.','An imported component is not necessarily rendered on every request.'),
 'api route':('Request boundaries','A route connects an HTTP method and URL to a handler. Inspect the handler and middleware to understand validation, authorization and response behavior.','A thin route separates transport details from reusable logic, but too many layers can obscure control flow.','A route declaration alone does not prove authentication or input validation.'),
 'worker':('Asynchronous processing','A worker processes tasks separately from the caller. Inspect the queue API and its consumers to determine acknowledgement and retry behavior.','Background work improves responsiveness but requires explicit failure and duplicate-processing policies.','Using a queue does not automatically guarantee exactly-once processing.'),
 'database':('Persistence boundaries','A persistence layer translates application operations into stored state. Query calls identify a data boundary; transaction and isolation guarantees require additional evidence.','Centralized persistence logic simplifies consistency but can create a coupling point.','An installed database client does not prove that every write is transactional.'),
 'middleware':('Cross-cutting behavior','Middleware runs around request handling. Its ordering determines which checks and transformations run before a handler.','Shared middleware reduces duplication, but hidden ordering can make behavior harder to trace.','A file named middleware does not prove it protects every route.'),
 'utility module':('Module boundaries','A module exports functionality for other modules to import. An import is a dependency relationship, not proof of a runtime call or its timing.','A narrow public interface reduces coupling; excessive fragmentation adds navigation overhead.','An import graph is not a runtime trace.'),
 'service':('Separating responsibilities','A service module groups application operations behind an interface. Read its callers and effects before deciding whether the boundary is useful.','Separation enables reuse and testing while adding indirection.','A service name does not prove a separately deployed microservice.'),
 'configuration':('Configuration as an interface','Configuration records dependency and tool choices. Distinguish a declared dependency from an actual source import.','Centralized settings improve consistency but need validation and safe defaults.','A manifest entry proves installation intent, not runtime usage.'),
}

def education(graph:Graph,files:list[SourceFile],technologies:list,evidence:list=()):
    resources=[Resource(id='resource-modules',title='JavaScript modules — MDN',url='https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules',relevance='Understand the import relationships extracted from this repository.',technology='JavaScript')]
    for tech in technologies:
        if tech.name in REGISTRY:
            title,url,relevance=REGISTRY[tech.name]
            resources.append(Resource(id=f'resource-{len(resources)}',title=title,url=url,relevance=relevance,technology=tech.name))
    lessons=[];questions=[];interviews=[]
    source_nodes=[n for n in graph.nodes if n.fileId][:10]
    for index,node in enumerate(source_nodes):
        title,explanation,tradeoff,misconception=CONCEPTS.get(node.type,CONCEPTS['utility module'])
        source=next(f for f in files if f.id==node.fileId)
        dependencies=[e for e in graph.edges if e.source==node.id]
        lesson=Lesson(id=f'lesson-{node.id}',title=f'{title}: {node.label}',objective=f'Explain the responsibility and dependencies of {source.path}.',concept=title,explanation=explanation,application=f'The parsed source at {source.path} contains {len(source.symbols)} named symbols and {len(dependencies)} resolved dependencies. Inspect the cited source before drawing conclusions about runtime behavior.',tradeoff=tradeoff,misconception=misconception,checkpoint=f'Which source file supports the component “{node.label}”?',prerequisites=[lessons[0].id] if index else [],nodeIds=[node.id],evidenceIds=node.evidenceIds,resourceIds=[r.id for r in resources[:3]])
        lessons.append(lesson)
        alternatives=[f.path for f in files if f.id!=source.id][:3]
        options=[source.path]+alternatives
        if len(options)>1:
            # Rotate deterministically so correct answers are not always first.
            shift=index%len(options);options=options[shift:]+options[:shift]
            questions.append(Question(id=f'quiz-{node.id}',moduleId=lesson.id,kind='component',prompt=lesson.checkpoint,options=options,correctIndex=options.index(source.path),explanation=f'{node.label} is mapped to {source.path}. Open the source reference to check its exports and imports.',rubric=['Identify the exact implementation file.'],evidenceIds=node.evidenceIds))
        questions.append(Question(id=f'reason-{node.id}',moduleId=lesson.id,kind='reasoning',prompt=f'Explain one dependency or responsibility of {source.path}. What does the evidence establish, and what remains unknown?',explanation=misconception,rubric=['Cite a concrete symbol or import.','Separate verified code behavior from inference.','Describe one trade-off or failure case.'],evidenceIds=node.evidenceIds))
        if source.symbols:
            symbol=source.symbols[0]
            symbol_evidence=[e.id for e in evidence if e.path==source.path and e.startLine==symbol.startLine and e.endLine==symbol.endLine]
            if symbol_evidence:questions.append(Question(id=f'code-{node.id}',moduleId=lesson.id,kind='code-comprehension',prompt=f'Read {symbol.name} in {source.path} (lines {symbol.startLine}–{symbol.endLine}). Identify its inputs, observable result and one side effect or explicitly state that none is evident.',explanation='Follow the implementation rather than inferring behavior from the symbol name.',rubric=['Identify actual parameters or captured values.','Trace a return value or observable effect.','Distinguish evidence from behavior that requires a runtime test.'],evidenceIds=symbol_evidence))
        if dependencies:
            dependency=dependencies[0]
            destination=next(n for n in graph.nodes if n.id==dependency.target)
            questions.append(Question(id=f'scenario-{node.id}',moduleId=lesson.id,kind='scenario',prompt=f'Suppose {destination.label}, imported by {source.path}, becomes unavailable. Which boundary would you inspect first, and what test would distinguish handled failure from an uncaught failure?',explanation='The import establishes a dependency; inspect actual calls and error handling before asserting a failure outcome.',rubric=['Name the cited dependency boundary.','Identify a source-supported safeguard or explicitly mark it unknown.','Propose a test with a concrete failure and expected observation.'],evidenceIds=dependency.evidenceIds))
            questions.append(Question(id=f'trace-{node.id}',moduleId=lesson.id,kind='trace',prompt=f'Trace the static relationship from {source.path} to {destination.label}. What declaration proves it, and why does this relationship not establish execution order?',explanation=dependency.explanation,rubric=['Identify the exact import declaration.','Explain the direction of the dependency.','Avoid claiming an observed runtime trace.'],evidenceIds=dependency.evidenceIds))
        interviews.append(Question(id=f'interview-{node.id}',moduleId=lesson.id,kind='written',prompt=f'Walk me through {source.path}. What responsibility does it own, which dependencies does it rely on, and how would you test that boundary?',explanation=f'Start with the actual imports and named symbols in {source.path}. Explain observable behavior before proposing alternatives.',rubric=['Technical correctness','Repository-specific evidence','Architectural reasoning','Communication clarity'],evidenceIds=node.evidenceIds))
    return lessons,questions,interviews,resources
