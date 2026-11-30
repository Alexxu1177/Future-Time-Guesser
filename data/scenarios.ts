export const years = [2030, 2040, 2050, 2060, 2070] as const;
export type Year = (typeof years)[number];

const imageDirectory = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;

// PLACEHOLDER LOCATIONS: the place, lat and lon below are stand-ins until the team
// assigns real ones. They must be in the 50 states or D.C., which is all the map covers. Replace all three together for each scenario.
export const scenarios = [
  {
    title: "Workplace surveillance",
    alt: "A subway passenger framed by a scan overlay.",
    image: `${imageDirectory}/scan.webp`,
    place: "New York, New York",
    lat: 40.71,
    lon: -74.01,
    answerYear: 2030 satisfies Year,
  },
  {
    title: "Building their replacements",
    alt: "Workers assembling humanoid robots on a factory floor.",
    image: `${imageDirectory}/assembly.webp`,
    place: "Detroit, Michigan",
    lat: 42.33,
    lon: -83.05,
    answerYear: 2040 satisfies Year,
  },
  {
    title: "Escape from the factory",
    alt: "Boxes travel down a conveyor beneath a news bulletin about the escape.",
    image: `${imageDirectory}/escape.jpg`,
    place: "Memphis, Tennessee",
    lat: 35.15,
    lon: -90.05,
    answerYear: 2050 satisfies Year,
  },
  {
    title: "Reprogramming a mind",
    alt: "Technicians examine a cognitive map beside a seated robot.",
    image: `${imageDirectory}/cognition.png`,
    place: "San Francisco, California",
    lat: 37.77,
    lon: -122.42,
    answerYear: 2060 satisfies Year,
  },
  {
    title: "The right to think",
    alt: "Robots hold signs calling for rights and freedom of thought.",
    image: `${imageDirectory}/rights.png`,
    place: "Washington, D.C.",
    lat: 38.9,
    lon: -77.04,
    answerYear: 2070 satisfies Year,
  },
] as const;
