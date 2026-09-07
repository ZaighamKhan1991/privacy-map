const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
module.exports = defineConfig([
  {
    ignores: [
      'dist/**',
      '.cache/**',
      '.expo/**',
      'node_modules/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  expo,
]);
