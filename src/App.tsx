import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { SmoothScrollProvider } from "./components/motion/Motion";
import { LandingPage } from "./pages/LandingPage";
const AnalysisPage = lazy(() =>
  import("./pages/AnalysisPage").then((module) => ({
    default: module.AnalysisPage,
  })),
);
export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = pathname.startsWith("/analyze")
      ? "Repository workspace — ProjectTrack"
      : "ProjectTrack — Understand what you build";
  }, [pathname]);
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route
          path="/"
          element={
            <SmoothScrollProvider>
              <LandingPage />
            </SmoothScrollProvider>
          }
        />
        <Route
          path="/analyze/*"
          element={
            <Suspense
              fallback={
                <main className="not-found" role="status">
                  Opening ProjectTrack workspace…
                </main>
              }
            >
              <AnalysisPage />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <main className="not-found">
              <h1>Nothing built here. Yet.</h1>
              <Link to="/">Return to ProjectTrack</Link>
            </main>
          }
        />
      </Routes>
    </MotionConfig>
  );
}
