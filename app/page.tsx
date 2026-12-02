"use client";

import { useState, type CSSProperties } from "react";
import { firstYear, scenarios, venue, years } from "../data/scenarios";
import { distanceKm, onMap, type Place } from "../lib/geo";
import { CookieNotice, useSurveillance, Watching } from "./watcher";
import WorldMap from "./world-map";

// lat and lon are null when a round has no known place (the "you" round without location access).
type Scenario = { title: string; headline: string; explanation: string; alt: string; image: string; place: string; lat: number | null; lon: number | null; answerYear: number };
type Guess = Place & { year: number };

const minYear = firstYear;
const ticks = [firstYear, ...years];
const maxYear = years[years.length - 1];
const startYear = Math.round((minYear + maxYear) / 2);
const maxPoints = 1000;
const format = (value: number) => value.toLocaleString("en-US");

// Full marks for the exact year, falling evenly to zero at the widest possible miss.
function yearPoints(guess: number, answer: number) {
  return Math.max(0, Math.round(maxPoints * (1 - Math.abs(guess - answer) / (maxYear - minYear))));
}

// Full marks on the spot, about a third left at 600 km, nearly nothing across the country.
function placePoints(km: number) {
  return Math.round(maxPoints * Math.exp(-km / 600));
}

function yearsOff(guess: number, answer: number) {
  const gap = Math.abs(guess - answer);
  return gap === 0 ? "Exactly right" : `${gap} ${gap === 1 ? "year" : "years"} off`;
}

function whereIs(scene: Scenario): Place | null {
  return scene.lat === null || scene.lon === null ? null : { lat: scene.lat, lon: scene.lon };
}

function score(guess: Guess, scene: Scenario) {
  const answer = whereIs(scene);
  const km = answer && distanceKm(guess, answer);
  const year = yearPoints(guess.year, scene.answerYear);
  const place = km === null ? 0 : placePoints(km);
  return { km, year, place, total: year + place };
}

const maxScore = (rounds: readonly Scenario[]) => rounds.reduce((sum, scene) => sum + maxPoints * (whereIs(scene) ? 2 : 1), 0);

// The last round: a picture the page took of the player while they were guessing.
function selfieRound(image: string, takenAt: Date): Scenario {
  const time = takenAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  // Only a place the map can show counts as known.
  const here = venue && onMap(venue) ? venue : null;
  return {
    title: "You",
    headline: "This one is you",
    explanation: `This page took your picture at ${time} today, while you were busy guessing. The picture never left your browser and is gone when you close this tab.`,
    alt: "A photo of you, taken by this page a few minutes ago.",
    image,
    place: here ? here.place : "Right here",
    lat: here ? here.lat : null,
    lon: here ? here.lon : null,
    answerYear: takenAt.getFullYear(),
  };
}

function shuffledScenarios() {
  const shuffled = [...scenarios];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function Game() {
  const [screen, setScreen] = useState<"intro" | "play" | "feedback" | "results">("intro");
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [year, setYear] = useState<number>(startYear);
  const [pin, setPin] = useState<Place | null>(null);
  // The map grows when the pointer or keyboard reaches it and stays large, including while
  // the year slider is dragged, until the pointer goes back to the photo.
  const [mapOpen, setMapOpen] = useState(false);
  const [rounds, setRounds] = useState<readonly Scenario[]>(scenarios);
  const watcher = useSurveillance();
  const [selfie, setSelfie] = useState<{ image: string; takenAt: Date } | null>(null);

  const index = Math.min(guesses.length, rounds.length - 1);
  const scene = rounds[index];
  const current = pin && { ...pin, year };
  const currentScore = current && score(current, scene);
  const banked = guesses.reduce((sum, guess, i) => sum + score(guess, rounds[i]).total, 0);
  const total = banked + (screen === "feedback" && currentScore ? currentScore.total : 0);

  function takeSelfie() {
    const image = watcher.snapshot();
    const taken = image ? { image, takenAt: new Date() } : null;
    if (taken) setSelfie(taken);
    return taken;
  }

  function guess() {
    // Take the picture mid-game, when the player is absorbed in the second scenario.
    if (!selfie && guesses.length >= 1) takeSelfie();
    setScreen("feedback");
  }

  function start() {
    setSelfie(null);
    setRounds(shuffledScenarios());
    setGuesses([]);
    setYear(startYear);
    setPin(null);
    setMapOpen(false);
    setScreen("play");
  }

  function advance() {
    if (!current) return;
    setGuesses([...guesses, current]);
    setYear(startYear);
    setPin(null);
    setMapOpen(false);
    const last = index === rounds.length - 1;
    // If the camera is on, the game has one more round than it admitted to.
    const taken = last && rounds.length === scenarios.length ? selfie ?? takeSelfie() : null;
    if (taken) setRounds([...rounds, selfieRound(taken.image, taken.takenAt)]);
    setScreen(last && !taken ? "results" : "play");
  }

  return (
    <main className={`app ${screen}`}>
      <header className="top">
        <span className="brand"><span className="mark" aria-hidden="true">◷</span> Future Time Guesser <Watching video={watcher.video} stream={watcher.stream} /></span>
        {(screen === "play" || screen === "feedback") && <span className="label">Scenario {index + 1} of {rounds.length}</span>}
        {screen !== "intro" && <span className="tally"><strong>{format(total)}</strong> pts</span>}
      </header>

      {screen === "intro" ? (
        <section className="intro">
          <p className="label">{minYear} — {maxYear}</p>
          <h1>Guess the<br /><em>future.</em></h1>
          <blockquote>If AI is very successful and recursive self improvement occurs before 2030</blockquote>
          <p>For each of five scenarios, slide to the year you think it happens and drop a pin on the map of the United States where you think it is. The closer you get, the more you score: up to {format(maxPoints)} points for the year and {format(maxPoints)} for the place.</p>
          <button className="primary" onClick={start}>Start game</button>
        </section>
      ) : screen === "play" ? <>
        <section className="stage">
          <div className="photo"><img src={scene.image} alt={scene.alt} onPointerEnter={() => setMapOpen(false)} /></div>
          <div className={mapOpen ? "dock open" : "dock"} onPointerEnter={() => setMapOpen(true)} onFocus={() => setMapOpen(true)}>
            <WorldMap key={index} year={year} pin={pin} onPin={setPin} />
          </div>
        </section>
        <footer className="bar">
          <div className="slider">
            <label htmlFor="year">When is this?</label>
            <div className="track">
              <input
                id="year"
                type="range"
                min={minYear}
                max={maxYear}
                step={1}
                value={year}
                onChange={event => setYear(Number(event.target.value))}
                style={{ "--fill": `${((year - minYear) / (maxYear - minYear)) * 100}%` } as CSSProperties}
              />
              <div className="ticks" aria-hidden="true">{ticks.map(tick => (
                <span key={tick} style={{ "--at": (tick - minYear) / (maxYear - minYear) } as CSSProperties}>{tick}</span>
              ))}</div>
            </div>
            <output htmlFor="year">{year}</output>
          </div>
          <div className="submit">
            <button className="primary" disabled={!pin} aria-describedby="pin-status" onClick={guess}>Guess</button>
            <p id="pin-status" className="note" aria-live="polite">{pin ? "Year and place set" : "Drop a pin on the map first"}</p>
          </div>
        </footer>
      </> : screen === "feedback" && current && currentScore ? <>
        <section className="stage reveal">
          <article className="record">
            <img src={scene.image} alt={scene.alt} />
            <p className="label">{scene.answerYear} · {scene.place}</p>
            <h1>{scene.headline}</h1>
            {scene.explanation && <p>{scene.explanation}</p>}
          </article>
          <div className="stage-map">
            {whereIs(scene)
              ? <WorldMap key={`answer ${index}`} year={scene.answerYear} marks={[{ guess: current, answer: whereIs(scene)!, label: scene.place }]} zoomToMarks />
              : <WorldMap key={`answer ${index}`} year={scene.answerYear} pin={current} />}
          </div>
        </section>
        <footer className="bar" aria-live="polite">
          <div className="result">
            <p className="points">+{currentScore.year}</p>
            <p><strong>{scene.answerYear}</strong> · {yearsOff(current.year, scene.answerYear)}<br /><span>You said {current.year}</span></p>
          </div>
          <div className="result">
            <p className="points">+{currentScore.place}</p>
            <p><strong>{scene.place}</strong><br /><span>{currentScore.km === null ? "No place to score this round" : `Your pin was ${format(Math.round(currentScore.km))} km away`}</span></p>
          </div>
          <button className="primary" onClick={advance}>{index === rounds.length - 1 ? "View results" : "Next scenario"}</button>
        </footer>
      </> : <>
        <section className="stage results">
          <div className="stage-map">
            <WorldMap year={maxYear} marks={rounds.flatMap((item, i) => {
              const answer = whereIs(item);
              return answer ? [{ guess: guesses[i], answer, label: String(i + 1) }] : [];
            })} />
          </div>
          <ol>{rounds.map((item, i) => {
            const result = score(guesses[i], item);
            return (
              <li key={item.title}>
                <img src={item.image} alt="" />
                <div>
                  <span>{i + 1}. {item.title}</span>
                  <p>{item.answerYear} · {yearsOff(guesses[i].year, item.answerYear).toLowerCase()} · {result.year} pts</p>
                  <p>{item.place}{result.km !== null && ` · ${format(Math.round(result.km))} km away · ${result.place} pts`}</p>
                </div>
                <strong>{format(result.total)}</strong>
              </li>
            );
          })}</ol>
        </section>
        <footer className="bar">
          <p className="final"><strong>{format(total)}</strong> of {format(maxScore(rounds))} points</p>
          <button className="primary" onClick={() => setScreen("intro")}>Play again</button>
        </footer>
      </>}
      <CookieNotice />
    </main>
  );
}
