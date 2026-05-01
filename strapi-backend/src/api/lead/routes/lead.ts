export default {
  routes: [
    {
      method: 'POST',
      path: '/lead',
      handler: 'lead.submit',
      config: {
        auth: false,
      },
    },
  ],
};
