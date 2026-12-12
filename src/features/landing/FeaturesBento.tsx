import {
  ArchitectureConnectionDiagram,
  SourceCodeAnnotation,
  RequestLifecycleIllustration,
  LearningConceptIllustration,
} from "../../components/illustrations/SystemPlates";
export function FeaturesBento() {
  return (
    <section id="features" className="reading-room">
      <div className="container">
        <h2>Look beneath the surface.</h2>
        <article className="spread">
          <ArchitectureConnectionDiagram />
          <div>
            <h3>Read the architecture.</h3>
            <p>
              Explore the relationships between files. In Field Notes, one
              service calls both a database client and a job queue. Select a
              connection in the workspace to inspect its source.
            </p>
          </div>
        </article>
        <article className="spread">
          <div>
            <h3>Find the lines that matter.</h3>
            <p>
              Look at the order of these operations. The note already exists by
              the time the service asks BullMQ to queue a job.
            </p>
          </div>
          <SourceCodeAnnotation />
        </article>
        <article className="spread full">
          <h3>Follow a request.</h3>
          <p>
            Step through the path from the form to the HTTP response. The worker
            can finish later.
          </p>
          <RequestLifecycleIllustration />
        </article>
        <article className="spread">
          <LearningConceptIllustration />
          <div>
            <h3>Study asynchronous work.</h3>
            <p>
              A queue lets a producer hand a job to a worker. Follow the note ID
              into the worker to see where processing resumes.
            </p>
            <code className="file-ref">server/worker.ts</code>
          </div>
        </article>
        <article className="spread">
          <h3>Practice explaining a decision.</h3>
          <div>
            <p>
              “What happens if the database write succeeds but the queue is
              unavailable?”
            </p>
            <details>
              <summary>Show interview hint</summary>
              <p>
                Consider what a retry could duplicate and how you might recover
                the missing job.
              </p>
            </details>
          </div>
        </article>
      </div>
    </section>
  );
}
