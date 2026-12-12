import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useReducedMotion,
} from "framer-motion";

import {
  RepositoryFileStack,
  ArchitectureConnectionDiagram,
  LearningConceptIllustration,
} from "../../components/illustrations/SystemPlates";
import { ScrollReveal } from "../../components/motion/Motion";
import { useSmoothScroll } from "../../hooks/useSmoothScroll";
import { BranchedMenu } from "../../components/ui/BranchedMenu";
import {
  GithubIcon,
  Layers01Icon,
  BookOpen01Icon,
} from "@hugeicons/core-free-icons";
const shortcuts = [
  {
    label: "How it works",
    children: [
      { value: "step-0", label: "Enter your repository", icon: GithubIcon },
      {
        value: "step-1",
        label: "Discover the architecture",
        icon: Layers01Icon,
      },
      { value: "step-2", label: "Learn and master", icon: BookOpen01Icon },
    ],
  },
];
const steps = [
  {
    title: "Submit",
    description:
      "Start with something you built. Paste a public GitHub repository URL — no account, no setup, just your code.",
    Art: RepositoryFileStack,
    label: "YOUR STARTING POINT",
  },
  {
    title: "Discover",
    description:
      "Inspect the imports between components, then open the source lines behind each connection.",
    Art: ArchitectureConnectionDiagram,
    label: "SEE THE CONNECTIONS",
  },
  {
    title: "Understand",
    description:
      "Explore the concepts behind your implementation and prepare to explain the decisions that make it work.",
    Art: LearningConceptIllustration,
    label: "MAKE IT YOUR KNOWLEDGE",
  },
];
export function HowItWorks() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollY, scrollYProgress } = useScroll({
    target: ref,
    offset: ["start center", "end center"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 25 });

  useMotionValueEvent(scrollY, "change", () => {
    const sections = ref.current?.querySelectorAll("article");
    if (!sections) return;
    let current = 0;
    Array.from(sections).forEach((section, index) => {
      if (section.getBoundingClientRect().top <= 190) current = index;
    });
    setActive(current);
  });
  const scroll = useSmoothScroll();
  return (
    <section id="how-it-works" className="section process-section">
      <div className="container">
        <ScrollReveal className="section-heading">
          <h2>From code to clarity.</h2>
        </ScrollReveal>
        <div className="process-layout">
          <div className="process-sticky">
            <div className="process-shortcuts">
              <BranchedMenu
                items={shortcuts}
                active={`step-${active}`}
                onSelect={(value) => scroll(`#${value}`)}
              />
            </div>
          </div>
          <section
            ref={ref}
            className="process-steps"
            aria-label="How ProjectTrack works"
          >
            <motion.div
              aria-hidden="true"
              className="stage-line"
              style={{ scaleY: reduce ? 1 : progress }}
            />
            {steps.map((step, i) => (
              <article
                id={`step-${i}`}
                key={step.title}
                className={`process-step ${active === i ? "active" : ""}`}
              >
                <span className="stage-index">0{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                <div className="stage-art">
                  <step.Art />
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>
    </section>
  );
}
