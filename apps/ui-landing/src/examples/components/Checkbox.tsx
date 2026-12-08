import { useState } from "react";
import { Checkbox } from "@ilovecode33/ui";

export function CheckboxExample() {
  const [checked, setChecked] = useState(true);

  return <Checkbox checked={checked} onChange={setChecked} label="Include archived items" />;
}
