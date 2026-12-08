import { useState } from "react";
import { Switch } from "@ilovecode33/ui";

export function SwitchExample() {
  const [enabled, setEnabled] = useState(true);

  return <Switch checked={enabled} onChange={setEnabled} label="Automatic backups" />;
}
