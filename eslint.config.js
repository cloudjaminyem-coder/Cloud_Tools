import js from '@eslint/js';
import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import a11y from 'eslint-plugin-jsx-a11y';

export default ts.config(
  { ignores: ['dist', 'docs', 'captures', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...ts.configs.strict,
  hooks.configs.flat.recommended,
  a11y.flatConfigs.recommended,
  { files: ['scripts/**'], languageOptions: { globals: { console: 'readonly', fetch: 'readonly', process: 'readonly', URLSearchParams: 'readonly', setTimeout: 'readonly' } } },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // Cahier des charges A4 : les textes saisis ou importés ne deviennent jamais du HTML.
      'no-restricted-properties': ['error', { property: 'innerHTML', message: 'Afficher du texte, jamais du HTML.' }],
      'no-restricted-syntax': ['error', { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Afficher du texte, jamais du HTML.' }],
    },
  },
  {
    // Les calculs restent purs, et seul src/donnees connaît la base du navigateur.
    files: ['src/calculs/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['react', 'react-dom', 'idb', '*/interface/*', '*/etat/*'] }], 'no-restricted-globals': ['error', 'window', 'document', 'indexedDB', 'localStorage'] },
  },
  {
    files: ['src/interface/**', 'src/etat/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['idb', '*/donnees/depotIndexedDB'] }], 'no-restricted-globals': ['error', 'indexedDB', 'localStorage'] },
  },
);
