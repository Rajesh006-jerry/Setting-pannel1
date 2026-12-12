import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsPanel } from './SettingsPanel/SettingsPanel';
import type { Settings } from './SettingsPanel/types';
import { datasets } from './mock';

const store: Record<string, Settings> = {};
const wait = () => new Promise((r) => setTimeout(r, 600));

function App() {
  const [set, setSet] = useState('Compliance');
  const [mode, setMode] = useState('Normal');
  const data = datasets[set];
  const api = useMemo(() => ({
    load: async () => {
      await wait();
      if (mode === 'Load error') throw new Error('load');
      return mode === 'Empty' ? null : store[set] ?? data.defaults;
    },
    save: async (value: Settings) => {
      await wait();
      if (mode === 'Save error') throw new Error('save');
      store[set] = value;
    },
  }), [set, mode, data]);

  return (
    <div className="app">
      <aside>
        <h2>Settings</h2>
        <select aria-label="Dataset" value={set} onChange={(e) => setSet(e.target.value)}>
          {Object.keys(datasets).map((k) => <option key={k}>{k}</option>)}
        </select>
        <select aria-label="Demo state" value={mode} onChange={(e) => setMode(e.target.value)}>
          {['Normal', 'Empty', 'Load error', 'Save error'].map((k) => <option key={k}>{k}</option>)}
        </select>
        <ul>{['Tasks', 'Reports', 'Contracts', 'Training', 'Users', 'Integrations', 'Branding'].map((i) => <li key={i}>{i}</li>)}</ul>
      </aside>
      <main>
        <p className="crumbs">Dashboard / Settings / Tasks / {data.defaults.name}</p>
        <SettingsPanel key={set + mode} {...api} defaults={data.defaults} events={data.events} firms={data.firms} />
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
