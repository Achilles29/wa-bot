module.exports = [
  {
    key: null,
    label: 'Ping',
    aliases: ['!ping'],
    showInMenu: false,
    allowArgs: false,
    handler: async () => 'pong'
  },
  {
    key: null,
    label: 'Who am I',
    aliases: ['!whoami'],
    showInMenu: false,
    allowArgs: false,
    handler: async (ctx) => `ID pengirim: ${ctx.getSenderNumber(ctx.msg)}`
  }
];
