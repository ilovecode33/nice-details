import { useState } from "react";
import { Carousel } from "@ilovecode33/ui";

const photos = [
  { id: "1", alt: "Sunrise over hills", emoji: "🌄" },
  { id: "2", alt: "Ocean waves", emoji: "🌊" },
  { id: "3", alt: "City skyline", emoji: "🏙️" },
];

export function CarouselExample() {
  const [index, setIndex] = useState(0);

  return <Carousel items={photos} index={index} onIndexChange={setIndex} label="Featured photos" />;
}
