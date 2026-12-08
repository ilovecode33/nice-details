import { PressGlow, useDeform } from "@ilovecode33/ui";

export function PressGlowExample() {
  const { handlers, style, state, pulse } = useDeform();

  return (
    <div {...handlers} style={style}>
      <PressGlow pulse={pulse} held={state.active} />
      <span>Press to highlight</span>
    </div>
  );
}
