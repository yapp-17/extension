import { useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';

import {
  CATEGORIES,
  STORAGE_KEY,
  loadSettings,
  normalize,
  saveSettings,
  statusText,
  type Settings,
} from '@/utils/settings';

import './App.css';

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const latest = useRef<Settings | null>(null);

  const apply = (next: Settings) => {
    latest.current = next;
    setSettings(next);
  };

  useEffect(() => {
    loadSettings().then((s) => {
      if (!latest.current) apply(s);
    });
    // 다른 팝업이 바꾼 값을 반영해, 아래의 즉시 저장이 낡은 값을 덮지 않게 한다.
    const onChanged = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area === 'local' && changes[STORAGE_KEY]) apply(normalize(changes[STORAGE_KEY].newValue));
    };
    browser.storage.onChanged.addListener(onChanged);
    return () => browser.storage.onChanged.removeListener(onChanged);
  }, []);

  // 저장은 큐·락을 거치지 않고 즉시 요청한다(직후 팝업을 닫아도 유실되지 않도록).
  const commit = (next: Settings) => {
    apply(next);
    void saveSettings(next);
  };

  const toggle = () => {
    const cur = latest.current;
    if (cur) commit({ ...cur, enabled: !cur.enabled });
  };

  const check = (index: number) => {
    const cur = latest.current;
    if (cur) commit({ ...cur, categories: cur.categories.map((v, j) => (j === index ? !v : v)) });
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
            onClick={toggle}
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
                  <input type="checkbox" checked={settings.categories[i]} onChange={() => check(i)} />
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
