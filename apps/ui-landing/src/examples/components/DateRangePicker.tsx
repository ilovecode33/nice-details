import { useState } from "react";
import { DateRangePicker } from "@ilovecode33/ui";
import type { DateRange, DateRangePreset } from "@ilovecode33/ui-types";

const RANGE_PRESETS: DateRangePreset[] = [
  { label: "1 week", days: 7 },
  { label: "1 month", months: 1 },
  { label: "2 months", months: 2 },
  { label: "3 months", months: 3 },
];

export function DateRangePickerExample() {
  const [range, setRange] = useState<DateRange>({
    start: "2026-08-18",
    end: "2026-09-17",
  });

  return (
    <DateRangePicker
      value={range}
      onChange={setRange}
      presets={RANGE_PRESETS}
      placeholder="Select date range"
    />
  );
}
