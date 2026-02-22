<div class="card">
    <h3>Ringkasan Konfigurasi</h3>
    <div class="grid">
        <div class="kpi">
            <div class="label">Jumlah Admin</div>
            <div class="val"><?php echo (int) $summary['admin_count']; ?></div>
        </div>
        <div class="kpi">
            <div class="label">Jumlah Admin Raw</div>
            <div class="val"><?php echo (int) $summary['admin_raw_count']; ?></div>
        </div>
        <div class="kpi">
            <div class="label">Field Grup Terisi</div>
            <div class="val"><?php echo (int) $summary['group_count']; ?></div>
        </div>
        <div class="kpi">
            <div class="label">Timezone</div>
            <div class="val"><?php echo htmlspecialchars($summary['timezone']); ?></div>
        </div>
    </div>
</div>

<div class="card">
    <h3>Jadwal Aktif</h3>
    <div class="grid">
        <div>
            <label>Daily Omzet</label>
            <input type="text" value="<?php echo htmlspecialchars($summary['daily_omzet']); ?>" readonly>
        </div>
        <div>
            <label>Reservasi Reminder</label>
            <input type="text" value="<?php echo htmlspecialchars($summary['reservasi_reminder']); ?>" readonly>
        </div>
    </div>
    <div class="hint">Untuk mengubah jadwal, buka menu <strong>Jadwal</strong>.</div>
</div>
