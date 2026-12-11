"""Tree-sitter extraction only. Imports establish dependency, never runtime ordering."""
from dataclasses import dataclass, field
from pathlib import PurePosixPath
import posixpath
from tree_sitter import Language, Parser
import tree_sitter_javascript as javascript
import tree_sitter_typescript as typescript
from .schemas import Symbol

SOURCE_EXT={'.js','.jsx','.ts','.tsx','.mjs','.cjs'}
@dataclass
class ParsedFile:
    symbols:list[Symbol]=field(default_factory=list)
    imports:list[tuple[str,int]]=field(default_factory=list)
    calls:list[tuple[str,int]]=field(default_factory=list)
    routes:list[tuple[str,int]]=field(default_factory=list)
    exports:list[tuple[str,int]]=field(default_factory=list)
    errors:bool=False

class JavaScriptAnalyzer:
    def parse(self,path:str,content:str)->ParsedFile:
        extension=PurePosixPath(path).suffix
        language=Language(typescript.language_tsx() if extension=='.tsx' else typescript.language_typescript() if extension=='.ts' else javascript.language())
        tree=Parser(language).parse(content.encode()); result=ParsedFile(errors=tree.root_node.has_error)
        stack=[tree.root_node]
        while stack:
            node=stack.pop();stack.extend(reversed(node.named_children))
            text=lambda n:n.text.decode('utf-8') if n else ''
            if node.type in ('function_declaration','class_declaration','method_definition','arrow_function','function_expression'):
                name=node.child_by_field_name('name')
                if name is None and node.parent and node.parent.type=='variable_declarator':name=node.parent.child_by_field_name('name')
                if name:result.symbols.append(Symbol(name=text(name),kind=node.type,startLine=node.start_point.row+1,endLine=node.end_point.row+1))
            if node.type in ('import_statement','export_statement'):
                source=node.child_by_field_name('source')
                if source:result.imports.append((text(source).strip('\'"'),node.start_point.row+1))
                if node.type=='export_statement':result.exports.append((text(node)[:100],node.start_point.row+1))
            if node.type=='call_expression':
                fn=text(node.child_by_field_name('function'));args=node.child_by_field_name('arguments')
                result.calls.append((fn,node.start_point.row+1))
                if fn in ('require','import') and args and args.named_children and args.named_children[0].type=='string':result.imports.append((text(args.named_children[0]).strip('\'"'),node.start_point.row+1))
                if args and args.named_children and args.named_children[0].type=='string' and fn.rsplit('.',1)[-1] in ('get','post','put','delete','patch','use'):
                    route=text(args.named_children[0]).strip('\'"')
                    if route.startswith('/'):result.routes.append((f'{fn}: {route}',node.start_point.row+1))
        return result

def resolve_import(path:str,target:str,paths:set[str])->str|None:
    if not target.startswith('.'): return None
    base=posixpath.normpath(posixpath.join(posixpath.dirname(path),target))
    variants=[base]+[base+e for e in ('.ts','.tsx','.js','.jsx','.mjs','.cjs')]+[base+'/index'+e for e in ('.ts','.tsx','.js','.jsx')]
    if base.endswith('.js'):variants.extend([base[:-3]+'.ts',base[:-3]+'.tsx'])
    return next((v for v in variants if v in paths),None)
