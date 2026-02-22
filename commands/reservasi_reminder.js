function formatDate(dateStr) {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return String(dateStr);
}

async function fetchReservasi(ctx, parsed) {
  const where = ctx.buildDateWhere('r.tanggal', parsed);
  const [rows] = await ctx.db.query(
    `SELECT r.id, r.kode_reservasi, r.nama_customer, r.no_hp, r.tanggal, r.jam, r.jumlah_orang,
            r.dp_amount, r.total_bayar, r.status
     FROM pr_reservasi r
     WHERE ${where.sql}
     ORDER BY r.jam ASC, r.id ASC`,
    where.params
  );
  return rows;
}

async function fetchReservasiDetail(ctx, reservasiId) {
  const [detailRows] = await ctx.db.query(
    `SELECT rd.id, rd.qty, rd.harga, rd.catatan, rd.is_paket, rd.pr_produk_paket_id,
            p.nama_produk, pp.nama_paket
     FROM pr_reservasi_detail rd
     LEFT JOIN pr_produk p ON p.id = rd.produk_id
     LEFT JOIN pr_produk_paket pp ON pp.id = rd.pr_produk_paket_id
     WHERE rd.reservasi_id = ?
     ORDER BY rd.id ASC`,
    [reservasiId]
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

  return { detailRows, extraMap };
}

function buildReservasiSection(ctx, label, list, detailMap) {
  const lines = [`${label}:`];
  if (!list.length) {
    lines.push('- Tidak ada reservasi.');
    return lines;
  }
  list.forEach((row, idx) => {
    const kode = row.kode_reservasi || `RSV-${row.id}`;
    const nama = ctx.truncate(row.nama_customer || '-', 24);
    const jam = row.jam ? String(row.jam).slice(0, 5) : '--:--';
    const tamu = row.jumlah_orang ?? '-';
    const dp = ctx.formatRupiah(row.dp_amount || 0);
    const total = ctx.formatRupiah(row.total_bayar || 0);
    const status = row.status ? String(row.status).toUpperCase() : '-';
    lines.push(`${idx + 1}. ${kode} | ${nama} | ${formatDate(row.tanggal)} ${jam} | Tamu ${tamu} | DP ${dp} | Total ${total} | ${status}`);
    const detail = detailMap.get(row.id) || [];
    detail.forEach((d, j) => {
      const isPaket = Number(d.is_paket) === 1;
      const namaItem = isPaket ? (d.nama_paket || 'Paket') : (d.nama_produk || 'Produk');
      const qty = d.qty ?? '-';
      const harga = ctx.formatRupiah(d.harga || 0);
      lines.push(`   - ${j + 1}. ${ctx.truncate(namaItem, 28)} | Qty ${qty} | ${harga}`);
      if (d.catatan) lines.push(`     Catatan: ${d.catatan}`);
      const extras = (detailMap.extraMap && detailMap.extraMap.get(d.id)) || [];
      extras.forEach(ex => {
        const ename = ex.nama_extra || 'Extra';
        const eqty = ex.jumlah ?? '-';
        const etotal = ctx.formatRupiah(ex.subtotal || (ex.harga || 0) * (ex.jumlah || 1));
        lines.push(`     + ${ctx.truncate(ename, 24)} | Qty ${eqty} | ${etotal}`);
      });
    });
  });
  return lines;
}

module.exports = [
  {
    key: '13',
    label: 'Tes kirim reminder reservasi (hari ini & besok) ke SUPERTEAM NAMUA',
    aliases: ['!reservasi_reminder'],
    allowArgs: false,
    handler: async (ctx) => {
      const groupId = ctx.config.groups.superteam_namua_id || '120363221130631505@g.us';
      if (!groupId) return 'Group ID belum diset.';

      const today = ctx.parseDateArg('hari ini');
      const tomorrow = ctx.parseDateArg('besok');

      const todayList = await fetchReservasi(ctx, today);
      const tomorrowList = await fetchReservasi(ctx, tomorrow);

      const todayDetailMap = new Map();
      const tomorrowDetailMap = new Map();

      for (const row of todayList) {
        const detail = await fetchReservasiDetail(ctx, row.id);
        todayDetailMap.set(row.id, detail.detailRows);
        todayDetailMap.extraMap = detail.extraMap;
      }

      for (const row of tomorrowList) {
        const detail = await fetchReservasiDetail(ctx, row.id);
        tomorrowDetailMap.set(row.id, detail.detailRows);
        tomorrowDetailMap.extraMap = detail.extraMap;
      }

      const lines = [
        '⚡📣 Ini adalah pesan otomatis.',
        '',
        '📅 Reservasi Hari Ini'
      ];
      lines.push(...buildReservasiSection(ctx, '', todayList, todayDetailMap));
      lines.push('', '📅 Reservasi Besok');
      lines.push(...buildReservasiSection(ctx, '', tomorrowList, tomorrowDetailMap));

      await ctx.sock.sendMessage(groupId, { text: lines.join('\n') });
      return `Reminder reservasi terkirim ke grup ${groupId}.`;
    }
  }
];
