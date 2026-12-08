import { useState } from "react";
import { RadioGroup } from "@ilovecode33/ui";

export function RadioGroupExample() {
  const [visibility, setVisibility] = useState<"private" | "shared">("private");

  return (
    <RadioGroup
      label="Visibility"
      value={visibility}
      onChange={setVisibility}
      options={[
        { value: "private", label: "Private" },
        { value: "shared", label: "Shared link" },
      ]}
    />
  );
}
