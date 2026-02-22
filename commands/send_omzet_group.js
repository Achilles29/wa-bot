module.exports = [
  {
    key: '9',
    label: 'Kirim omzet hari ini ke grup CAFE PUSAT',
    aliases: ['!kirim omzet cafe pusat', '!kirim omzet'],
    allowArgs: false,
    handler: async (ctx) => {
      const groupName = ctx.config.groups.omzet_harian;
      const groupId = ctx.config.groups.omzet_harian_id;
      if (!groupName && !groupId) {
        return 'Nama/ID grup belum diset.';
      }
      const groupJid = await ctx.resolveGroupJid(ctx.sock, groupName, groupId);
      if (!groupJid) {
        return `Grup "${groupName}" tidak ditemukan. Gunakan !listgroup untuk lihat ID.`;
      }
      const data = await ctx.getOmzetByDate(ctx.parseDateArg('hari ini'));
      const text = `Omzet hari ini: ${ctx.formatRupiah(data.omzet)}\nTransaksi: ${data.transaksi}`;
      await ctx.sock.sendMessage(groupJid, { text });
      return `Terkirim ke grup "${groupName}".`;
    }
  }
];
