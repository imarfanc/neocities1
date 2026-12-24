// Keep the progress key stable across guide updates.
const options = {
  files: ['guide/backup.yaml', 'guide/setup.yaml'],  // Phases are numbered in this order.
  notes: ['runs/2026-12-24.yaml'],  // One file for each run, newest first. Shown in the Notes tab, only on this Mac.
  progressKey: 'arfanc-macos-reset1-v1',
  appearanceKey: 'arfanc-macos-reset1-appearance-v1',
  defaultDark: matchMedia('(prefers-color-scheme: dark)').matches,
  defaultCompact: false,
  defaultSidebar: false,
};
