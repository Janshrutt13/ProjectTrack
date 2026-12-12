import "../styles/campaign.css";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { Hero } from "../features/landing/Hero";
import { ProblemStatement } from "../features/landing/ProblemStatement";
import { HowItWorks } from "../features/landing/HowItWorks";
import { FeaturesBento } from "../features/landing/FeaturesBento";
import { Audience } from "../features/landing/Audience";
import { FAQ } from "../features/landing/FAQ";
import { FinalCTA } from "../features/landing/FinalCTA";
export function LandingPage() {
  const { search } = useLocation();
  useEffect(() => {
    if (new URLSearchParams(search).get("focus") === "repository") {
      document.getElementById("repository")?.focus();
    }
  }, [search]);
  return (
    <div className="landing">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <ProblemStatement />
        <HowItWorks />
        <FeaturesBento />
        <Audience />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
