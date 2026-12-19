import { useEffect, useState } from 'react';

import {
  CATEGORIES,
  loadSettings,
  saveCategory,
  saveEnabled,
  type Category,
  type Settings,
} from '@/utils/settings';

import './App.css';

const STATUS_ON = '평범한 12월을 보호하고 있습니다.';

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  if (!settings) return null;

  const toggle = () => {
    const enabled = !settings.enabled;
    setSettings({ ...settings, enabled });
    void saveEnabled(enabled);
  };

  const check = (c: Category, value: boolean) => {
    setSettings({ ...settings, categories: { ...settings.categories, [c]: value } });
    void saveCategory(c, value);
  };

  return (
    <main>
      <h1>X-MAS OFF</h1>
      <p data-testid="status-text">{settings.enabled ? STATUS_ON : ''}</p>
      <button
        type="button"
        role="switch"
        data-testid="master-toggle"
        aria-checked={settings.enabled}
        aria-label="전체 토글"
        onClick={toggle}
      >
        {settings.enabled ? 'ON' : 'OFF'}
      </button>
      <h2>차단하고 싶은 콘텐츠</h2>
      <ul>
        {CATEGORIES.map((c) => (
          <li key={c}>
            <label>
              <input
                type="checkbox"
                checked={settings.categories[c]}
                onChange={(e) => check(c, e.target.checked)}
              />
              {c}
            </label>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default App;
