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
  {
    files: ['app/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Buffer', message: 'Use browser APIs in app code; Node globals are for tooling.' },
        { name: 'require', message: 'Use module imports in app code.' },
        { name: 'process', message: 'Browser code must not depend on the Node process global.' },
        '__dirname',
        '__filename',
      ],
    },
  },
]);
