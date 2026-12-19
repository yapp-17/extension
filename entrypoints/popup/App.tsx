import { useEffect, useState } from 'react';

import {
  CATEGORIES,
  loadSettings,
  saveCategory,
  saveEnabled,
  statusText,
  type Settings,
} from '@/utils/settings';

import './App.css';

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  // 화면은 바로 바꾸고, 저장은 해당 항목만 기록한다(다른 팝업이 바꾼 값을 덮어쓰지 않는다).
  const toggle = (settings: Settings) => {
    setSettings({ ...settings, enabled: !settings.enabled });
    void saveEnabled(!settings.enabled);
  };

  const check = (settings: Settings, index: number) => {
    const checked = !settings.categories[index];
    setSettings({ ...settings, categories: settings.categories.map((v, j) => (j === index ? checked : v)) });
    void saveCategory(index, checked);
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
            onClick={() => toggle(settings)}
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
                    onChange={() => check(settings, i)}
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
