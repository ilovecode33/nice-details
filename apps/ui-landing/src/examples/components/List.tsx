import { useState } from "react";
import { List } from "@ilovecode33/ui";

const items = [
  { id: "profile", title: "Profile", subtitle: "Name and avatar" },
  { id: "notifications", title: "Notifications", subtitle: "Alerts and reminders" },
];

export function ListExample() {
  const [selectedId, setSelectedId] = useState("profile");

  return (
    <List items={items} selectedId={selectedId} onSelect={setSelectedId} label="Account settings" />
  );
}
