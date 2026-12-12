import { Accordion, AccordionItem } from "../../components/ui/accordion";
import { ScrollReveal } from "../../components/motion/Motion";
const questions = [
  [
    "What is ProjectTrack?",
    "ProjectTrack maps the structure of public GitHub repositories and creates source-linked lessons, assessments and interview questions.",
  ],
  [
    "Do I need an account?",
    "No. Paste a public GitHub repository URL or try the Field Notes demo.",
  ],
  [
    "Which repositories are supported?",
    "Enter a public GitHub URL or owner/repository. The analyzer focuses on JavaScript and TypeScript source.",
  ],
  [
    "Does ProjectTrack execute my code?",
    "No. ProjectTrack reads source files without running the repository.",
  ],
  [
    "Is my repository stored permanently?",
    "The backend processes source temporarily. Optional browser storage keeps a copy on your device. When configured, Gemini receives selected redacted source for AI features.",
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
        <h2>
          Frequently asked
          <br />
          <em>questions.</em>
        </h2>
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
