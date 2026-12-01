import { defineConfig } from '@rstest/core';

/** Rendering tests run in a simulated DOM because marked emits HTML strings. */
export default defineConfig({
  testEnvironment: 'happy-dom',
});
