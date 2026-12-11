import { ArrowUpRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { ScrollReveal } from "../../components/motion/Motion";
import { useSmoothScroll } from "../../hooks/useSmoothScroll";
export function FinalCTA() {
  const scroll = useSmoothScroll();
  return (
    <section className="final-cta">
      <ScrollReveal className="container">
        <span className="section-label">THERE'S MORE TO YOUR REPOSITORY.</span>
        <h2>
          Your code.
          <br />
          <em>Your next lesson.</em>
        </h2>
        <p>
          Stop guessing how your project works.
          <br />
          Start understanding the engineering behind it.
        </p>
        <Button onClick={() => scroll("#repository", true)}>
          Analyze your repository <ArrowUpRight size={18} />
        </Button>
        <span className="cta-coordinate mono">
          MORE THAN CODE. UNDERSTANDING.
        </span>
      </ScrollReveal>
    </section>
  );
}
