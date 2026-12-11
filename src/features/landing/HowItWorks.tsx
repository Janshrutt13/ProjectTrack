import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { Github, BookOpen, Network } from "lucide-react";
import { ArchitectureIllustration } from "../../components/illustrations/ArchitectureIllustration";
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
    title: "Enter your repository.",
    description:
      "Start with something you built. Paste a public GitHub repository URL — no account, no setup, just your code.",
    icon: Github,
    label: "YOUR STARTING POINT",
  },
  {
    title: "Discover the architecture.",
    description:
      "The planned analysis will connect your technologies, key components and their relationships into a clearer picture.",
    icon: Network,
    label: "SEE THE CONNECTIONS",
  },
  {
    title: "Learn. Connect. Master.",
    description:
      "Explore the concepts behind your implementation and prepare to explain the decisions that make it work.",
    icon: BookOpen,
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
  const y = useTransform(progress, [0, 1], [8, -8]);
  useMotionValueEvent(scrollY, "change", () => {
    const sections = ref.current?.children;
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
          <span className="section-label">02 / THE PROCESS</span>
          <h2>
            From repository
            <br />
            to <em>understanding.</em>
          </h2>
          <p>One starting point. A whole new way to see your project.</p>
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
            <motion.div
              className="process-diagram"
              style={{ y: reduce ? 0 : y }}
            >
              <ArchitectureIllustration compact stage={active} />
            </motion.div>
            <div className="process-caption mono">
              <AnimatePresence mode="wait">
                <motion.span
                  key={active}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  {steps[active].label}
                </motion.span>
              </AnimatePresence>
              <span>0{active + 1} / 03</span>
            </div>
            <motion.div
              className="process-progress"
              style={{ scaleX: progress }}
            />
          </div>
          <section
            ref={ref}
            className="process-steps"
            aria-label="How ProjectTrack will work"
          >
            {steps.map((step, i) => (
              <article
                id={`step-${i}`}
                key={step.title}
                className={`process-step ${active === i ? "active" : ""}`}
              >
                <div className="step-number mono">
                  0{i + 1}
                  <step.icon size={20} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
                <div className="mobile-step-art">
                  <step.icon size={44} strokeWidth={1} />
                  <span className="mono">{step.label}</span>
                </div>
              </article>
            ))}
          </section>
        </div>
        <p className="phase-disclosure">
          A look at the planned experience. Repository analysis and learning
          tools are in development.
        </p>
      </div>
    </section>
  );
}
