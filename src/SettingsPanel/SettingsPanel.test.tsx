import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { datasets } from '../mock';
import { SettingsPanel } from './SettingsPanel';
import type { Settings, SettingsPanelProps } from './types';
import { validate } from './validate';

afterEach(cleanup);
const d = datasets.Compliance;

// Renders the panel with working mocks; pass only what a test needs to change.
function setup(props: Partial<SettingsPanelProps> = {}) {
  const save = vi.fn<SettingsPanelProps['save']>(async () => {});
  render(<SettingsPanel {...d} load={async () => d.defaults} save={save} {...props} />);
  return { save };
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const toggle = () => screen.getByRole('switch') as HTMLInputElement;
const unsaved = () => screen.queryByText(/unsaved changes/);
const ready = () => screen.findByRole('switch');

describe('unsaved changes', () => {
  test('appear after an edit and go away on discard', async () => {
    setup();
    await ready();
    expect(unsaved()).toBeNull();
    fireEvent.click(toggle());
    expect(unsaved()).toBeTruthy();
    click('Discard');
    expect(unsaved()).toBeNull();
    expect(toggle().checked).toBe(true);
  });

  test('ignore the order in which firms were ticked', async () => {
    const value: Settings = { ...d.defaults, scope: 'specific', firms: [...d.firms] };
    setup({ load: async () => value });
    await ready();
    const first = screen.getByRole('checkbox', { name: d.firms[0] });
    fireEvent.click(first);
    fireEvent.click(first);
    expect(unsaved()).toBeNull();
  });

  test('warn before the tab closes', async () => {
    setup();
    await ready();
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);
    fireEvent.click(toggle());
    expect(leave()).toBe(true);
  });
});

test('reset to defaults restores the defaults, not the last save', async () => {
  setup({ load: async () => ({ ...d.defaults, active: false }) });
  await ready();
  click('Reset to defaults');
  expect(toggle().checked).toBe(true);
  expect(unsaved()).toBeTruthy();
});

describe('saving', () => {
  test('save draft accepts incomplete input, then offers save template', async () => {
    const { save } = setup();
    await ready();
    click('Task details');
    fireEvent.change(screen.getByLabelText('Task name'), { target: { value: '' } });
    click('Save draft');
    await screen.findByText(/Draft saved/, { selector: 'span' });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ name: '' }), 'draft');
    click('Save template');
    expect(screen.getByText('Enter a task name.')).toBeTruthy();
    expect(save).toHaveBeenCalledTimes(1);
  });

  test('save template sends valid settings', async () => {
    const { save } = setup();
    await ready();
    fireEvent.click(toggle());
    click('Save template');
    await screen.findByText(/Template saved/, { selector: 'span' });
    expect(save).toHaveBeenCalledWith({ ...d.defaults, active: false }, 'template');
    expect(unsaved()).toBeNull();
  });

  test('a failed save shows an error and keeps the changes', async () => {
    setup({ save: async () => { throw new Error('offline'); } });
    await ready();
    fireEvent.click(toggle());
    click('Save draft');
    expect(await screen.findByText(/Could not save/)).toBeTruthy();
    expect(toggle().checked).toBe(false);
    expect(unsaved()).toBeTruthy();
  });
});

describe('loading states', () => {
  test('shows loading while waiting', () => {
    setup({ load: () => new Promise(() => {}) });
    expect(screen.getByText(/Loading settings/)).toBeTruthy();
  });

  test('empty state starts from defaults as unsaved work', async () => {
    setup({ load: async () => null });
    await screen.findByText('No settings yet.');
    click('Start with defaults');
    expect(unsaved()).toBeTruthy();
    click('Discard');
    expect(screen.getByText('No settings yet.')).toBeTruthy();
  });

  test('load error can be retried', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(d.defaults);
    setup({ load });
    await screen.findByText('Settings could not be loaded.');
    click('Retry');
    expect(await ready()).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  });
});

test('works with the second dataset', async () => {
  const clinic = datasets.Clinic;
  setup({ ...clinic, load: async () => clinic.defaults });
  await ready();
  expect(toggle().checked).toBe(false);
  expect(screen.getByRole('option', { name: 'Patient registered' })).toBeTruthy();
  click('On schedule');
  expect(screen.getByLabelText('Interval')).toBeTruthy();
});

describe('validation', () => {
  test('requires a name and a trigger', () => {
    expect(validate({ ...d.defaults, name: ' ', triggers: [] })).toHaveLength(2);
  });

  test('checks interval, dates and selected firms', () => {
    const errors = validate({
      ...d.defaults,
      scope: 'specific',
      triggers: [{ id: 'x', type: 'schedule', every: 1.5, unit: 'Days', start: '2026-09-05', end: '2026-09-01' }],
    });
    expect(errors).toHaveLength(3);
  });
});
