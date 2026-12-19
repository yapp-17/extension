import { useEffect, useState } from 'react';

import { CATEGORIES, loadSettings, saveSettings, statusText, type Settings } from '@/utils/settings';

import './App.css';

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  const update = (next: Settings) => {
    setSettings(next);
    void saveSettings(next);
  };

  return (
    <main className="popup">
      <h1>X-MAS OFF</h1>
      {settings && (
        <>
          <button
            type="button"
            role="switch"
            data-testid="master-toggle"
            aria-checked={settings.enabled}
            className="toggle"
            onClick={() => update({ ...settings, enabled: !settings.enabled })}
          >
            {settings.enabled ? 'ON' : 'OFF'}
          </button>
          <p data-testid="status-text" className="status">
            {statusText(settings)}
          </p>
          <h2 className="category-title">차단하고 싶은 콘텐츠</h2>
          <ul className="categories">
            {CATEGORIES.map((name, i) => (
              <li key={name}>
                <label>
                  <input
                    type="checkbox"
                    checked={settings.categories[i]}
                    onChange={() =>
                      update({
                        ...settings,
                        categories: settings.categories.map((v, j) => (j === i ? !v : v)),
                      })
                    }
                  />
                  {name}
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

export default App;
