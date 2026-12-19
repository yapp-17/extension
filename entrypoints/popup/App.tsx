import { useEffect, useRef, useState } from 'react';
import { browser } from 'wxt/browser';

import {
  CATEGORIES,
  MODES,
  MODE_KEY,
  STORAGE_KEY,
  loadMode,
  loadSettings,
  normalize,
  normalizeMode,
  saveMode,
  saveSettings,
  statusText,
  type RemovalMode,
  type Settings,
} from '@/utils/settings';

import './App.css';

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const latest = useRef<Settings | null>(null);
  const [mode, setMode] = useState<RemovalMode | null>(null);
  const modeTouched = useRef(false);

  const apply = (next: Settings) => {
    latest.current = next;
    setSettings(next);
  };

  useEffect(() => {
    loadSettings().then((s) => {
      if (!latest.current) apply(s);
    });
    loadMode().then((m) => {
      if (!modeTouched.current) setMode(m);
    });
    // 다른 팝업이 바꾼 값을 반영해, 아래의 즉시 저장이 낡은 값을 덮지 않게 한다.
    const onChanged = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area !== 'local') return;
      if (changes[STORAGE_KEY]) apply(normalize(changes[STORAGE_KEY].newValue));
      if (changes[MODE_KEY]) setMode(normalizeMode(changes[MODE_KEY].newValue));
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

  // 제거 모드는 별도 키(removalMode)에 즉시 기록한다. 토글·카테고리 저장값은 건드리지 않는다.
  const chooseMode = (next: RemovalMode) => {
    modeTouched.current = true;
    setMode(next);
    void saveMode(next);
  };

  return (
    <main className="popup">
      <header className="masthead">
        <h1>X-MAS <span>OFF</span></h1>
        <span className="resident" aria-hidden="true" />
      </header>
      {settings && (
        <>
          <div className="power-row"><strong>콘텐츠 차단</strong>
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
          </div>
          <p data-testid="status-text" className="status">
            {statusText(settings)}
          </p>

        </>
      )}
      {mode && (
        <>
          <h2 id="mode-title" className="category-title">
            제거 모드
          </h2>
          <div role="radiogroup" aria-labelledby="mode-title" className="modes">
            {MODES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                className="mode"
                onClick={() => chooseMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {settings && <section className="category-panel">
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
      </section>}
      <a className="notebook-link" href="https://landing-page-ten-steel-60.vercel.app/#notebook" target="_blank" rel="noreferrer">
            주민 수첩 · 랭킹 보기
          </a>
    </main>
  );
}

export default App;
