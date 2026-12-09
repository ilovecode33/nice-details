import { useState } from "react";
import { useSegmentPillDrag } from "@ilovecode33/ui";

const options = ["day", "week", "month"] as const;

export function UseSegmentPillDragExample() {
  const [value, setValue] = useState<(typeof options)[number]>("week");
  const { trackRef, thumbRef, handlers, thumbStyle } = useSegmentPillDrag({
    values: options,
    value,
    onChange: setValue,
  });

  return (
    <div ref={trackRef} role="tablist" {...handlers}>
      <div ref={thumbRef} style={thumbStyle} />
      {options.map((option) => (
        <button key={option} type="button" onClick={() => setValue(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}
