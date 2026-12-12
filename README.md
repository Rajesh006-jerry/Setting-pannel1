# Settings panel (FE-032)
## Run
Needs Node 18+. `npm install`, then `npm run dev`, `npm test`, `npm run build`.

## Approach
`SettingsPanel` is standalone and gets all data through typed props (`src/SettingsPanel/types.ts`).
It keeps a `saved` copy and a `draft` copy; any difference shows the unsaved-changes bar.
- Discard returns to the last save. Reset to defaults restores the preferences passed in `defaults`.
- Save draft allows incomplete input; Save template validates first and stays available after a draft save.
- Starting from the empty state counts as unsaved until you save.
- The order in which firms are ticked does not count as a change.
- Closing the tab with unsaved changes triggers the browser warning.
- Loading, empty, load-error and save-error states are selectable in the demo sidebar.
- Two datasets show reuse. Native controls give keyboard support.

## Tests
`npm test` covers change tracking, discard, reset, both save actions, save failure, loading, empty and load-error states, the second dataset and validation.

## Tools
React 18, TypeScript, Vite, plain CSS, Vitest, Testing Library.

## Integration
```tsx
<SettingsPanel load={load} save={save} defaults={defaults} events={events} firms={firms} />
```
Keep `load` stable (`useCallback`/`useMemo`).

## Limits
- Mock data only; saves live in memory and vanish on page reload.
- Changing the demo dataset or state reloads the panel and drops unsaved edits.
- Accessibility has not been checked with a screen reader.
# Setting-pannel1
