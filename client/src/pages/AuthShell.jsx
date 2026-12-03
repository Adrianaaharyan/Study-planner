export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand light">
          <div className="brand-mark">S</div>
          <span>StudyFlow</span>
        </div>
        <div>
          <h1>Plan smarter.<br />Study consistently.</h1>
          <p>Subjects, assignments, deadlines and study time — all in one dashboard that shows how your week is really going.</p>
          <ul className="hero-points">
            <li>Subject-wise study plans with weekly goals</li>
            <li>Deadline tracking with overdue alerts</li>
            <li>Daily &amp; weekly productivity charts</li>
          </ul>
        </div>
        <small>Capstone Project · MERN Stack</small>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
