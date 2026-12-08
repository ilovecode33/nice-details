import { Deformable } from "@ilovecode33/ui";

export function DeformableExample() {
  return (
    <Deformable axis="both" max={10}>
      <span>Press and drag</span>
    </Deformable>
  );
}
