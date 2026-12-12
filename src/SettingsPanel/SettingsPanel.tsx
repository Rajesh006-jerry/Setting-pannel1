import { useCallback, useEffect, useId, useState } from 'react';
import type { Settings, SettingsPanelProps, Trigger } from './types';
import { validate } from './validate';
import './styles.css';

const TABS = ['Task details', 'Automation', 'AI'] as const;
const newId = () => Math.random().toString(36).slice(2);
// Firm order depends on click order, so ignore it when comparing.
const snapshotOf = (s: Settings) => JSON.stringify({ ...s, firms: [...s.firms].sort() });

export function SettingsPanel({ load, save, defaults, events, firms }: SettingsPanelProps) {
  const [status, setStatus] = useState<'loading' | 'error' | 'empty' | 'ready'>('loading');
  const [saved, setSaved] = useState<Settings | null>(defaults); // null: never saved
  const [draft, setDraft] = useState<Settings>(defaults);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Automation');
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useId(); // keeps radio groups separate when two panels share a page
  const dirty = status === 'ready' && (!saved || snapshotOf(saved) !== snapshotOf(draft));

  const fetchData = useCallback(() => {
    let alive = true;
    setStatus('loading');
    load().then(
      (v) => {
        if (!alive) return;
        if (v) { setSaved(v); setDraft(v); }
        setStatus(v ? 'ready' : 'empty');
      },
      () => alive && setStatus('error'),
    );
    return () => { alive = false; };
  }, [load]);
  useEffect(fetchData, [fetchData]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (patch: Partial<Settings>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setErrors([]);
    setMessage('');
  };
  const discard = () => {
    if (saved) return change(saved);
    change(defaults);
    setStatus('empty');
  };
  const setTrigger = (next: Trigger) => change({ triggers: draft.triggers.map((t) => (t.id === next.id ? next : t)) });
  const schedule = (id: string): Trigger => ({ id, type: 'schedule', every: 1, unit: 'Days', start: '', end: '' });

  async function submit(mode: 'draft' | 'template') {
    const found = mode === 'template' ? validate(draft) : [];
    setErrors(found);
    if (found.length) return;
    const snapshot = draft;
    setBusy(true);
    try {
      await save(snapshot, mode);
      setSaved(snapshot);
      setMessage(mode === 'draft' ? 'Draft saved' : 'Template saved');
    } catch {
      setErrors(['Could not save. Your changes are still here, so try again.']);
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading') return <p className="state" role="status">Loading settings…</p>;
  if (status === 'error')
    return <div className="state" role="alert"><p>Settings could not be loaded.</p><button onClick={fetchData}>Retry</button></div>;
  if (status === 'empty')
    return <div className="state"><p>No settings yet.</p><button onClick={() => { setSaved(null); setDraft(defaults); setStatus('ready'); }}>Start with defaults</button></div>;

  const radio = (name: string, label: string, checked: boolean, onChange: () => void) => (
    <label className={checked ? 'choice on' : 'choice'}>
      <span>{label}</span><input type="radio" name={name} checked={checked} onChange={onChange} />
    </label>
  );

  return (
    <section className="panel" aria-label="Task settings">
      <header>
        <nav aria-label="Sections">
          {TABS.map((t) => <button key={t} className="tab" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
        </nav>
        <label className="switch">Active <input type="checkbox" role="switch" disabled={busy} checked={draft.active} onChange={(e) => change({ active: e.target.checked })} /></label>
      </header>

      <fieldset className="body" disabled={busy}>
        {tab === 'Task details' && (
          <label className="field">Task name<input value={draft.name} onChange={(e) => change({ name: e.target.value })} /></label>
        )}
        {tab === 'AI' && (
          <label className="field">Suggest tasks with AI (simulated)<input type="checkbox" checked={draft.ai} onChange={(e) => change({ ai: e.target.checked })} /></label>
        )}
        {tab === 'Automation' && <>
          <div className="banner"><strong>Automated task creation</strong><p>Create tasks automatically from events or schedules.</p></div>

          <div className="row">
            <div><h3>Create tasks for</h3><p>Target individuals or entire firms.</p></div>
            <div role="radiogroup" aria-label="Create tasks for">
              {radio(`${id}target`, 'Firms', draft.target === 'firms', () => change({ target: 'firms' }))}
              {radio(`${id}target`, 'Individuals', draft.target === 'individuals', () => change({ target: 'individuals' }))}
            </div>
          </div>

          <div className="row">
            <div><h3>Triggers</h3><p>Choose when tasks are created.</p></div>
            <div>
              {!draft.triggers.length && <p>No triggers yet. Add one to automate this task.</p>}
              {draft.triggers.map((t, i) => (
                <fieldset className="card" key={t.id}>
                  <legend className="sr">Trigger {i + 1}</legend>
                  <div className="cardhead">
                    <button className="tab" aria-pressed={t.type === 'event'} onClick={() => t.type !== 'event' && setTrigger({ id: t.id, type: 'event', event: events[0] ?? '' })}>On event</button>
                    <button className="tab" aria-pressed={t.type === 'schedule'} onClick={() => t.type !== 'schedule' && setTrigger(schedule(t.id))}>On schedule</button>
                    <button className="remove" aria-label={`Remove trigger ${i + 1}`} onClick={() => change({ triggers: draft.triggers.filter((x) => x.id !== t.id) })}>Remove</button>
                  </div>
                  {t.type === 'event' ? (
                    <label className="field">Create task on
                      <select value={t.event} onChange={(e) => setTrigger({ ...t, event: e.target.value })}>
                        {!events.length && <option value="">No events available</option>}
                        {events.map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </label>
                  ) : <>
                    <div className="field">Create tasks every
                      <span className="pair">
                        <input aria-label="Interval" type="number" min={1} value={t.every || ''} onChange={(e) => setTrigger({ ...t, every: Number(e.target.value) })} />
                        <select aria-label="Unit" value={t.unit} onChange={(e) => setTrigger({ ...t, unit: e.target.value as typeof t.unit })}>
                          <option>Days</option><option>Weeks</option><option>Months</option>
                        </select>
                      </span>
                    </div>
                    <label className="field">Starts on<input type="date" value={t.start} onChange={(e) => setTrigger({ ...t, start: e.target.value })} /></label>
                    <label className="field">Ends on (blank = never)<input type="date" value={t.end} onChange={(e) => setTrigger({ ...t, end: e.target.value })} /></label>
                  </>}
                </fieldset>
              ))}
              <button onClick={() => change({ triggers: [...draft.triggers, schedule(newId())] })}>Add trigger</button>
            </div>
          </div>

          <div className="row">
            <div><h3>Which firms?</h3><p>Choose which firms get these tasks.</p></div>
            <div>
              <div role="radiogroup" aria-label="Which firms">
                {radio(`${id}scope`, 'All firms', draft.scope === 'all', () => change({ scope: 'all' }))}
                {radio(`${id}scope`, 'Only specific firms', draft.scope === 'specific', () => change({ scope: 'specific' }))}
              </div>
              {draft.scope === 'specific' && (firms.length ? firms.map((f) => (
                <label className="check" key={f}>
                  <input type="checkbox" checked={draft.firms.includes(f)} onChange={(e) => change({ firms: e.target.checked ? [...draft.firms, f] : draft.firms.filter((x) => x !== f) })} /> {f}
                </label>
              )) : <p>No firms available.</p>)}
            </div>
          </div>
        </>}
        <button className="link" onClick={() => change(defaults)}>Reset to defaults</button>
      </fieldset>

      {errors.length > 0 && <ul className="errors" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <p className="sr" role="status">{message}</p>
      {dirty ? (
        <div className="bar">
          <span>⚠️ Page has unsaved changes</span>
          <button disabled={busy} onClick={discard}>Discard</button>
          <button disabled={busy} onClick={() => submit('draft')}>Save draft</button>
          <button disabled={busy} className="primary" onClick={() => submit('template')}>{busy ? 'Saving…' : 'Save template'}</button>
        </div>
      ) : message && (
        <div className="bar">
          <span>✓ {message}</span>
          {message === 'Draft saved' && <button disabled={busy} className="primary" onClick={() => submit('template')}>Save template</button>}
        </div>
      )}
    </section>
  );
}
