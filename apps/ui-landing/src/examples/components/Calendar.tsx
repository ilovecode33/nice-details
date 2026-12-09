import { useState } from "react";
import { Calendar } from "@ilovecode33/ui";

export function CalendarExample() {
  const [date, setDate] = useState("2026-06-30");

  return <Calendar value={date} onSelect={setDate} onClear={() => setDate("")} />;
}
