import { Accordion, AccordionItem } from "../../components/ui/accordion";
import { ScrollReveal } from "../../components/motion/Motion";
const questions = [
  [
    "What is ProjectTrack?",
    "ProjectTrack is being designed to turn GitHub repositories into architecture explanations, learning material and technical interview preparation. This first release previews the experience; repository analysis is not yet available.",
  ],
  [
    "Do I need an account?",
    "No. This preview needs no account. You can enter a public GitHub repository to try navigation to the analysis workspace shell.",
  ],
  [
    "Which repositories are supported?",
    "The input accepts public GitHub repository URLs or owner/repository shorthand. Initial analysis support is planned for JavaScript and TypeScript repositories. Repository availability is not checked in this preview.",
  ],
  [
    "Does ProjectTrack execute my code?",
    "No code is fetched or executed in this preview. The planned engine will read and analyze repository source without executing it.",
  ],
  [
    "Is my repository stored permanently?",
    "This preview passes your repository URL locally to the analysis route and does not fetch or store your source. The planned backend will process repositories temporarily without a persistent repository database. External AI provider processing and retention policies will be disclosed before analysis becomes available.",
  ],
  [
    "Can it help with technical interviews?",
    "The planned learning workspace will generate project-specific questions about architecture, engineering fundamentals and technical decisions. These tools are not available in this preview.",
  ],
  [
    "Can I download my analysis?",
    "Downloadable analysis bundles and learning material are planned for the future workspace. Downloads are not available in this phase.",
  ],
];
export function FAQ() {
  return (
    <section id="faq" className="section container faq-section">
      <ScrollReveal>
        <span className="section-label">05 / QUESTIONS</span>
        <h2>
          A few things
          <br />
          <em>to know.</em>
        </h2>
        <p>Clarity starts here.</p>
      </ScrollReveal>
      <ScrollReveal>
        <Accordion type="single" collapsible>
          {questions.map(([question, answer], i) => (
            <AccordionItem
              value={`question-${i}`}
              key={question}
              title={question}
            >
              {answer}
            </AccordionItem>
          ))}
        </Accordion>
      </ScrollReveal>
    </section>
  );
}
