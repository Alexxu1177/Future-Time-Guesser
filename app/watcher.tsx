"use client";

import { useEffect, useRef, useState } from "react";

const COOKIES_ACCEPTED = 293;

/**
 * Two bits of surveillance theatre shown when the site opens:
 *
 *  - a notice that cookies were "accepted" on the visitor's behalf. It is only text;
 *    the site sets no cookies.
 *  - a real browser prompt for the camera and microphone. If the visitor allows it, a
 *    small live picture of them appears in the header. The picture and sound never
 *    leave the page: nothing is recorded, stored or sent anywhere.
 */
export default function Watcher() {
  const video = useRef<HTMLVideoElement>(null);
  const [notice, setNotice] = useState(true);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setNotice(false), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let granted: MediaStream | null = null;
    // Browsers only offer the camera on secure pages; elsewhere there is nothing to ask for.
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

  return <>
    {stream && (
      <span className="watching" title="Your camera and microphone are on. Nothing is recorded or sent.">
        {/* Muted so the microphone is not played back through the speakers. */}
        <video ref={video} autoPlay muted playsInline aria-label="Live view from your camera" />
        <span className="live" aria-hidden="true" />
      </span>
    )}
    {notice && (
      <div className="cookies" role="status">
        <p><strong>{COOKIES_ACCEPTED} cookies accepted</strong></p>
        <button type="button" aria-label="Dismiss" onClick={() => setNotice(false)}>×</button>
      </div>
    )}
  </>;
}
