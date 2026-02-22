function parseDateArg(args) {
  return String(args || '').trim();
}

function toRow(ctx, idx, name, qty, total, status) {
  return {
    no: String(idx),
    item: ctx.truncate(name || '-', 26),
    qty: String(qty ?? '-'),
    total: ctx.formatRupiah(total || 0),
    status: status ? String(status).toUpperCase() : '-'
  };
}

async function buildPurchaseRequest(ctx, divisi, parsed) {
  const table = divisi === 'bar' ? 'bl_purchase_bar' : 'bl_purchase_kitchen';
  const where = ctx.buildDateWhere('pb.tanggal', parsed);

  const [summaryRows] = await ctx.db.query(
    `SELECT COALESCE(SUM(pb.total_harga),0) AS total, COUNT(*) AS items
     FROM ${table} pb
     WHERE ${where.sql}`,
    where.params
  );
  const summary = summaryRows[0] || { total: 0, items: 0 };

  const [detailRows] = await ctx.db.query(
    `SELECT pb.nama_barang, pb.nama_bahan_baku, pb.merk, pb.kuantitas, pb.total_harga, pb.status
     FROM ${table} pb
     WHERE ${where.sql}
     ORDER BY pb.total_harga DESC, pb.created_at ASC`,
    where.params
  );

  const label = ctx.formatDateLabel(parsed);
  const lines = [
    `Purchase request ${divisi} ${label}`,
    `Total: ${ctx.formatRupiah(summary.total)} | Item: ${summary.items}`
  ];
  if (!detailRows.length) {
    lines.push('Tidak ada data.');
    return lines.join('\n');
  }
  const rows = detailRows.map((row, idx) => {
    const nama = row.nama_barang || row.nama_bahan_baku || '-';
    const merk = row.merk ? ` ${row.merk}` : '';
    return toRow(ctx, idx + 1, `${nama}${merk}`, row.kuantitas, row.total_harga, row.status);
  });
  lines.push(
    ctx.renderTable(
      [
        { key: 'no', label: 'No', width: 3 },
        { key: 'item', label: 'Item', width: 28 },
        { key: 'qty', label: 'Qty', width: 4, align: 'right' },
        { key: 'total', label: 'Total', width: 13, align: 'right' },
        { key: 'status', label: 'Status', width: 9 }
      ],
      rows
    )
  );
  return lines.join('\n');
}

async function buildPurchaseVerified(ctx, parsed) {
  const where = ctx.buildDateWhere('p.tanggal', parsed);
  const [summaryRows] = await ctx.db.query(
    `SELECT COALESCE(SUM(p.total_harga),0) AS total, COUNT(*) AS items
     FROM bl_purchase p
     WHERE ${where.sql}
       AND p.status = 'verified'`,
    where.params
  );
  const summary = summaryRows[0] || { total: 0, items: 0 };

  const [detailRows] = await ctx.db.query(
    `SELECT b.nama_barang, dp.merk, p.kuantitas, p.total_harga
     FROM bl_purchase p
     LEFT JOIN bl_db_purchase dp ON dp.id = p.bl_db_purchase_id
     LEFT JOIN bl_db_belanja b ON b.id = p.bl_db_belanja_id
     WHERE ${where.sql}
       AND p.status = 'verified'
     ORDER BY p.total_harga DESC, p.created_at ASC`,
    where.params
  );

  const label = ctx.formatDateLabel(parsed);
  const lines = [
    `Purchase verified ${label}`,
    `Total: ${ctx.formatRupiah(summary.total)} | Item: ${summary.items}`
  ];
  if (!detailRows.length) {
    lines.push('Tidak ada data.');
    return lines.join('\n');
  }
  const rows = detailRows.map((row, idx) => {
    const nama = row.nama_barang || '-';
    const merk = row.merk ? ` ${row.merk}` : '';
    return toRow(ctx, idx + 1, `${nama}${merk}`, row.kuantitas, row.total_harga, '-');
  });
  lines.push(
    ctx.renderTable(
      [
        { key: 'no', label: 'No', width: 3 },
        { key: 'item', label: 'Item', width: 28 },
        { key: 'qty', label: 'Qty', width: 4, align: 'right' },
        { key: 'total', label: 'Total', width: 13, align: 'right' }
      ],
      rows
    )
  );
  return lines.join('\n');
}

module.exports = [
  {
    key: '2',
    label: 'Purchase request BAR (hari ini/kemarin/tanggal)',
    aliases: ['!purchase_bar'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildPurchaseRequest(ctx, 'bar', parsed);
    }
  },
  {
    key: '3',
    label: 'Purchase request KITCHEN (hari ini/kemarin/tanggal)',
    aliases: ['!purchase_kitchen'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildPurchaseRequest(ctx, 'kitchen', parsed);
    }
  },
  {
    key: '4',
    label: 'Purchase verified (hari ini/kemarin/tanggal)',
    aliases: ['!purchase'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildPurchaseVerified(ctx, parsed);
    }
  }
];
