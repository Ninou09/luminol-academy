const origin = new URL(
  process.env.WEB_URL || 'https://luminol-academy-web.vercel.app',
).origin;

module.exports = {
  ci: {
    collect: {
      numberOfRuns: 1,
      url: [`${origin}/en`, `${origin}/fr/programmes`, `${origin}/ar/contact`],
      settings: {
        onlyCategories: ['performance', 'accessibility'],
        chromeFlags: '--no-sandbox',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.75 }],
        'categories:accessibility': ['warn', { minScore: 0.9 }],
      },
    },
  },
};
