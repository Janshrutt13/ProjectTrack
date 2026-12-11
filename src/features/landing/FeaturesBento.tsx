import { ArrowUpRight } from "lucide-react";
import { ArchitectureIllustration } from "../../components/illustrations/ArchitectureIllustration";
import { FeatureVisual } from "../../components/illustrations/FeatureVisual";
import { ScrollReveal } from "../../components/motion/Motion";
const features = [
  {
    title: "Understand the important code.",
    text: "Find the implementations that matter, with context for what they do and why.",
    type: "code",
  },
  {
    title: "Follow the system flow.",
    text: "Trace how a request moves through the layers of your application.",
    type: "flow",
  },
  {
    title: "Learn the fundamentals.",
    text: "Connect engineering concepts to the code you actually wrote.",
    type: "learn",
  },
  {
    title: "Own your next interview.",
    text: "Practice explaining your architecture, decisions and trade-offs.",
    type: "interview",
  },
  {
    title: "Your learning. Your pace.",
    text: "Planned downloadable field notes to revisit whenever curiosity strikes.",
    type: "download",
  },
] as const;
export function FeaturesBento() {
  return (
    <section id="features" className="features-section">
      <div className="container">
        <ScrollReveal className="features-heading">
          <div>
            <span className="section-label">03 / CAPABILITIES</span>
            <h2>
              Go beyond <em>the code.</em>
            </h2>
          </div>
          <p>
            Understand the systems, decisions and engineering concepts that make
            your project work.
            <span className="mono planned-label">
              IN DEVELOPMENT · A PREVIEW OF WHAT'S NEXT
            </span>
          </p>
        </ScrollReveal>
        <div className="bento">
          <ScrollReveal className="feature-panel feature-architecture">
            <div className="feature-topline mono">
              01 / THE BIG PICTURE <ArrowUpRight size={18} />
            </div>
            <ArchitectureIllustration compact />
            <div className="feature-copy">
              <h3>Architecture intelligence.</h3>
              <p>
                See how the pieces fit. Explore the relationships between your
                application's major components.
              </p>
            </div>
          </ScrollReveal>
          {features.map((feature, i) => (
            <ScrollReveal
              key={feature.type}
              className={`feature-panel feature-${feature.type}`}
              delay={(i % 2) * 0.08}
            >
              <div className="feature-topline mono">
                0{i + 2} /{" "}
                {
                  [
                    "THE DETAILS",
                    "THE CONNECTIONS",
                    "THE FOUNDATIONS",
                    "THE CONVERSATION",
                    "THE TAKEAWAY",
                  ][i]
                }
                <ArrowUpRight size={16} />
              </div>
              <FeatureVisual type={feature.type} />
              <div className="feature-copy">
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
