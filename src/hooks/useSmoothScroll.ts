import { createContext, useContext } from "react";
export const ScrollContext = createContext<
  (target: string, focus?: boolean) => void
>(() => {});
export function useSmoothScroll() {
  return useContext(ScrollContext);
}
