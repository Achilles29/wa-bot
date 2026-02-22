module.exports = [
  {
    key: '1',
    label: 'Omzet (hari ini/kemarin/tanggal) — contoh: 1 kemarin / 1 2026-02-16',
    aliases: ['!omzet'],
    defaultArgs: 'hari ini',
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(args || '');
      if (parsed.type === 'invalid') {
        return `Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.`;
      }
      const where = ctx.buildDateWhere('tanggal', parsed);
      const [rows] = await ctx.db.query(
        `SELECT COALESCE(SUM(total_penjualan), 0) AS omzet, COUNT(*) AS transaksi
         FROM pr_transaksi
         WHERE ${where.sql}
           AND (status_pembayaran IS NULL OR status_pembayaran NOT IN ('BATAL','REFUND'))`,
        where.params
      );
      const data = rows[0] || { omzet: 0, transaksi: 0 };
      const label = ctx.formatDateLabel(parsed);
      return `Omzet ${label}: ${ctx.formatRupiah(data.omzet)}\nTransaksi: ${data.transaksi}`;
    }
  }
];
