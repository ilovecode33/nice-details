import { useState } from "react";
import { SliderRow } from "@ilovecode33/ui";

export function SliderRowExample() {
  const [volume, setVolume] = useState(60);

  return (
    <SliderRow
      label="Volume"
      min={0}
      max={100}
      step={5}
      value={volume}
      fmt={(value) => `${value}%`}
      onChange={setVolume}
    />
  );
}
