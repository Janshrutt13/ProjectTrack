import { Code2, GraduationCap, MessagesSquare } from "lucide-react";
import { ScrollReveal } from "../../components/motion/Motion";
const audiences = [
  {
    icon: Code2,
    title: "The AI-assisted builder",
    subtitle: "You ship fast. Go deeper.",
    text: "Understand the code your AI tools generate and make informed engineering decisions.",
  },
  {
    icon: GraduationCap,
    title: "The curious student",
    subtitle: "Move from theory to practice.",
    text: "Connect the concepts you learn with real implementations in your own projects.",
  },
  {
    icon: MessagesSquare,
    title: "The next great hire",
    subtitle: "Explain the why with confidence.",
    text: "Prepare to discuss your architecture, technology choices and implementation trade-offs.",
  },
];
export function Audience() {
  return (
    <section className="section container audience">
      <ScrollReveal>
        <span className="section-label">04 / BUILT FOR YOU</span>
        <h2>
          For people who
          <br />
          want to know <em>why.</em>
        </h2>
      </ScrollReveal>
      <div className="audience-list">
        {audiences.map((item, i) => (
          <ScrollReveal
            className="audience-item"
            key={item.title}
            delay={i * 0.08}
          >
            <item.icon size={27} strokeWidth={1.3} />
            <div>
              <span className="mono">{item.subtitle}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
            <span className="audience-index mono">0{i + 1}</span>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
