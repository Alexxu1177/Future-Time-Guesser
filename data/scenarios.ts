// The decades labelled under the year slider. Answer years can be any year on the slider.
export const years = [2030, 2040, 2050, 2060, 2070] as const;

// The slider starts here, before the first scenario decade, so the present day can be guessed.
export const firstYear = 2026;

// Where the game is being played, used as the answer for the final round (a photo of the
// player). Set it to the presentation venue, for example
//   { place: "Chicago, Illinois", lat: 41.88, lon: -87.63 }
// It must be in the lower 48 states or D.C. While it is null, that round scores the year only.
export const venue: { place: string; lat: number; lon: number } | null = { place: "Pittsburgh, Pennsylvania", lat: 40.4406, lon: -79.9959 };

const imageDirectory = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;

// The game plays these in the order they are listed here.
// The headline and explanation are revealed after the player guesses.
// PLACEHOLDER TEXT: every explanation, and the last three headlines (which repeat the
// title), are stand-ins for the team to replace. An empty explanation ("") is not shown.
// PLACEHOLDER LOCATIONS: the place, lat and lon below are stand-ins until the team
// assigns real ones. They must be in the lower 48 states or D.C., which is all the map covers. Replace all three together for each scenario.
export const scenarios = [
  {
    title: "Students Paint 'Privacy Not Found' on the Fence as Recording Glasses Take Over Campus",
    headline: "Students Paint 'Privacy Not Found' on the Fence as Recording Glasses Take Over Campus",
    explanation: "In the year recording glasses went from novelty to normal, students at Carnegie Mellon protested on the Fence, the campus message board they repaint by hand overnight. The people walking past it are wearing the glasses anyway.",
    alt: "Students Paint 'Privacy Not Found' on the Fence as Recording Glasses Take Over Campus",
    image: `${imageDirectory}/image-1.png`,
    place: "Pittsburgh, Pennsylvania",
    lat: 40.4406,
    lon: -79.9959,
    answerYear: 2029,
  },
  {
    title: "No Mask Mandate",
    headline: "City enforces no mask mandate.",
    explanation: "Drones scan the crowd to ensure that predicted criminals can't enter the stadiums. Face coverings are strictly prohibited. The longer someone spends within six feet of predicted criminals, the more likely they are to commit crimes. ",
    alt: "Spectators entering a stadium at the 2034 Olympics",
    image: `${imageDirectory}/image-2.png`,
    place: "Salt Lake City, Utah",
    lat: 40.7608,
    lon: -111.8910,
    answerYear: 2034,
  },
  {
    title: "Downtown Goes Dark as Every Bedroom Becomes a Workstation",
    headline: "Downtown Goes Dark as Every Bedroom Becomes a Workstation",
    explanation: "With robots doing the physical work, the jobs left for people were monitored home shifts supervising them, all at the same employer-issued desk. The few warm windows are households that were out of work or refused the terms.",
    alt: "Downtown Goes Dark as Every Bedroom Becomes a Workstation.",
    image: `${imageDirectory}/image-3.png`,
    place: "San Francisco, California",
    lat: 37.7749,
    lon: -122.4194,
    answerYear: 2042,
  },
  {
    title: "A Crash in Lagos, Called Early, Pays Out in Las Vegas",
    headline: "A Crash in Lagos, Called Early, Pays Out in Las Vegas",
    explanation: "Open camera feeds and predictive models let anyone bet on a collision 12,000 kilometres away, seconds before it happened. The system that priced the bet did nothing to stop the crash.",
    alt: "Betting on a crash on Kalshi at a party",
    image: `${imageDirectory}/image-4.png`,
    place: "Las Vegas, Nevada",
    lat: 36.1750,
    lon: -115.1372,
    answerYear: 2047,
  },
  {
    title: "Times Square Billboards Now Cast Passers-by in Their Own Ads",
    headline: "Times Square Billboards Now Cast Passers-by in Their Own Ads",
    explanation: "Lenses in the screen frames identified each passer-by and changed the nearest ad to suit them: a luxury watch for the man in the coat, a payment plan for the courier. Nobody else stops to stare.",
    alt: "Times Square Billboards Now Cast Passers-by in Their Own Ads",
    image: `${imageDirectory}/image-5.png`,
    place: "New York City, New York",
    lat: 40.7580,
    lon: -73.9855,
    answerYear: 2042,
  },
] as const;
