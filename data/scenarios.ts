// The decades labelled under the year slider. Answer years can be any year on the slider.
export const years = [2030, 2040, 2050, 2060] as const;

// The year the game pretends it is being played in: it looks back on its pictures as history.
// Only the start screen's wording uses this.
export const presentYear = 2060;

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
    title: "Everyone who walked past the protest recorded it.",
    headline: "Everyone who walked past the protest recorded it.",
    explanation: "Recording glasses go from a novelty to normal in just a few years. Students paint the Fence overnight, by hand, and by morning the people walking past it are wearing them. This photo was taken on a pair.",
    alt: "Students walk past a campus fence painted with the words '404: Privacy not found'",
    image: `${imageDirectory}/image-1.png`,
    place: "Pittsburgh, Pennsylvania",
    lat: 40.4406,
    lon: -79.9959,
    answerYear: 2029,
  },
  {
    title: "Fear of masked people becomes the new epidemic.",
    headline: "Fear of masked people becomes the new epidemic.",
    explanation: "Drones scan the crowd to ensure that predicted criminals can't enter the stadiums. Face coverings are strictly prohibited. The longer someone spends within six feet of predicted criminals, the more likely they are to commit crimes. ",
    alt: "Spectators entering a stadium at the 2034 Olympics",
    image: `${imageDirectory}/image-2.png`,
    place: "Salt Lake City, Utah",
    lat: 40.7608,
    lon: -111.8910,
    answerYear: 2034,
  },
  {
    title: "Homes are the new cubicles.",
    headline: "Homes are the new cubicles.",
    explanation: "Offices closed, and work became monitored home shifts. The ceiling lights are installed and updated by the company's in-house 'electrician'. A man named Martin Locke accumulated nine client-made tracking chips in his body during his career as a consultant.",
    alt: "Homes are the new cubicles.",
    image: `${imageDirectory}/image-3.png`,
    place: "San Francisco, California",
    lat: 37.7749,
    lon: -122.4194,
    answerYear: 2052,
  },
  {
    title: "Las Vegas gamblers win big on a crash in Lagos",
    headline: "Las Vegas gamblers win big on a crash in Lagos",
    explanation: "Open camera feeds and predictive models let anyone bet on collisions 12,000 kilometres away, minutes before they happen. The system that prices the bets does nothing to stop the crashes.",
    alt: "Betting on a crash on Kalshi at a party",
    image: `${imageDirectory}/image-4.png`,
    place: "Las Vegas, Nevada",
    lat: 36.1750,
    lon: -115.1372,
    answerYear: 2041,
  },
  {
    title: "Times Square sells you to yourself.",
    headline: "Times Square sells you to yourself.",
    explanation: "Lenses in the screen frames identify each passer-by and change the nearest ad to suit them: a luxury watch for the man in the coat, a payment plan for the courier. Nobody else stops to stare.",
    alt: "Times Square sells you to yourself.",
    image: `${imageDirectory}/image-5.png`,
    place: "New York City, New York",
    lat: 40.7580,
    lon: -73.9855,
    answerYear: 2046,
  },
] as const;
