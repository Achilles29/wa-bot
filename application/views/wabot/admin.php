<div class="card">
    <h3>Tambah Admin (Raw ID Otomatis)</h3>
    <form method="post" action="<?php echo site_url('wabot/admin'); ?>" style="margin-bottom:12px;">
        <input type="hidden" name="action" value="sync_mapping">
        <div class="actions">
            <button type="submit">Sync Mapping dari Bot</button>
        </div>
        <div class="hint">Gunakan ini jika raw ID belum ketemu. Bot akan sinkronkan mapping kontak terbaru ke database.</div>
    </form>

    <form method="post" action="<?php echo site_url('wabot/admin'); ?>" id="admin-add-form">
        <input type="hidden" name="action" value="add_admin">
        <div class="grid">
            <div>
                <label>Nomor HP</label>
                <input type="text" name="phone_number" id="phone_number" placeholder="Contoh: 6281234567890" required>
                <div class="hint">Isi nomor HP, sistem akan ambil raw ID otomatis dari mapping bot. Jika belum ada mapping, akan otomatis disimpan sebagai admin tipe nomor.</div>
            </div>
            <div>
                <label>Raw ID (otomatis)</label>
                <input type="text" name="raw_id" id="raw_id" readonly>
                <div class="hint" id="lookup_message">Klik tombol "Cari Raw ID" setelah isi nomor. Jika tidak ditemukan, klik "Tambah Admin" untuk simpan sebagai nomor.</div>
            </div>
        </div>
        <div class="actions">
            <button type="button" id="btn_lookup">Cari Raw ID</button>
            <button type="submit">Tambah Admin</button>
        </div>
    </form>
</div>

<div class="card">
    <h3>Data Admin dari Database</h3>
    <div style="overflow:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:14px;">
            <thead>
                <tr>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px;">ID</th>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px;">Tipe</th>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px;">Nilai Admin</th>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px;">Status</th>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px;">Updated</th>
                    <th style="text-align:left; border-bottom:1px solid #dbe2ea; padding:10px; width:120px;">Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($admins_table)): ?>
                    <tr>
                        <td colspan="6" style="padding:12px; color:#64748b;">Belum ada data admin.</td>
                    </tr>
                <?php else: ?>
                    <?php foreach ($admins_table as $row): ?>
                        <tr>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;"><?php echo (int) $row['id']; ?></td>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;"><?php echo htmlspecialchars($row['admin_type']); ?></td>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;"><?php echo htmlspecialchars($row['admin_value']); ?></td>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;"><?php echo ((int) $row['is_active'] === 1) ? 'Aktif' : 'Nonaktif'; ?></td>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;"><?php echo htmlspecialchars((string) $row['updated_at']); ?></td>
                            <td style="padding:10px; border-bottom:1px solid #eef2f7;">
                                <form method="post" action="<?php echo site_url('wabot/admin'); ?>" onsubmit="return confirm('Hapus admin ini?');" style="margin:0;">
                                    <input type="hidden" name="action" value="delete_admin">
                                    <input type="hidden" name="admin_id" value="<?php echo (int) $row['id']; ?>">
                                    <button type="submit" style="background:#b91c1c;">Hapus</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
</div>

<script>
(function(){
    const phoneInput = document.getElementById('phone_number');
    const rawInput = document.getElementById('raw_id');
    const messageEl = document.getElementById('lookup_message');
    const btnLookup = document.getElementById('btn_lookup');

    async function lookupRawId() {
        const phone = (phoneInput.value || '').trim();
        if (!phone) {
            rawInput.value = '';
            messageEl.textContent = 'Nomor HP wajib diisi.';
            return;
        }
        messageEl.textContent = 'Mencari raw ID...';
        try {
            const url = '<?php echo site_url('wabot/lookup_raw_id'); ?>?phone=' + encodeURIComponent(phone);
            const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
            const data = await res.json();
            if (data.ok) {
                rawInput.value = data.raw_id || '';
                messageEl.textContent = 'Raw ID ditemukan otomatis.';
            } else {
                rawInput.value = '';
                messageEl.textContent = data.message || 'Raw ID belum ditemukan. Anda tetap bisa klik Tambah Admin (mode nomor).';
            }
        } catch (err) {
            rawInput.value = '';
            messageEl.textContent = 'Gagal lookup raw ID.';
        }
    }

    btnLookup.addEventListener('click', lookupRawId);
    phoneInput.addEventListener('blur', lookupRawId);
})();
</script>
