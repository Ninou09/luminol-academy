module.exports = {
  ci: {
    collect: {
      numberOfRuns: 1,
      url: [
        'https://luminol-academy-web.vercel.app/en',
        'https://luminol-academy-web.vercel.app/fr/programmes',
        'https://luminol-academy-web.vercel.app/ar/contact',
      ],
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
