import { useState } from "react";
import { SearchBar } from "@ilovecode33/ui";

export function SearchBarExample() {
  const [query, setQuery] = useState("");

  return <SearchBar value={query} onChange={setQuery} placeholder="Search albums" />;
}
