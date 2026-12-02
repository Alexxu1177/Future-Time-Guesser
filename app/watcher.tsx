"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

const COOKIES_ACCEPTED = 293;

/**
 * Surveillance theatre that starts when the site opens. Everything here stays in the
 * page: nothing is recorded to disk, stored or sent anywhere.
 *
 *  - The browser's real prompt for the camera and microphone. If the visitor allows it,
 *    the feed runs unseen and `snapshot()` can take a still for the game's final round.
 *    The browser's own "camera in use" indicator still shows.
 */
export function useSurveillance() {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    let cancelled = false;
    let granted: MediaStream | null = null;
    // Browsers only offer these on secure pages; elsewhere there is nothing to ask for.
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true }).then(media => {
      if (cancelled) return media.getTracks().forEach(track => track.stop());
      granted = media;
      setStream(media);
    }).catch(() => { /* Declined or no devices: the game carries on without them. */ });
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

  return { video, stream, snapshot };
}

/**
 * Keeps the camera feed running out of sight so `snapshot()` has a frame to copy.
 * Nothing is shown on the page: the photo is meant to be a surprise in the final round.
 */
export function Watching({ video, stream }: { video: RefObject<HTMLVideoElement | null>; stream: MediaStream | null }) {
  if (!stream) return null;
  // Muted so the microphone is not played back through the speakers.
  return <video ref={video} className="watching" autoPlay muted playsInline aria-hidden="true" tabIndex={-1} />;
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
