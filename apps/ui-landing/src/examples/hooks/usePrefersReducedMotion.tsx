import { usePrefersReducedMotion } from "@ilovecode33/ui";

export function UsePrefersReducedMotionExample() {
  const reducedMotion = usePrefersReducedMotion();

  return <p>{reducedMotion ? "Reduced motion enabled" : "Standard motion"}</p>;
}
