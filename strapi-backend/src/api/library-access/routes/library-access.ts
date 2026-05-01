export default {
  routes: [
    {
      method: 'POST',
      path: '/library/access-request',
      handler: 'library-access.request',
      config: {
        auth: false,
      },
    },
    {
      method: 'GET',
      path: '/library/access-download/:token',
      handler: 'library-access.download',
      config: {
        auth: false,
      },
    },
  ],
};
