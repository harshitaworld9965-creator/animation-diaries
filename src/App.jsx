import './App.css';
import InTension from './experiments/001-in-tension/InTension';

export default function App() {
  return (
    <main className='diary'>
      <header className='diary__header'>
        <span>Harshita's motion laboratory</span>
        <span>Est. 2026</span>
      </header>

      <section className='diary__intro'>
        <p className='diary__eyebrow'>
          An ongoing collection of experiments
        </p>

        <h1 className='diary__title'>
          The Animation
          <br />
          <em>Diaries.</em>
        </h1>

        <p className='diary__description'>
          Studies in movement, curious interactions, and things that felt worth making.
        </p>
      </section>

      <InTension />

      <footer className='diary__footer'>
        <span>000 experiments / endless possibilites</span>
        <span>First entry coming soon.</span>
      </footer>
    </main>
  );
}