export default function Home() {
  return (
    <main className="av-main">
      <section className="av-hero">
        <h1 className="flicker">Arcade Vault</h1>
        <p className="sub">
          INSERT COIN <span className="blink">_</span>
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <button className="btn lg pulse">Jugar</button>
          <button className="btn magenta lg">Salón</button>
          <button className="btn ghost lg">Ayuda</button>
        </div>
      </section>
    </main>
  );
}
