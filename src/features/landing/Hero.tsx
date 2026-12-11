import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { RepositoryInput } from "../repository/RepositoryInput";
import { ArchitectureIllustration } from "../../components/illustrations/ArchitectureIllustration";
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section id="top" className="hero container">
      <motion.div
        className="hero-copy"
        initial={reduce ? false : { opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="eyebrow">
          <span className="eyebrow-line" /> UNDERSTAND THE ENGINEERING BEHIND
          YOUR CODE
        </div>
        <h1>
          {["You built it.", "Now understand it."].map((line, i) => (
            <motion.span
              key={line}
              initial={
                reduce ? false : { opacity: 0, y: 20, filter: "blur(5px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.7, delay: 0.12 + i * 0.15 }}
            >
              {line}
            </motion.span>
          ))}
        </h1>
        <p className="hero-description">
          Turn your GitHub repository into a personalized journey through
          software architecture, engineering fundamentals and technical
          interviews.
        </p>
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
        >
          <RepositoryInput />
        </motion.div>
      </motion.div>
      <motion.div
        className="hero-art"
        initial={reduce ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, delay: 0.25 }}
      >
        <div className="art-heading mono">
          <span>FROM SOURCE TO SENSE</span>
          <span>↗</span>
        </div>
        <ArchitectureIllustration />
        <div className="art-bottom mono">
          <span>CODE IS ONLY THE BEGINNING.</span>
          <span>01 — 03</span>
        </div>
      </motion.div>
      <div className="hero-foot">
        <a href="#problem">
          <ArrowDown size={14} /> A little context goes a long way
        </a>
        <span className="mono">BUILT WITH CURIOSITY. FOR YOURS.</span>
      </div>
    </section>
  );
}
