<form method="post" action="<?php echo site_url('wabot/schedule'); ?>">
    <div class="card">
        <h3>Pengaturan Jadwal</h3>
        <div class="grid">
            <div>
                <label>Cron Daily Omzet</label>
                <input type="text" name="schedule_daily_omzet" value="<?php echo htmlspecialchars($config['schedule']['daily_omzet']); ?>">
                <div class="hint">Contoh: 0 10 * * *</div>
            </div>
            <div>
                <label>Cron Reservasi Reminder</label>
                <input type="text" name="schedule_reservasi_reminder" value="<?php echo htmlspecialchars($config['schedule']['reservasi_reminder']); ?>">
                <div class="hint">Contoh: 00 07 * * *</div>
            </div>
            <div>
                <label>Timezone</label>
                <input type="text" name="schedule_timezone" value="<?php echo htmlspecialchars($config['schedule']['timezone']); ?>">
                <div class="hint">Contoh: Asia/Jakarta</div>
            </div>
        </div>
    </div>

    <div class="card actions">
        <button type="submit">Simpan Jadwal</button>
    </div>
</form>
