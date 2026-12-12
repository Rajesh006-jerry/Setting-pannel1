import type { Settings } from './SettingsPanel/types';

export const datasets: Record<string, { defaults: Settings; events: string[]; firms: string[] }> = {
  Compliance: {
    events: ['Financial Year End', 'Onboarding started', 'Firm authorized'],
    firms: ['Northwind Capital', 'Blue Harbor LLP'],
    defaults: { name: 'Annual Return', active: true, ai: false, target: 'firms', scope: 'all', firms: [],
      triggers: [{ id: 'a', type: 'schedule', every: 1, unit: 'Days', start: '2026-09-05', end: '' }] },
  },
  Clinic: {
    events: ['Patient registered', 'Visit completed'],
    firms: ['City Clinic', 'Lakeside Health'],
    defaults: { name: 'Follow-up call', active: false, ai: true, target: 'individuals', scope: 'all', firms: [],
      triggers: [{ id: 'b', type: 'event', event: 'Visit completed' }] },
  },
};
