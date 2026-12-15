export function SectionHead({ kicker, color, title }: { kicker: string; color: "cyan" | "magenta" | "yellow" | "green"; title: string }) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`}>{kicker}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}
