import { PressGlow, useDeform } from "@ilovecode33/ui";

export function UseDeformExample() {
  const { handlers, style, state, pulse } = useDeform({ axis: "both", max: 12 });

  return (
    <div {...handlers} style={style}>
      <PressGlow pulse={pulse} held={state.active} />
      <span>Drag to bend</span>
    </div>
  );
}
