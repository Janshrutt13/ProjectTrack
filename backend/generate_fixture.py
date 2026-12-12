import json,hashlib
from pathlib import Path
from app.repository import Snapshot
from app.analyzer import analyze_snapshot,validate_references
from demo_content import enrich_demo
root=Path(__file__).parent/'tests/fixtures/field-notes'
files={p.relative_to(root).as_posix():p.read_text(encoding='utf-8') for p in sorted(root.rglob('*')) if p.is_file()}
sha=hashlib.sha1(json.dumps(files,sort_keys=True).encode()).hexdigest()
bundle=analyze_snapshot(Snapshot('local:field-notes','fixture',sha,files,0,[],'Source-only note-taking example for UI development and automated tests.'),fixture=True)
bundle=enrich_demo(bundle)
validate_references(bundle)
out=Path(__file__).parent.parent/'public/fixtures/field-notes.json'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(bundle.model_dump_json(indent=2),encoding='utf-8')
print(f'Wrote labeled fixture: {len(bundle.architecture.nodes)} nodes, {len(bundle.evidence)} source references')
