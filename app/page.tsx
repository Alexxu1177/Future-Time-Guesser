"use client";

import { useEffect, useState } from "react";
import { scenarios, years, type Year } from "../data/scenarios";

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
  const [guesses, setGuesses] = useState<Year[]>([]);
  const [selected, setSelected] = useState<Year | null>(null);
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

  const correctCount = guesses.filter((guess, i) => guess === rounds[i].answerYear).length;

  function start() {
    setRounds(shuffledScenarios());
    setPreview(shuffledScenarios());
    setPreviewIndex(0);
    setLoadedImage(null);
    setGuesses([]);
    setSelected(null);
    setScreen("preview");
  }

  function submit() {
    if (selected === null) return;
    setScreen("feedback");
  }

  function advance() {
    if (selected === null) return;
    setGuesses([...guesses, selected]);
    setSelected(null);
    setScreen(index === rounds.length - 1 ? "results" : "play");
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-7 sm:px-10">
      <header><span className="mark" aria-hidden="true">◷</span> Future Time Guesser</header>
      {screen === "results" ? (
        <section className="results">
          <p className="label">Session complete</p>
          <h1>Your predictions</h1>
          <p>{correctCount} correct · {guesses.length - correctCount} incorrect</p>
          <ol>{rounds.map((item, i) => (
            <li key={item.title}>
              <img src={item.image} alt="" />
              <div><span>{item.title}</span><p>Your guess: {guesses[i]} · Correct year: {item.answerYear}</p></div>
              <strong>{guesses[i] === item.answerYear ? "Correct" : "Incorrect"}</strong>
            </li>
          ))}</ol>
          <button className="primary" onClick={() => setScreen("intro")}>Play again</button>
        </section>
      ) : screen === "intro" ? (
        <section className="intro panel">
          <p className="label">2030 — 2070</p>
          <h1>Guess the<br /><em>future.</em></h1>
          <blockquote className="my-5 border-l-2 border-[#993F2C] pl-4 text-xl italic">If AI is very successful and recursive self improvement occurs before 2030</blockquote>
          <p>Preview five images for five seconds each. Then guess the decade for each scenario.</p>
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
              <p className="mt-5"><strong>{selected === scene.answerYear ? "Correct!" : "Incorrect."}</strong> You chose {selected}. The scenario answer is {scene.answerYear}.</p>
              <button className="primary" onClick={advance}>{index === rounds.length - 1 ? "View results" : "Next scenario"}</button>
            </> : <>
              <fieldset>
                <legend>Which decade would you choose?</legend>
                <div className="choices">{years.map(year => (
                  <label key={year}><input type="radio" name="year" checked={selected === year} onChange={() => setSelected(year)} /><span>{year}</span></label>
                ))}</div>
              </fieldset>
              <button className="primary" disabled={selected === null} onClick={submit}>Submit guess</button>
            </>}
          </div>
        </section>
      )}
    </main>
  );
}
