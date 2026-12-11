import { useEffect, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ScrollContext } from "../../hooks/useSmoothScroll";
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenis = useRef<Lenis | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const instance = new Lenis({
      autoRaf: true,
      duration: 1.05,
      anchors: true,
    });
    lenis.current = instance;
    return () => {
      instance.destroy();
      lenis.current = null;
    };
  }, [reduce]);
  function scroll(target: string, focus = false) {
    const el = document.querySelector<HTMLElement>(target);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 110;
    if (lenis.current) lenis.current.scrollTo(top);
    else
      window.scrollTo({
        top,
        behavior: reduce ? "instant" : "smooth",
      });
    if (focus) el.focus({ preventScroll: true });
  }
  return (
    <ScrollContext.Provider value={scroll}>{children}</ScrollContext.Provider>
  );
}

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.12 });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={visible ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.65, delay }}
    >
      {children}
    </motion.div>
  );
}
export function AnimatedVisual({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  return (
    <div
      ref={ref}
      className={`animated-visual ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
