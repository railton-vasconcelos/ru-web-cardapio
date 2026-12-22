export default {
  worker: {
    name: 'facilita-ru',
    compatibilityDate: '2026-12-21',
    assets: {
      basePath: '/ru',
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: 'single-page-application',
    },
    triggers: [
      { type: 'fetch', pattern: 'facilita.dev/ru*', zone: 'facilita.dev' },
      { type: 'fetch', pattern: 'www.facilita.dev/ru*', zone: 'facilita.dev' },
    ],
  },
};
