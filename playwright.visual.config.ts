import { defineConfig, devices } from '@playwright/test';

/**
 * Step-by-step screenshot comparison of chosen lessons (scripts/visual-diff.sh drives it):
 * record the stage at every step on a base build, then compare the current build against it.
 * Not part of `npm run test:e2e`; snapshots live in .visual/ (git-ignored).
 */
export default defineConfig({
  testDir: './e2e-visual',
  reporter: 'list',
  snapshotPathTemplate: '.visual/{arg}{ext}',
  expect: {
    // threshold 0: the default 0.2 colour tolerance hides recolours of thin text (grey → blue labels)
    toHaveScreenshot: { maxDiffPixels: 0, threshold: 0, animations: 'disabled', caret: 'hide' },
  },
  use: {
    baseURL: process.env.VISUAL_URL ?? 'http://localhost:4173',
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }],
});
