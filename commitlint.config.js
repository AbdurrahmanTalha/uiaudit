export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'repo',
        'deps',
        'core',
        'capture',
        'formatters',
        'testing',
        'cli',
        'mcp',
        'playwright',
        'action',
        'plugin-visual',
        'plugin-interaction',
        'plugin-a11y',
        'plugin-content',
        'examples',
        'bench',
        'docs',
        'readme',
      ],
    ],
  },
};
