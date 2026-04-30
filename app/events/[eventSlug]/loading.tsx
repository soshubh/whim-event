export default function EventSectionLoading() {
  return (
    <>
      <section className="hero-panel loading-card section-loading">
        <div className="loading-copy">
          <span className="loading-chip" />
          <span className="loading-line loading-heading" />
          <span className="loading-line" />
          <span className="loading-line loading-short" />
        </div>
        <div className="webhook-card loading-card">
          <span className="loading-line loading-short" />
          <span className="loading-line" />
          <span className="loading-line loading-short" />
        </div>
      </section>

      <section className="stats-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <article className="stat-card loading-card" key={index}>
            <span className="loading-line loading-short" />
            <span className="loading-line loading-title" />
            <span className="loading-line loading-short" />
          </article>
        ))}
      </section>

      <section className="section-block loading-card section-loading">
        <div className="loading-copy">
          <span className="loading-chip" />
          <span className="loading-line loading-short" />
        </div>
        <div className="loading-stack">
          {Array.from({ length: 4 }).map((_, index) => (
            <span className="loading-row" key={index} />
          ))}
        </div>
      </section>
    </>
  );
}
