import { ArrowUpRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { ScrollReveal } from "../../components/motion/Motion";
import { useSmoothScroll } from "../../hooks/useSmoothScroll";
export function FinalCTA() {
  const scroll = useSmoothScroll();
  return (
    <section className="final-cta">
      <ScrollReveal className="container">
        <h2>
          Your code.
          <br />
          <em>Your next lesson.</em>
        </h2>
        <p>
          Explore the architecture and engineering decisions in your GitHub
          project.
        </p>
        <Button onClick={() => scroll("#repository", true)}>
          Analyze your repository <ArrowUpRight size={18} />
        </Button>
      </ScrollReveal>
    </section>
  );
}
