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

async function buildStoreRequest(ctx, divisi, parsed) {
  const table = divisi === 'bar' ? 'bl_store_request_bar' : 'bl_store_request_kitchen';
  const where = ctx.buildDateWhere('sr.tanggal', parsed);

  const [summaryRows] = await ctx.db.query(
    `SELECT COALESCE(SUM(sr.kuantitas * p.harga_satuan),0) AS total, COUNT(*) AS items
     FROM ${table} sr
     LEFT JOIN bl_db_purchase p ON p.id = sr.bl_db_purchase_id
     WHERE ${where.sql}`,
    where.params
  );
  const summary = summaryRows[0] || { total: 0, items: 0 };

  const [detailRows] = await ctx.db.query(
    `SELECT sr.kuantitas, b.nama_barang, p.merk, p.harga_satuan,
            (sr.kuantitas * p.harga_satuan) AS subtotal, sr.status
     FROM ${table} sr
     LEFT JOIN bl_db_purchase p ON p.id = sr.bl_db_purchase_id
     LEFT JOIN bl_db_belanja b ON b.id = p.bl_db_belanja_id
     WHERE ${where.sql}
     ORDER BY subtotal DESC, sr.created_at ASC`,
    where.params
  );

  const label = ctx.formatDateLabel(parsed);
  const lines = [
    `Store request ${divisi} ${label}`,
    `Total: ${ctx.formatRupiah(summary.total)} | Item: ${summary.items}`
  ];
  if (!detailRows.length) {
    lines.push('Tidak ada data.');
    return lines.join('\n');
  }
  const rows = detailRows.map((row, idx) => {
    const nama = row.nama_barang || '-';
    const merk = row.merk ? ` ${row.merk}` : '';
    return toRow(ctx, idx + 1, `${nama}${merk}`, row.kuantitas, row.subtotal, row.status);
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

async function buildStoreVerified(ctx, parsed) {
  const where = ctx.buildDateWhere('sr.tanggal', parsed);
  const [summaryRows] = await ctx.db.query(
    `SELECT COALESCE(SUM(sr.kuantitas * p.harga_satuan),0) AS total, COUNT(*) AS items
     FROM bl_store_request sr
     LEFT JOIN bl_db_purchase p ON p.id = sr.bl_db_purchase_id
     WHERE ${where.sql}`,
    where.params
  );
  const summary = summaryRows[0] || { total: 0, items: 0 };

  const [detailRows] = await ctx.db.query(
    `SELECT sr.kuantitas, b.nama_barang, p.merk, p.harga_satuan,
            (sr.kuantitas * p.harga_satuan) AS subtotal
     FROM bl_store_request sr
     LEFT JOIN bl_db_purchase p ON p.id = sr.bl_db_purchase_id
     LEFT JOIN bl_db_belanja b ON b.id = p.bl_db_belanja_id
     WHERE ${where.sql}
     ORDER BY subtotal DESC, sr.created_at ASC`,
    where.params
  );

  const label = ctx.formatDateLabel(parsed);
  const lines = [
    `Store verified ${label}`,
    `Total: ${ctx.formatRupiah(summary.total)} | Item: ${summary.items}`
  ];
  if (!detailRows.length) {
    lines.push('Tidak ada data.');
    return lines.join('\n');
  }
  const rows = detailRows.map((row, idx) => {
    const nama = row.nama_barang || '-';
    const merk = row.merk ? ` ${row.merk}` : '';
    return toRow(ctx, idx + 1, `${nama}${merk}`, row.kuantitas, row.subtotal, '-');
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
    key: '5',
    label: 'Store request BAR (hari ini/kemarin/tanggal)',
    aliases: ['!store_request_bar'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildStoreRequest(ctx, 'bar', parsed);
    }
  },
  {
    key: '6',
    label: 'Store request KITCHEN (hari ini/kemarin/tanggal)',
    aliases: ['!store_request_kitchen'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildStoreRequest(ctx, 'kitchen', parsed);
    }
  },
  {
    key: '7',
    label: 'Store verified (hari ini/kemarin/tanggal)',
    aliases: ['!store_request', '!store'],
    allowArgs: true,
    handler: async (ctx, args) => {
      const parsed = ctx.parseDateArg(parseDateArg(args));
      if (parsed.type === 'invalid') {
        return 'Format tanggal tidak dikenali. Pakai "hari ini", "kemarin", atau YYYY-MM-DD.';
      }
      return buildStoreVerified(ctx, parsed);
    }
  }
];
