"""Authored offline teaching notes for the checked-in Field Notes source.

No provider calls. Evidence is resolved from the analyzer output, never invented.
"""
from app.schemas import Explanation, Flow, FlowStep

NOTES = {
    'README.md': (
        'The example’s documented scope',
        'The README identifies Field Notes as a controlled source-only fixture. It explicitly excludes a database schema, Redis connection configuration, authentication and deployment. These omissions limit what the analysis can conclude; they are not hidden implementations.',
        'What additional evidence would you need before recommending this example for production?'),
    'package.json': (
        'Declared dependencies versus working integrations',
        'The manifest declares React, Express, Prisma Client and BullMQ, with TypeScript as a development dependency. Declarations identify intended tools; imports corroborate usage. The manifest does not establish a running database, queue or deployment.',
        'Explain why a dependency declaration alone cannot establish that an external service is configured or reachable.'),
    'src/App.tsx': (
        'A controlled React form',
        'App keeps the title in React state. Submission prevents the browser default and calls createNote. The source does not await or catch that promise, display a pending state, or show a saved note. A successful request is not proof of a complete user experience.',
        'What would the user see if the network failed? Propose pending and error states without claiming they already exist.'),
    'src/client.ts': (
        'The HTTP boundary',
        'createNote POSTs JSON to /api/notes with the JSON content type. It checks response.ok before parsing the response body. A non-success status becomes a generic error. This keeps transport concerns out of the form, but discards the API’s more specific error message.',
        'The API returns 400. Trace the thrown error back to the form and identify the missing error handler.'),
    'server/index.ts': (
        'Validation before the service call',
        'Express parses JSON, registers POST /api/notes, checks that title is a string, then awaits saveNote and returns 201. Exceptions are passed to next. There is no custom error middleware or authentication in this example. Empty strings pass this type check; validation is intentionally limited.',
        'Compare a missing title with an empty title. Which reaches saveNote, and what validation would you add?'),
    'server/notes.service.ts': (
        'Persistence and queue publication are separate writes',
        'saveNote awaits prisma.note.create, then awaits indexQueue.add before returning the saved note. The database write and queue publication are not one transaction. A queue failure can leave a persisted note while the HTTP caller receives an error. An outbox is a possible improvement, not an implemented feature.',
        'Redis fails after the database write. Explain the partial success and the duplicate-note risk if the caller retries.'),
    'server/storage.ts': (
        'A shared Prisma client',
        'storage exports one PrismaClient instance for the service and worker to import. Centralizing client construction avoids repeating setup at call sites. This source-only example has no Prisma schema or connection configuration, so a database engine, constraints and deployment cannot be verified.',
        'Which extra files would you inspect before claiming that note titles are unique or that a particular database engine is used?'),
    'server/queue.ts': (
        'A named background queue',
        'queue exports a BullMQ Queue named notes. The service publishes index-note jobs with a noteId payload. The matching worker uses the same queue name. Connection settings, retry policies and retention rules are not configured in the supplied source.',
        'What happens if publication succeeds while the worker is unavailable? Separate enqueue success from processing completion.'),
    'server/worker.ts': (
        'Asynchronous work reads the persisted note',
        'The notes worker looks up the job’s noteId with Prisma. It throws when the note is absent; otherwise it returns a lowercased title as indexedTitle. It does not write to an external search service. The HTTP route waits for enqueueing, not worker completion.',
        'The note is deleted before a queued job runs. Explain the failure path and propose an explicit retry or discard policy.'),
}

def enrich_demo(bundle):
    bundle.repository = 'local:field-notes'
    bundle.overview = ('Field Notes is a controlled, source-only note-taking example: a React form calls an Express API, a service persists a note through Prisma, and BullMQ hands work to a background worker. Explore the actual bundled source, its failure boundaries and proposed improvements. This is not a deployed GitHub project; authentication, a database schema, connection configuration and a real search integration are intentionally absent.')
    for path, (title, text, scenario) in NOTES.items():
        refs = [e.id for e in bundle.evidence if e.path == path]
        assert refs, path
        bundle.generatedExplanations[f'demo:{path}'] = Explanation(
            title=title, text=text, evidenceIds=refs, followUp=scenario,
            rubricFeedback=['Separate behavior visible in the source from a proposed improvement. Cite the relevant lines and explain the failure boundary.'])
        file = next(f for f in bundle.importantCode if f.path == path)
        for lesson in bundle.learningModules:
            if file.id in lesson.nodeIds:
                lesson.explanation = text
                lesson.application = f'Read {path}, then trace its caller and dependency using the architecture view.'
                lesson.checkpoint = scenario
                lesson.tradeoff = ('Separating responsibilities makes each module easier to inspect, but coordinating network, database and queue failures requires explicit recovery behavior. That recovery is not implemented here.')
    # These are source-informed walkthroughs, explicitly classified as inferred.
    # Import edges remain the analyzer's verified graph, not invented runtime edges.
    paths = ['src/App.tsx', 'src/client.ts', 'server/index.ts', 'server/notes.service.ts', 'server/queue.ts', 'server/worker.ts']
    steps = []
    for path in paths:
        file = next(f for f in bundle.importantCode if f.path == path)
        title, text, _ = NOTES[path]
        steps.append(FlowStep(nodeId=file.id, title=title, explanation=text,
                              evidenceIds=[e.id for e in bundle.evidence if e.path == path]))
    bundle.systemFlows.insert(0, Flow(id='demo-save-note', title='Save a note and process its queued work',
        description='Source-informed request and background-work walkthrough. The worker runs asynchronously; enqueueing does not prove completion.',
        classification='inferred', steps=steps))
    return bundle
