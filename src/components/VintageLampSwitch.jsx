import { useEffect, useRef, useState } from 'react';

export function VintageLampSwitch({ theme, onToggle }) {
  const [pulled, setPulled] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function pull() {
    onToggle();
    setPulled(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPulled(false), 650);
  }

  return <div className={`vintage-lamp${theme === 'light' ? ' is-lit' : ''}${pulled ? ' is-pulled' : ''}`}>
    <span className="lamp-hanger" aria-hidden="true" />
    <span className="lamp-shade" aria-hidden="true"><i /></span>
    <button className="lamp-pull" type="button" onClick={pull} aria-pressed={theme === 'light'} aria-label={`Pull the lamp cord to turn warm ${theme === 'dark' ? 'light' : 'dark'} mode on`} title="Pull the lamp cord to change the site lighting">
      <span className="lamp-cord" aria-hidden="true" />
      <span className="lamp-handle" aria-hidden="true" />
    </button>
  </div>;
}
