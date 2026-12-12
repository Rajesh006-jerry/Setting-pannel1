import type { Settings } from './types';

export function validate(s: Settings): string[] {
  const errors: string[] = [];
  if (!s.name.trim()) errors.push('Enter a task name.');
  if (!s.triggers.length) errors.push('Add at least one trigger.');
  s.triggers.forEach((t, i) => {
    const n = `Trigger ${i + 1}:`;
    if (t.type === 'event') {
      if (!t.event) errors.push(`${n} choose an event.`);
      return;
    }
    if (!Number.isInteger(t.every) || t.every < 1) errors.push(`${n} interval must be a whole number, 1 or more.`);
    if (!t.start) errors.push(`${n} choose a start date.`);
    if (t.end && t.end < t.start) errors.push(`${n} end date is before the start date.`);
  });
  if (s.scope === 'specific' && !s.firms.length) errors.push('Select at least one firm.');
  return errors;
}
