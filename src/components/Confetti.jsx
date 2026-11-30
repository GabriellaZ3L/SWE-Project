// Draws one confetti burst on the screen (animation is in styles.css).
export default function Confetti({ burst }) {
  return (
    <div className="confetti" style={{ left: burst.x, top: burst.y }} aria-hidden="true">
      {burst.pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            background: p.color,
            "--dx": `${p.dx}px`,
            "--dy": `${p.dy}px`,
            "--spin": `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}
