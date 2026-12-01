const { getReleaseConfig } = require('./release.config.mjs');

const { base, indexable, released, localInquiry } = getReleaseConfig();
const origin = 'http://127.0.0.1:4322';
const baseUrl = new URL(base.replace(/\/$/, '') + '/', origin);
const paths = [
  '', 'projects/', 'projects/ai-web-development-toolkit/', 'projects/casa-elena/', 'projects/gcs-farmhouse/', 'experience/', 'contact/', 'resume/', 'privacy/',
  ...(localInquiry ? ['project-inquiry/'] : []),
];
const scoreThreshold = { minScore: 0.95, aggregationMethod: 'median' };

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
        'categories:performance': [released ? 'error' : 'warn', scoreThreshold],
        'categories:accessibility': ['error', scoreThreshold],
        'categories:best-practices': [released ? 'error' : 'warn', scoreThreshold],
        ...(indexable ? { 'categories:seo': ['error', scoreThreshold] } : {}),
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
