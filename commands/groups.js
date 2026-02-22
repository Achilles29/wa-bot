module.exports = [
  {
    key: '10',
    label: 'List grup + ID',
    aliases: ['!listgroup'],
    allowArgs: false,
    handler: async (ctx) => {
      const groups = await ctx.sock.groupFetchAllParticipating();
      const entries = Object.values(groups || {});
      if (!entries.length) {
        return 'Tidak ada grup ditemukan.';
      }
      const lines = entries
        .sort((a, b) => String(a.subject).localeCompare(String(b.subject)))
        .map(g => `${g.subject} => ${g.id}`);
      return lines.join('\n');
    }
  }
];
