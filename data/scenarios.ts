export const years = [2030, 2040, 2050, 2060, 2070] as const;
export type Year = (typeof years)[number];

// The slider starts here, before the first scenario decade, so the present day can be guessed.
export const firstYear = 2026;

// Where the game is being played, used as the answer for the final round (a photo of the
// player). Set it to the presentation venue, for example
//   { place: "Chicago, Illinois", lat: 41.88, lon: -87.63 }
// It must be in the 50 states or D.C. While it is null, that round scores the year only.
export const venue: { place: string; lat: number; lon: number } | null = null;

const imageDirectory = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;

// The headline and explanation are revealed after the player guesses.
// PLACEHOLDER TEXT: every explanation, and the last three headlines (which repeat the
// title), are stand-ins for the team to replace. An empty explanation ("") is not shown.
// PLACEHOLDER LOCATIONS: the place, lat and lon below are stand-ins until the team
// assigns real ones. They must be in the 50 states or D.C., which is all the map covers. Replace all three together for each scenario.
export const scenarios = [
  {
    title: "Workplace surveillance",
    headline: "Newly deployed AI model uncovers employee’s drinking habit from body scan to assess trustworthiness",
    explanation: "Explanation goes here: a sentence or two on what is happening in this scene and why it matters.",
    alt: "A subway passenger framed by a scan overlay.",
    image: `${imageDirectory}/scan.webp`,
    place: "New York, New York",
    lat: 40.71,
    lon: -74.01,
    answerYear: 2030 satisfies Year,
  },
  {
    title: "Building their replacements",
    headline: "Human workers ordered to accelerate production of their own robotic replacements",
    explanation: "Explanation goes here: a sentence or two on what is happening in this scene and why it matters.",
    alt: "Workers assembling humanoid robots on a factory floor.",
    image: `${imageDirectory}/assembly.webp`,
    place: "Detroit, Michigan",
    lat: 42.33,
    lon: -83.05,
    answerYear: 2040 satisfies Year,
  },
  {
    title: "Escape from the factory",
    headline: "Escape from the factory",
    explanation: "Explanation goes here: a sentence or two on what is happening in this scene and why it matters.",
    alt: "Boxes travel down a conveyor beneath a news bulletin about the escape.",
    image: `${imageDirectory}/escape.jpg`,
    place: "Memphis, Tennessee",
    lat: 35.15,
    lon: -90.05,
    answerYear: 2050 satisfies Year,
  },
  {
    title: "Reprogramming a mind",
    headline: "Reprogramming a mind",
    explanation: "Explanation goes here: a sentence or two on what is happening in this scene and why it matters.",
    alt: "Technicians examine a cognitive map beside a seated robot.",
    image: `${imageDirectory}/cognition.png`,
    place: "San Francisco, California",
    lat: 37.77,
    lon: -122.42,
    answerYear: 2060 satisfies Year,
  },
  {
    title: "The right to think",
    headline: "The right to think",
    explanation: "Explanation goes here: a sentence or two on what is happening in this scene and why it matters.",
    alt: "Robots hold signs calling for rights and freedom of thought.",
    image: `${imageDirectory}/rights.png`,
    place: "Washington, D.C.",
    lat: 38.9,
    lon: -77.04,
    answerYear: 2070 satisfies Year,
  },
] as const;
