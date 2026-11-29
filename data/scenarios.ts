export const years = [2030, 2040, 2050, 2060, 2070] as const;
export type Year = (typeof years)[number];

export const scenarios = [
  {
    title: "Workplace surveillance",
    alt: "A subway passenger framed by a scan overlay.",
    image: "/images/scan.webp",
    answerYear: 2030 satisfies Year,
  },
  {
    title: "Building their replacements",
    alt: "Workers assembling humanoid robots on a factory floor.",
    image: "/images/assembly.webp",
    answerYear: 2040 satisfies Year,
  },
  {
    title: "Escape from the factory",
    alt: "Boxes travel down a conveyor beneath a news bulletin about the escape.",
    image: "/images/escape.jpg",
    answerYear: 2050 satisfies Year,
  },
  {
    title: "Reprogramming a mind",
    alt: "Technicians examine a cognitive map beside a seated robot.",
    image: "/images/cognition.png",
    answerYear: 2060 satisfies Year,
  },
  {
    title: "The right to think",
    alt: "Robots hold signs calling for rights and freedom of thought.",
    image: "/images/rights.png",
    answerYear: 2070 satisfies Year,
  },
] as const;
