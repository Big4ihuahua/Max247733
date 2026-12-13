/** Lightweight stand-in for the WebGL scene: soft colour fields and a fixed dust layer, no JavaScript animation. */
export function StaticPoster() {
  return (
    <div className="webgl webgl-static" aria-hidden="true">
      <span className="poster-glow poster-glow-a" />
      <span className="poster-glow poster-glow-b" />
      <span className="poster-glow poster-glow-c" />
      <span className="poster-dust" />
    </div>
  );
}
