export default {
  routes: [
    {
      method: 'POST',
      path: '/chat',
      handler: 'chat.proxy',
      config: {
        auth: false,
      },
    },
  ],
};
