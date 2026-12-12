/** Light, motionless stand-in for the WebGL scene: the same palette and glow, drawn with CSS only. */
export function StaticBackdrop() {
  return (
    <div className="webgl webgl-static" aria-hidden="true">
      <span className="static-glow static-glow-a" />
      <span className="static-glow static-glow-b" />
      <span className="static-orb" />
      <span className="static-stars" />
    </div>
  );
}
