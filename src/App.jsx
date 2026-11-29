import { experiments } from './data/experiments';
import './App.css';

export default function App() {
  const completedCount = experiments.filter(
    (experiment) => experiment.status === 'completed',
  ).length;

  return (
    <main className="diary">
      <header className="diary__header">
        <span>Harshita’s motion laboratory</span>
        <span>Est. 2026</span>
      </header>

      <section className="diary__intro">
        <p className="diary__eyebrow">
          An ongoing collection of experiments
        </p>

        <h1 className="diary__title">
          The Animation
          <br />
          <em>Diaries.</em>
        </h1>

        <p className="diary__description">
          Studies in movement, curious interactions,
          and things that felt worth making.
        </p>

        <a className="diary__link" href="#experiment-001">
          Explore the first entry
        </a>
      </section>

      <div className="diary__experiments">
        {experiments.map(({ id, Component }) => (
          <Component key={id} />
        ))}
      </div>

      <footer className="diary__footer">
        <span>
          {String(completedCount).padStart(3, '0')} completed /
          endless possibilities
        </span>

        <span>A collection in progress.</span>
      </footer>
    </main>
  );
}