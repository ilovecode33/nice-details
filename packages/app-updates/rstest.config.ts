import { defineConfig } from '@rstest/core';

/** DOM-facing helpers and the update hook run in a simulated browser. */
export default defineConfig({
  testEnvironment: 'happy-dom',
  setupFiles: ['./rstest.setup.ts'],
});
