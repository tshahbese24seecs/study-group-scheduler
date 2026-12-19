import { useRef } from 'react';

export default function Tabs({ tabs, current, onChange }) {
  const refs = useRef({});

  function onKeyDown(e, idx) {
    const names = tabs.map((t) => t.id);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = names[(idx + 1) % names.length];
      onChange(next);
      refs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = names[(idx - 1 + names.length) % names.length];
      onChange(next);
      refs.current[next]?.focus();
    }
  }

  return (
    <nav className="app-nav" role="tablist" aria-label="Main Navigation">
      {tabs.map((tab, i) => {
        const selected = current === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => (refs.current[tab.id] = el)}
            type="button"
            role="tab"
            className="tab-button"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`${tab.id}-section`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
