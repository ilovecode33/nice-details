import { useState } from "react";
import { Select } from "@ilovecode33/ui";

export function SelectExample() {
  const [quarter, setQuarter] = useState("q2");

  return (
    <Select
      label="Quarter"
      value={quarter}
      onChange={(event) => setQuarter(event.target.value)}
      options={[
        { value: "q1", label: "Q1" },
        { value: "q2", label: "Q2" },
        { value: "q3", label: "Q3" },
      ]}
    />
  );
}
