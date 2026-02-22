module.exports = [
  {
    key: '8',
    label: 'Jadwal pegawai (hari ini/kemarin/tanggal)',
    aliases: ['!shift', '!jadwal'],
    defaultArgs: 'hari ini',
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(args || '');
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      const where = ctx.buildDateWhere('js.tanggal', parsed);
      const [rows] = await ctx.db.query(
        `SELECT js.tanggal, p.nama AS nama_pegawai, d.nama_divisi, s.kode_shift, s.nama_shift, s.jam_mulai, s.jam_selesai
         FROM abs_jadwal_shift js
         LEFT JOIN abs_pegawai p ON p.id = js.pegawai_id
         LEFT JOIN abs_shift s ON s.id = js.shift_id
         LEFT JOIN abs_divisi d ON d.id = s.divisi_id
         WHERE ${where.sql}
         ORDER BY d.nama_divisi ASC, s.jam_mulai ASC, p.nama ASC`,
        where.params
      );
      if (!rows.length) {
        return `Tidak ada jadwal pegawai untuk ${ctx.formatDateLabel(parsed)}.`;
      }
      const lines = [`Jadwal pegawai ${ctx.formatDateLabel(parsed)}:`];
      rows.forEach((row, idx) => {
        const shiftName = row.nama_shift || row.kode_shift || 'SHIFT';
        const jam = row.jam_mulai && row.jam_selesai ? `${row.jam_mulai.slice(0,5)}-${row.jam_selesai.slice(0,5)}` : '-';
        const divisi = row.nama_divisi ? row.nama_divisi : '-';
        const nama = row.nama_pegawai || '-';
        lines.push(`${idx + 1}. ${nama} | ${divisi} | ${shiftName} (${jam})`);
      });
      return lines.join('\n');
    }
  }
];
