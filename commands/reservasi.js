function formatDate(dateStr) {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return String(dateStr);
}

module.exports = [
  {
    key: '11',
    label: 'Reservasi (hari ini/besok/tanggal)',
    aliases: ['!reservasi'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(String(args || ''));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "besok", "kemarin", atau YYYY-MM-DD.';
      }
      const where = ctx.buildDateWhere('r.tanggal', parsed);
      const [rows] = await ctx.db.query(
        `SELECT r.id, r.kode_reservasi, r.nama_customer, r.no_hp, r.tanggal, r.jam, r.jumlah_orang,
                r.dp_amount, r.total_bayar, r.status
         FROM pr_reservasi r
         WHERE ${where.sql}
         ORDER BY r.jam ASC, r.id ASC`,
        where.params
      );
      if (!rows.length) {
        return `Tidak ada reservasi untuk ${ctx.formatDateLabel(parsed)}.`;
      }
      const lines = [`Reservasi ${ctx.formatDateLabel(parsed)}:`];
      rows.forEach((row, idx) => {
        const kode = row.kode_reservasi || `RSV-${row.id}`;
        const nama = ctx.truncate(row.nama_customer || '-', 26);
        const jam = row.jam ? String(row.jam).slice(0,5) : '--:--';
        const tamu = row.jumlah_orang ?? '-';
        const dp = ctx.formatRupiah(row.dp_amount || 0);
        const total = ctx.formatRupiah(row.total_bayar || 0);
        const status = row.status ? String(row.status).toUpperCase() : '-';
        lines.push(`${idx + 1}. ${kode} | ${nama} | ${formatDate(row.tanggal)} ${jam} | Tamu ${tamu} | DP ${dp} | Total ${total} | ${status}`);
      });
      return lines.join('\n');
    }
  },
  {
    key: '12',
    label: 'Detail reservasi (kode/ID)',
    aliases: ['!reservasi_detail'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const keyword = String(args || '').trim();
      if (!keyword) {
        return 'Format: !reservasi_detail [kode_reservasi atau id]';
      }
      const id = Number(keyword);
      const [rows] = await ctx.db.query(
        `SELECT r.id, r.kode_reservasi, r.nama_customer, r.no_hp, r.tanggal, r.jam, r.jumlah_orang,
                r.dp_amount, r.total_bayar, r.status, r.catatan
         FROM pr_reservasi r
         WHERE r.id = ? OR r.kode_reservasi = ?
         LIMIT 1`,
        [Number.isNaN(id) ? 0 : id, keyword]
      );
      const reservasi = rows[0];
      if (!reservasi) {
        return 'Reservasi tidak ditemukan.';
      }

      const [detailRows] = await ctx.db.query(
        `SELECT rd.id, rd.qty, rd.harga, rd.catatan, rd.is_paket, rd.pr_produk_paket_id,
                p.nama_produk, pp.nama_paket
         FROM pr_reservasi_detail rd
         LEFT JOIN pr_produk p ON p.id = rd.produk_id
         LEFT JOIN pr_produk_paket pp ON pp.id = rd.pr_produk_paket_id
         WHERE rd.reservasi_id = ?
         ORDER BY rd.id ASC`,
        [reservasi.id]
      );

      const detailIds = detailRows.map(r => r.id);
      let extraMap = new Map();
      if (detailIds.length) {
        const [extraRows] = await ctx.db.query(
          `SELECT re.reservasi_detail_id, re.jumlah, re.harga, re.subtotal, e.nama_extra
           FROM pr_reservasi_detail_extra re
           LEFT JOIN pr_produk_extra e ON e.id = re.pr_produk_extra_id
           WHERE re.reservasi_detail_id IN (${detailIds.map(() => '?').join(',')})
           ORDER BY re.reservasi_detail_id ASC, re.id ASC`,
          detailIds
        );
        extraRows.forEach(row => {
          const list = extraMap.get(row.reservasi_detail_id) || [];
          list.push(row);
          extraMap.set(row.reservasi_detail_id, list);
        });
      }

      const [itemRows] = await ctx.db.query(
        `SELECT nama_menu, qty, harga, catatan, subtotal
         FROM pr_reservasi_item
         WHERE reservasi_id = ?
         ORDER BY id ASC`,
        [reservasi.id]
      );

      const kode = reservasi.kode_reservasi || `RSV-${reservasi.id}`;
      const header = [
        `Detail Reservasi: ${kode}`,
        `Nama: ${reservasi.nama_customer || '-'} | Telp: ${reservasi.no_hp || '-'}`,
        `Tanggal: ${formatDate(reservasi.tanggal)} ${reservasi.jam ? String(reservasi.jam).slice(0,5) : '--:--'} | Tamu: ${reservasi.jumlah_orang ?? '-'}`,
        `DP: ${ctx.formatRupiah(reservasi.dp_amount || 0)} | Total: ${ctx.formatRupiah(reservasi.total_bayar || 0)} | ${String(reservasi.status || '-').toUpperCase()}`
      ];
      if (reservasi.catatan) header.push(`Catatan: ${reservasi.catatan}`);

      const lines = [...header, 'Item:'];
      if (!detailRows.length && !itemRows.length) {
        lines.push('- (tidak ada item)');
        return lines.join('\n');
      }

      detailRows.forEach((row, idx) => {
        const isPaket = Number(row.is_paket) === 1;
        const nama = isPaket ? (row.nama_paket || 'Paket') : (row.nama_produk || 'Produk');
        const qty = row.qty ?? '-';
        const harga = ctx.formatRupiah(row.harga || 0);
        const line = `${idx + 1}. ${ctx.truncate(nama, 32)} | Qty ${qty} | ${harga}`;
        lines.push(line);
        if (row.catatan) {
          lines.push(`   Catatan: ${row.catatan}`);
        }
        const extras = extraMap.get(row.id) || [];
        extras.forEach(extra => {
          const ename = extra.nama_extra || 'Extra';
          const eqty = extra.jumlah ?? '-';
          const etotal = ctx.formatRupiah(extra.subtotal || (extra.harga || 0) * (extra.jumlah || 1));
          lines.push(`   + ${ctx.truncate(ename, 28)} | Qty ${eqty} | ${etotal}`);
        });
      });

      if (itemRows.length) {
        lines.push('Item manual:');
        itemRows.forEach((row, idx) => {
          const nama = row.nama_menu || 'Item';
          const qty = row.qty ?? '-';
          const total = ctx.formatRupiah(row.subtotal || (row.harga || 0) * (row.qty || 1));
          lines.push(`${idx + 1}. ${ctx.truncate(nama, 32)} | Qty ${qty} | ${total}`);
          if (row.catatan) lines.push(`   Catatan: ${row.catatan}`);
        });
      }

      return lines.join('\n');
    }
  }
];
