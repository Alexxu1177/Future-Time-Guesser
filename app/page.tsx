"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { scenarios, years } from "../data/scenarios";

function shuffledScenarios() {
  const shuffled = [...scenarios];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const minYear = years[0];
const maxYear = years[years.length - 1];
const startYear = Math.round((minYear + maxYear) / 2);
const maxPoints = 1000;

// Full marks for the exact year, falling evenly to zero at the widest possible miss.
function pointsFor(guess: number, answer: number) {
  return Math.round(maxPoints * (1 - Math.abs(guess - answer) / (maxYear - minYear)));
}

function yearsOff(guess: number, answer: number) {
  const gap = Math.abs(guess - answer);
  return gap === 0 ? "Exactly right" : `${gap} ${gap === 1 ? "year" : "years"} off`;
}

export default function Game() {
  const [screen, setScreen] = useState<"intro" | "preview" | "play" | "feedback" | "results">("intro");
  const [guesses, setGuesses] = useState<number[]>([]);
  const [selected, setSelected] = useState<number>(startYear);
  const [rounds, setRounds] = useState<readonly (typeof scenarios)[number][]>(scenarios);
  const [preview, setPreview] = useState<readonly (typeof scenarios)[number][]>(scenarios);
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

  const total = guesses.reduce((sum, guess, i) => sum + pointsFor(guess, rounds[i].answerYear), 0);

  function start() {
    setRounds(shuffledScenarios());
    setPreview(shuffledScenarios());
    setPreviewIndex(0);
    setLoadedImage(null);
    setGuesses([]);
    setSelected(startYear);
    setScreen("preview");
  }

  function advance() {
    setGuesses([...guesses, selected]);
    setSelected(startYear);
    setScreen(index === rounds.length - 1 ? "results" : "play");
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-7 sm:px-10">
      <header><span className="mark" aria-hidden="true">◷</span> Future Time Guesser</header>
      {screen === "results" ? (
        <section className="results">
          <p className="label">Session complete</p>
          <h1>Your predictions</h1>
          <p className="score"><strong>{total.toLocaleString("en-US")}</strong> of {(maxPoints * rounds.length).toLocaleString("en-US")} points</p>
          <ol>{rounds.map((item, i) => (
            <li key={item.title}>
              <img src={item.image} alt="" />
              <div><span>{item.title}</span><p>Your guess: {guesses[i]} · Answer: {item.answerYear} · {yearsOff(guesses[i], item.answerYear)}</p></div>
              <strong>{pointsFor(guesses[i], item.answerYear)} pts</strong>
            </li>
          ))}</ol>
          <button className="primary" onClick={() => setScreen("intro")}>Play again</button>
        </section>
      ) : screen === "intro" ? (
        <section className="intro panel">
          <p className="label">2030 — 2070</p>
          <h1>Guess the<br /><em>future.</em></h1>
          <blockquote className="my-5 border-l-2 border-[#993F2C] pl-4 text-xl italic">If AI is very successful and recursive self improvement occurs before 2030</blockquote>
          <p>Preview five images for five seconds each. Then slide to the year you think each scenario happens. The closer your guess, the more points you score, up to {maxPoints.toLocaleString("en-US")} per scenario.</p>
          <button className="primary" onClick={start}>Start game</button>
        </section>
      ) : screen === "preview" ? (
        <section className="round">
          <h1 className="label" aria-live="polite">Preview {previewIndex + 1} of {preview.length}</h1>
          <div className="photo">
            <img key={previewScene.image} src={previewScene.image} alt={previewScene.alt} onLoad={() => setLoadedImage(previewScene.image)} />
          </div>
        </section>
      ) : (
        <section className="round">
          <h1 className="label">Scenario {index + 1} of {rounds.length}</h1>
          <div className="photo"><img src={scene.image} alt={scene.alt} /></div>
          <div className="panel" aria-live="polite">
            {screen === "feedback" ? <>
              <p className="points">+{pointsFor(selected, scene.answerYear)} <span>points</span></p>
              <p><strong>{yearsOff(selected, scene.answerYear)}.</strong> You chose {selected}. The scenario answer is {scene.answerYear}.</p>
              <button className="primary" onClick={advance}>{index === rounds.length - 1 ? "View results" : "Next scenario"}</button>
            </> : <>
              <div className="slider">
                <label htmlFor="year">Which year would you choose?</label>
                <output htmlFor="year">{selected}</output>
                <input
                  id="year"
                  type="range"
                  min={minYear}
                  max={maxYear}
                  step={1}
                  value={selected}
                  onChange={event => setSelected(Number(event.target.value))}
                  style={{ "--fill": `${((selected - minYear) / (maxYear - minYear)) * 100}%` } as CSSProperties}
                />
                <div className="ticks" aria-hidden="true">{years.map(year => (
                  <span key={year}>{year}</span>
                ))}</div>
              </div>
              <button className="primary" onClick={() => setScreen("feedback")}>Submit guess</button>
            </>}
          </div>
        </section>
      )}
    </main>
  );
}
