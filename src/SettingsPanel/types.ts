export type Trigger =
  | { id: string; type: 'schedule'; every: number; unit: 'Days' | 'Weeks' | 'Months'; start: string; end: string }
  | { id: string; type: 'event'; event: string };

export interface Settings {
  name: string;
  active: boolean;
  ai: boolean;
  target: 'firms' | 'individuals';
  triggers: Trigger[];
  scope: 'all' | 'specific';
  firms: string[];
}

export interface SettingsPanelProps {
  /** Resolve null when nothing exists yet. Keep the reference stable. */
  load: () => Promise<Settings | null>;
  save: (value: Settings, mode: 'draft' | 'template') => Promise<void>;
  /** Used by "Reset to defaults" and the empty state. */
  defaults: Settings;
  events: string[];
  firms: string[];
}
