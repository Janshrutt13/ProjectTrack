import { Accordion, AccordionItem } from "../../components/ui/accordion";
import { ScrollReveal } from "../../components/motion/Motion";
const questions = [
  [
    "What is ProjectTrack?",
    "ProjectTrack turns a public GitHub project into an interactive map. Select a component to see its dependencies, open the relevant lines of code, or study a lesson about its role.",
  ],
  [
    "Do I need an account?",
    "No. Paste a public GitHub repository URL or try the Field Notes demo.",
  ],
  [
    "Which repositories are supported?",
    "Use a public JavaScript or TypeScript repository. Paste its GitHub URL or enter owner/repository. Large projects may have gaps in coverage, which the workspace lists alongside the results.",
  ],
  [
    "Does ProjectTrack execute my code?",
    "No. ProjectTrack reads source files without running the repository.",
  ],
  [
    "Is my repository stored permanently?",
    "The server processes the source in memory. You can save your analysis and progress in this browser or download a copy. If Gemini is enabled, it receives selected source snippets after automatic redaction.",
  ],
  [
    "Can I try it without sharing a project?",
    "Choose Try a demo to explore Field Notes, a sample note-taking app. The demo loads locally and includes architecture diagrams, lessons and practice questions.",
  ],
  [
    "Can it help with technical interviews?",
    "Yes. Choose a practice topic and compare your answers with source references and evaluation criteria.",
  ],
  [
    "Can I download my analysis?",
    "Yes. Export the complete analysis as JSON, download architecture notes or save an interview report.",
  ],
];
export function FAQ() {
  return (
    <section id="faq" className="section container faq-section">
      <ScrollReveal>
        <h2>Common questions</h2>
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
