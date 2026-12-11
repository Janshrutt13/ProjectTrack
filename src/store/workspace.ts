import { create } from "zustand";
import type { AnalysisBundle, Section, Explanation } from "../schemas/analysis";
interface WorkspaceState {
  bundle: AnalysisBundle | null;
  section: Section;
  selectedNode: string | null;
  selectedEdge: string | null;
  fileId: string | null;
  codeRange: [number, number] | null;
  setCodeRange: (range: [number, number] | null) => void;
  moduleId: string | null;
  flowId: string | null;
  graphFocus: string | null;
  openDependencies: (id: string | null) => void;
  openAssessment: (moduleId: string) => void;
  setBundle: (bundle: AnalysisBundle) => void;
  navigate: (section: Section) => void;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  openCode: (id: string, range?: [number, number]) => void;
  openLesson: (id: string) => void;
  openFlow: (id: string) => void;
  update: (patch: Partial<AnalysisBundle>) => void;
  cache: (key: string, value: Explanation) => void;
  clear: () => void;
}
export const useWorkspace = create<WorkspaceState>((set) => ({
  bundle: null,
  section: "overview",
  selectedNode: null,
  selectedEdge: null,
  fileId: null,
  codeRange: null,
  setCodeRange: (codeRange) => set({ codeRange }),
  moduleId: null,
  flowId: null,
  graphFocus: null,
  openDependencies: (graphFocus) =>
    set({
      section: "architecture",
      graphFocus,
      selectedNode: null,
      selectedEdge: null,
    }),
  openAssessment: (moduleId) =>
    set({
      section: "assessments",
      moduleId,
      selectedNode: null,
      selectedEdge: null,
    }),
  setBundle: (bundle) =>
    set({
      bundle,
      section: "overview",
      selectedNode: null,
      selectedEdge: null,
      fileId: bundle.importantCode[0]?.id ?? null,
      codeRange: null,
      moduleId: bundle.learningModules[0]?.id ?? null,
      flowId: bundle.systemFlows[0]?.id ?? null,
      graphFocus: null,
    }),
  navigate: (section) =>
    set({ section, selectedNode: null, selectedEdge: null }),
  selectNode: (selectedNode) => set({ selectedNode, selectedEdge: null }),
  selectEdge: (selectedEdge) => set({ selectedEdge, selectedNode: null }),
  openCode: (fileId, codeRange) =>
    set({
      section: "code",
      fileId,
      codeRange: codeRange ?? null,
      selectedNode: null,
      selectedEdge: null,
    }),
  openLesson: (moduleId) =>
    set({ section: "learn", moduleId, selectedNode: null, selectedEdge: null }),
  openFlow: (flowId) =>
    set({ section: "flows", flowId, selectedNode: null, selectedEdge: null }),
  update: (patch) =>
    set((s) => ({ bundle: s.bundle ? { ...s.bundle, ...patch } : null })),
  cache: (key, value) =>
    set((s) => ({
      bundle: s.bundle
        ? {
            ...s.bundle,
            generatedExplanations: {
              ...s.bundle.generatedExplanations,
              [key]: value,
            },
          }
        : null,
    })),
  clear: () =>
    set({
      bundle: null,
      selectedNode: null,
      selectedEdge: null,
      fileId: null,
      codeRange: null,
      moduleId: null,
      flowId: null,
      graphFocus: null,
      section: "overview",
    }),
}));
