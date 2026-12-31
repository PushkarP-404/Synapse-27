"use client";

import { useEffect, useRef } from "react";

/**
 * The 3D voyage: a fixed canvas behind the page plus the scroll track that drives it.
 * Children render inside the track, on top of the canvas.
 */
export default function VoyageScene({ children }: { children?: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  const hud = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const abort = new AbortController();
    // Loaded here so three.js never runs on the server or blocks the first paint.
    import("@/lib/voyage/engine")
      .then(({ startVoyage }) => {
        if (abort.signal.aborted || !host.current || !track.current || !hud.current) return;
        return startVoyage({
          host: host.current,
          track: track.current,
          hud: hud.current,
          signal: abort.signal,
        });
      })
      .catch((err) => {
        if (!abort.signal.aborted) console.error("Voyage scene failed to start", err);
      });
    return () => abort.abort();
  }, []);

  return (
    <>
      <div ref={host} aria-hidden="true" />
      <main ref={track} id="voyage" className="voyage" aria-label="Synapse '27 voyage">
        {children}
      </main>
      <pre ref={hud} className="hud" hidden />
    </>
  );
}
