const { getReleaseConfig } = require('./release.config.mjs');

const { base, indexable, released } = getReleaseConfig();
const origin = 'http://127.0.0.1:4322';
const baseUrl = new URL(base.replace(/\/$/, '') + '/', origin);
const paths = [
  '', 'projects/', 'projects/ai-web-development-toolkit/', 'projects/gcs-farmhouse/', 'experience/', 'contact/', 'resume/',
];

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npm run preview -- --host 127.0.0.1 --port 4322 --strictPort',
      startServerReadyPattern: '127[.]0[.]0[.]1:4322',
      url: paths.map((path) => new URL(path, baseUrl).href),
      numberOfRuns: 3,
    },
    assert: {
      assertions: {
        'categories:performance': [released ? 'error' : 'warn', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': [released ? 'error' : 'warn', { minScore: 0.95 }],
        ...(indexable ? { 'categories:seo': ['error', { minScore: 0.95 }] } : {}),
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
