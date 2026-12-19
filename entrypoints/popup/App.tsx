import { useEffect, useState } from 'react';
import {
  CATEGORIES,
  loadSettings,
  saveSettings,
  statusText,
  type CategoryId,
  type Settings,
} from '../../utils/settings';

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  if (!settings) return null;

  const update = (next: Settings) => {
    setSettings(next);
    void saveSettings(next);
  };

  const toggleMaster = () => update({ ...settings, enabled: !settings.enabled });
  const toggleCategory = (id: CategoryId) =>
    update({ ...settings, categories: { ...settings.categories, [id]: !settings.categories[id] } });

  return (
    <main className="popup">
      <h1>X-MAS OFF</h1>
      <button
        type="button"
        role="switch"
        aria-checked={settings.enabled}
        data-testid="master-toggle"
        className="toggle"
        onClick={toggleMaster}
      >
        {settings.enabled ? 'ON' : 'OFF'}
      </button>
      <p data-testid="status-text" className="status">
        {statusText(settings)}
      </p>
      <section>
        <h2>차단하고 싶은 콘텐츠</h2>
        <ul>
          {CATEGORIES.map(({ id, label }) => (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  checked={settings.categories[id]}
                  onChange={() => toggleCategory(id)}
                />
                {label}
              </label>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
