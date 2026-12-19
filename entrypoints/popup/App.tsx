import { useEffect, useState } from 'react';
import {
  CATEGORIES,
  loadSettings,
  updateSettings,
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

  const toggleMaster = () => {
    const enabled = !settings.enabled;
    setSettings({ ...settings, enabled });
    void updateSettings((cur) => ({ ...cur, enabled }));
  };
  const toggleCategory = (id: CategoryId) => {
    const value = !settings.categories[id];
    setSettings({ ...settings, categories: { ...settings.categories, [id]: value } });
    void updateSettings((cur) => ({ ...cur, categories: { ...cur.categories, [id]: value } }));
  };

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
