const js = require('@eslint/js');
const globals = require('globals');
const sonarjs = require('eslint-plugin-sonarjs');
const security = require('eslint-plugin-security');
const reactHooks = require('eslint-plugin-react-hooks');
const prettier = require('eslint-config-prettier');

module.exports = [
  js.configs.recommended,
  sonarjs.configs.recommended,
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**'],
  },
  {
    files: ['**/*.{js,jsx}'],
    rules: {
      // Express error handlers require an unused 4th param (`_next`) to be recognised by
      // arity; `_`-prefixed args are intentionally unused elsewhere too.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Everything except client code is CommonJS/Node — explicitly excluding client here
    // (rather than only opting server in) so a client .js file never silently inherits
    // Node globals (e.g. `global`, `require`) merged alongside its browser globals below.
    files: ['**/*.js'],
    ignores: ['client/**'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
  {
    files: ['server/**/*.js'],
    ...security.configs.recommended,
    rules: {
      ...security.configs.recommended.rules,
      // Extremely high false-positive rate on ordinary numeric array indexing (loop
      // counters) and values already validated against a fixed enum before use — both
      // patterns are common throughout this codebase. Real object-injection risk (a
      // request-adjacent string key indexing a plain object) is mitigated at the source
      // instead: see server/shared/presets.js (Map-based storage) and the reviewed,
      // commented exception in server/shared/aiService.js.
      'security/detect-object-injection': 'off',
    },
  },
  {
    files: ['client/**/*.{js,jsx}'],
    languageOptions: {
      sourceType: 'module',
      ecmaVersion: 'latest',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    ...reactHooks.configs.flat['recommended-latest'],
  },
  prettier,
];
