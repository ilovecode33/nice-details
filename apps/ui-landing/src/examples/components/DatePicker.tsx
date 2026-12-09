import { useState } from "react";
import { DatePicker, FormField } from "@ilovecode33/ui";

export function DatePickerExample() {
  const [date, setDate] = useState("2026-06-30");

  return (
    <FormField label="Target date">
      <DatePicker id="target-date" name="targetDate" value={date} onChange={setDate} />
    </FormField>
  );
}
