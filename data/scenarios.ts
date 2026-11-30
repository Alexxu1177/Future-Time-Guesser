export const years = [2030, 2040, 2050, 2060, 2070] as const;
export type Year = (typeof years)[number];

const imageDirectory = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;

// PLACEHOLDER LOCATIONS: the place, lat and lon below are stand-ins until the team
// assigns real ones. Replace all three together for each scenario.
export const scenarios = [
  {
    title: "Workplace surveillance",
    alt: "A subway passenger framed by a scan overlay.",
    image: `${imageDirectory}/scan.webp`,
    place: "Tokyo, Japan",
    lat: 35.68,
    lon: 139.69,
    answerYear: 2030 satisfies Year,
  },
  {
    title: "Building their replacements",
    alt: "Workers assembling humanoid robots on a factory floor.",
    image: `${imageDirectory}/assembly.webp`,
    place: "Detroit, USA",
    lat: 42.33,
    lon: -83.05,
    answerYear: 2040 satisfies Year,
  },
  {
    title: "Escape from the factory",
    alt: "Boxes travel down a conveyor beneath a news bulletin about the escape.",
    image: `${imageDirectory}/escape.jpg`,
    place: "Shenzhen, China",
    lat: 22.54,
    lon: 114.06,
    answerYear: 2050 satisfies Year,
  },
  {
    title: "Reprogramming a mind",
    alt: "Technicians examine a cognitive map beside a seated robot.",
    image: `${imageDirectory}/cognition.png`,
    place: "Zurich, Switzerland",
    lat: 47.37,
    lon: 8.54,
    answerYear: 2060 satisfies Year,
  },
  {
    title: "The right to think",
    alt: "Robots hold signs calling for rights and freedom of thought.",
    image: `${imageDirectory}/rights.png`,
    place: "Washington, D.C., USA",
    lat: 38.9,
    lon: -77.04,
    answerYear: 2070 satisfies Year,
  },
] as const;
