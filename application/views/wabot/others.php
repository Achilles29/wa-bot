<form method="post" action="<?php echo site_url('wabot/others'); ?>">
    <div class="card">
        <h3>Sumber Data</h3>
        <div class="grid">
            <div>
                <label>DB Host</label>
                <input type="text" value="<?php echo htmlspecialchars($config['db']['host']); ?>" readonly>
            </div>
            <div>
                <label>DB User</label>
                <input type="text" value="<?php echo htmlspecialchars($config['db']['user']); ?>" readonly>
            </div>
            <div>
                <label>DB Name</label>
                <input type="text" value="<?php echo htmlspecialchars($config['db']['database']); ?>" readonly>
            </div>
            <div>
                <label>Tabel Prefix</label>
                <input type="text" value="wa_" readonly>
            </div>
        </div>
        <div class="hint">Koneksi database diambil dari `application/config/database.php`. Pengaturan WA Bot disimpan ke tabel `wa_`.</div>
    </div>

    <div class="card">
        <h3>Catatan Internal</h3>
        <label>Notes</label>
        <textarea name="notes"><?php echo htmlspecialchars((string) $config['notes']); ?></textarea>
    </div>

    <div class="card actions">
        <button type="submit">Simpan Lainnya</button>
    </div>
</form>
