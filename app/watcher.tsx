"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Place } from "../lib/geo";

const COOKIES_ACCEPTED = 293;
// Set to false to stop asking where the visitor is. The final "you" round then has no place to score.
const ASK_LOCATION = true;

/**
 * Surveillance theatre that starts when the site opens. Everything here stays in the
 * page: nothing is recorded to disk, stored or sent anywhere.
 *
 *  - The browser's real prompt for the camera and microphone. If the visitor allows it,
 *    a small live picture of them appears in the header, and `snapshot()` can take a
 *    still for the game's final round.
 *  - The browser's real prompt for location, used as the answer to that round.
 */
export function useSurveillance() {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [place, setPlace] = useState<Place | null>(null);

  useEffect(() => {
    let cancelled = false;
    let granted: MediaStream | null = null;
    // Browsers only offer these on secure pages; elsewhere there is nothing to ask for.
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true }).then(media => {
      if (cancelled) return media.getTracks().forEach(track => track.stop());
      granted = media;
      setStream(media);
    }).catch(() => { /* Declined or no devices: the game carries on without them. */ });
    if (ASK_LOCATION) navigator.geolocation?.getCurrentPosition(
      // Two decimal places is about a kilometre, which is all a national map can show.
      ({ coords }) => { if (!cancelled) setPlace({ lat: Number(coords.latitude.toFixed(2)), lon: Number(coords.longitude.toFixed(2)) }); },
      () => { /* Declined or unavailable. */ },
      { maximumAge: 600_000, timeout: 20_000 },
    );
    return () => {
      cancelled = true;
      granted?.getTracks().forEach(track => track.stop());
    };
  }, []);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  /** A still from the camera as an in-memory image, or null if the camera is not running. */
  function snapshot() {
    const source = video.current;
    if (!source || !source.videoWidth) return null;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")?.drawImage(source, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
  }

  return { video, stream, place, snapshot };
}

/** The live camera thumbnail for the header. */
export function Watching({ video, stream }: { video: RefObject<HTMLVideoElement | null>; stream: MediaStream | null }) {
  if (!stream) return null;
  return (
    <span className="watching" title="Your camera and microphone are on. Nothing is recorded or sent.">
      {/* Muted so the microphone is not played back through the speakers. */}
      <video ref={video} autoPlay muted playsInline aria-label="Live view from your camera" />
      <span className="live" aria-hidden="true" />
    </span>
  );
}

/** A notice that cookies were "accepted" on the visitor's behalf. Only text: the site sets no cookies. */
export function CookieNotice() {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(false), 8000);
    return () => window.clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <div className="cookies" role="status">
      <p><strong>{COOKIES_ACCEPTED} cookies accepted</strong></p>
      <button type="button" aria-label="Dismiss" onClick={() => setShown(false)}>×</button>
    </div>
  );
}
