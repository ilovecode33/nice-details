import { useState } from "react";
import { Stepper } from "@ilovecode33/ui";

export function StepperExample() {
  const [guests, setGuests] = useState(2);

  return <Stepper label="Guests" value={guests} onChange={setGuests} min={1} max={10} />;
}
