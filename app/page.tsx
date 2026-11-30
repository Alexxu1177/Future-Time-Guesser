"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { scenarios, years } from "../data/scenarios";
import { distanceKm, type Place } from "../lib/geo";
import WorldMap from "./world-map";

type Scenario = (typeof scenarios)[number];
type Guess = Place & { year: number };

const minYear = years[0];
const maxYear = years[years.length - 1];
const startYear = Math.round((minYear + maxYear) / 2);
const maxPoints = 1000;
const format = (value: number) => value.toLocaleString("en-US");

// Full marks for the exact year, falling evenly to zero at the widest possible miss.
function yearPoints(guess: number, answer: number) {
  return Math.round(maxPoints * (1 - Math.abs(guess - answer) / (maxYear - minYear)));
}

// Full marks on the spot, about a third left at 2,000 km, nearly nothing across the world.
function placePoints(km: number) {
  return Math.round(maxPoints * Math.exp(-km / 2000));
}

function yearsOff(guess: number, answer: number) {
  const gap = Math.abs(guess - answer);
  return gap === 0 ? "Exactly right" : `${gap} ${gap === 1 ? "year" : "years"} off`;
}

function score(guess: Guess, scene: Scenario) {
  const km = distanceKm(guess, scene);
  const year = yearPoints(guess.year, scene.answerYear);
  const place = placePoints(km);
  return { km, year, place, total: year + place };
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
  const [screen, setScreen] = useState<"intro" | "preview" | "play" | "feedback" | "results">("intro");
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [year, setYear] = useState<number>(startYear);
  const [pin, setPin] = useState<Place | null>(null);
  const [rounds, setRounds] = useState<readonly Scenario[]>(scenarios);
  const [preview, setPreview] = useState<readonly Scenario[]>(scenarios);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const previewScene = preview[previewIndex];

  useEffect(() => {
    if (screen !== "preview" || loadedImage !== previewScene.image) return;
    const timer = window.setTimeout(() => {
      if (previewIndex + 1 === preview.length) setScreen("play");
      else setPreviewIndex(previewIndex + 1);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [screen, loadedImage, previewScene.image, previewIndex, preview.length]);

  const index = Math.min(guesses.length, rounds.length - 1);
  const scene = rounds[index];
  const current = pin && { ...pin, year };
  const currentScore = current && score(current, scene);
  const banked = guesses.reduce((sum, guess, i) => sum + score(guess, rounds[i]).total, 0);
  const total = banked + (screen === "feedback" && currentScore ? currentScore.total : 0);

  function start() {
    setRounds(shuffledScenarios());
    setPreview(shuffledScenarios());
    setPreviewIndex(0);
    setLoadedImage(null);
    setGuesses([]);
    setYear(startYear);
    setPin(null);
    setScreen("preview");
  }

  function advance() {
    if (!current) return;
    setGuesses([...guesses, current]);
    setYear(startYear);
    setPin(null);
    setScreen(index === rounds.length - 1 ? "results" : "play");
  }

  return (
    <main className={`app ${screen}`}>
      <header className="top">
        <span className="brand"><span className="mark" aria-hidden="true">◷</span> Future Time Guesser</span>
        {(screen === "play" || screen === "feedback") && <span className="label">Scenario {index + 1} of {rounds.length}</span>}
        {screen === "preview" && <span className="label" aria-live="polite">Preview {previewIndex + 1} of {preview.length}</span>}
        {screen !== "intro" && screen !== "preview" && <span className="tally"><strong>{format(total)}</strong> pts</span>}
      </header>

      {screen === "intro" ? (
        <section className="intro">
          <p className="label">2030 — 2070</p>
          <h1>Guess the<br /><em>future.</em></h1>
          <blockquote>If AI is very successful and recursive self improvement occurs before 2030</blockquote>
          <p>Preview five images for five seconds each. Then, for each scenario, slide to the year you think it happens and drop a pin where you think it is. The closer you get, the more you score: up to {format(maxPoints)} points for the year and {format(maxPoints)} for the place.</p>
          <p>The map’s sea ice shrinks as you move through the decades, following climate-model projections for a high-emissions future.</p>
          <button className="primary" onClick={start}>Start game</button>
        </section>
      ) : screen === "preview" ? <>
        <section className="stage">
          <div className="photo">
            <img key={previewScene.image} src={previewScene.image} alt={previewScene.alt} onLoad={() => setLoadedImage(previewScene.image)} />
          </div>
        </section>
        <footer className="bar"><p className="note">Take a look at each scene. Guessing starts after the preview.</p></footer>
      </> : screen === "play" ? <>
        <section className="stage">
          <div className="photo"><img src={scene.image} alt={scene.alt} /></div>
          <div className="dock">
            <WorldMap key={index} year={year} pin={pin} onPin={setPin} />
            <p className="dock-hint">{pin ? "Pin placed · hover to adjust" : "Hover the map, then click to drop your pin"}</p>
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
              <div className="ticks" aria-hidden="true">{years.map(tick => <span key={tick}>{tick}</span>)}</div>
            </div>
            <output htmlFor="year">{year}</output>
          </div>
          <div className="submit">
            <button className="primary" disabled={!pin} aria-describedby="pin-status" onClick={() => setScreen("feedback")}>Guess</button>
            <p id="pin-status" className="note" aria-live="polite">{pin ? "Year and place set" : "Drop a pin on the map first"}</p>
          </div>
        </footer>
      </> : screen === "feedback" && current && currentScore ? <>
        <section className="stage">
          <div className="stage-map">
            <WorldMap key={`answer ${index}`} year={scene.answerYear} marks={[{ guess: current, answer: scene, label: scene.place }]} zoomToMarks />
          </div>
          <div className="thumb"><img src={scene.image} alt={scene.alt} /></div>
        </section>
        <footer className="bar" aria-live="polite">
          <div className="result">
            <p className="points">+{currentScore.year}</p>
            <p><strong>{scene.answerYear}</strong> · {yearsOff(current.year, scene.answerYear)}<br /><span>You said {current.year}</span></p>
          </div>
          <div className="result">
            <p className="points">+{currentScore.place}</p>
            <p><strong>{scene.place}</strong><br /><span>Your pin was {format(Math.round(currentScore.km))} km away</span></p>
          </div>
          <button className="primary" onClick={advance}>{index === rounds.length - 1 ? "View results" : "Next scenario"}</button>
        </footer>
      </> : <>
        <section className="stage results">
          <div className="stage-map">
            <WorldMap year={maxYear} marks={rounds.map((item, i) => ({ guess: guesses[i], answer: item, label: String(i + 1) }))} />
          </div>
          <ol>{rounds.map((item, i) => {
            const result = score(guesses[i], item);
            return (
              <li key={item.title}>
                <img src={item.image} alt="" />
                <div>
                  <span>{i + 1}. {item.title}</span>
                  <p>{item.answerYear} · {yearsOff(guesses[i].year, item.answerYear).toLowerCase()} · {result.year} pts</p>
                  <p>{item.place} · {format(Math.round(result.km))} km away · {result.place} pts</p>
                </div>
                <strong>{format(result.total)}</strong>
              </li>
            );
          })}</ol>
        </section>
        <footer className="bar">
          <p className="final"><strong>{format(total)}</strong> of {format(maxPoints * 2 * rounds.length)} points</p>
          <button className="primary" onClick={() => setScreen("intro")}>Play again</button>
        </footer>
      </>}
    </main>
  );
}
