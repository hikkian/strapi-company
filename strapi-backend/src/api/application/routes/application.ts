export default {
  routes: [
    {
      method: 'POST',
      path: '/application/submit',
      handler: 'application.submit',
      config: {
        auth: false,
      },
    },
  ],
};
