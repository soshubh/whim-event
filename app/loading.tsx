export default function Loading() {
  return (
    <main className="app-shell app-shell-loading" aria-busy="true">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">EH</span>
          <div>
            <strong>EventHook</strong>
            <p>Webhook event ops</p>
          </div>
        </div>

        <div className="nav-list">
          {Array.from({ length: 6 }).map((_, index) => (
            <span className="loading-pill" key={index} />
          ))}
        </div>

        <div className="sidebar-note">
          <span>Loading</span>
          <strong>Preparing workspace</strong>
          <p>Fetching event, roles, and dashboard data.</p>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="loading-copy">
            <span className="loading-chip" />
            <span className="loading-line loading-title" />
            <span className="loading-line loading-meta" />
          </div>
          <div className="topbar-actions">
            <span className="loading-button" />
            <span className="loading-button" />
            <span className="loading-button" />
          </div>
        </header>

        <section className="hero-panel">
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

        <section className="section-block loading-card">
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
      </div>
    </main>
  );
}
