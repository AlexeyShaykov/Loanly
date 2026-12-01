import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'

export default tseslint.config(
  {
    ignores: [
      '**/node_modules',
      '**/dist',
      '**/.nuxt',
      '**/.nuxt-e2e',
      '**/.output',
      '**/coverage',
      '**/test-results',
      '**/playwright-report',
    ],
  },
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      'no-console': 'error',
    },
  },
  {
    files: [
      'apps/web/app/pages/**/*.vue',
      'apps/web/app/layouts/**/*.vue',
      'apps/web/app/app.vue',
      'apps/web/app/error.vue',
    ],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
  prettier,
)
