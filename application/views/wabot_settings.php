<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pengaturan WA Bot</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 24px; background: #f6f7f9; color: #222; }
        .card { background: #fff; border: 1px solid #ddd; border-radius: 10px; padding: 16px; margin-bottom: 16px; }
        h1 { margin-top: 0; }
        h2 { margin-top: 0; font-size: 18px; }
        label { display: block; margin-bottom: 6px; font-weight: 600; }
        input, textarea { width: 100%; box-sizing: border-box; border: 1px solid #ccc; border-radius: 6px; padding: 10px; margin-bottom: 12px; }
        textarea { min-height: 90px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
        .alert-ok { background: #eaf8ee; border: 1px solid #b6e0c1; color: #1d6a2f; padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; }
        .alert-err { background: #fdeeee; border: 1px solid #efc3c3; color: #9e1d1d; padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; }
        .actions { display: flex; gap: 8px; }
        button { border: 0; background: #0f62fe; color: #fff; border-radius: 8px; padding: 10px 14px; cursor: pointer; }
        button:hover { opacity: .92; }
        .hint { font-size: 12px; color: #555; margin-top: -6px; margin-bottom: 10px; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Pengaturan WA Bot</h1>
        <p>Halaman awal untuk mengatur `config.json` tanpa edit file manual.</p>
        <?php if (!empty($message)): ?>
            <div class="alert-ok"><?php echo htmlspecialchars($message); ?></div>
        <?php endif; ?>
        <?php if (!empty($error)): ?>
            <div class="alert-err"><?php echo htmlspecialchars($error); ?></div>
        <?php endif; ?>
    </div>

    <form method="post" action="<?php echo site_url('wabot'); ?>">
        <div class="card">
            <h2>Database</h2>
            <div class="grid">
                <div>
                    <label>DB Host</label>
                    <input type="text" name="db_host" value="<?php echo htmlspecialchars($config['db']['host']); ?>">
                </div>
                <div>
                    <label>DB User</label>
                    <input type="text" name="db_user" value="<?php echo htmlspecialchars($config['db']['user']); ?>">
                </div>
                <div>
                    <label>DB Password</label>
                    <input type="text" name="db_password" value="<?php echo htmlspecialchars($config['db']['password']); ?>">
                </div>
                <div>
                    <label>DB Name</label>
                    <input type="text" name="db_database" value="<?php echo htmlspecialchars($config['db']['database']); ?>">
                </div>
                <div>
                    <label>Connection Limit</label>
                    <input type="number" name="db_connection_limit" value="<?php echo (int) $config['db']['connectionLimit']; ?>">
                </div>
                <div>
                    <label>Queue Limit</label>
                    <input type="number" name="db_queue_limit" value="<?php echo (int) $config['db']['queueLimit']; ?>">
                </div>
            </div>
        </div>

        <div class="card">
            <h2>Admin</h2>
            <label>Admin Number (1 nomor per baris)</label>
            <textarea name="admins"><?php echo htmlspecialchars(implode("\n", (array) $config['admins'])); ?></textarea>
            <div class="hint">Contoh: 6281234567890</div>

            <label>Admin Raw ID (1 id per baris)</label>
            <textarea name="admins_raw"><?php echo htmlspecialchars(implode("\n", (array) $config['admins_raw'])); ?></textarea>
            <div class="hint">Dipakai jika ID pengirim bukan nomor normal.</div>
        </div>

        <div class="card">
            <h2>Grup</h2>
            <div class="grid">
                <div>
                    <label>Nama Grup Omzet Harian</label>
                    <input type="text" name="group_omzet_harian" value="<?php echo htmlspecialchars($config['groups']['omzet_harian']); ?>">
                </div>
                <div>
                    <label>ID Grup Omzet Harian</label>
                    <input type="text" name="group_omzet_harian_id" value="<?php echo htmlspecialchars($config['groups']['omzet_harian_id']); ?>">
                </div>
                <div>
                    <label>Nama Grup HOD</label>
                    <input type="text" name="group_hod_namua" value="<?php echo htmlspecialchars($config['groups']['hod_namua']); ?>">
                </div>
                <div>
                    <label>ID Grup HOD</label>
                    <input type="text" name="group_hod_namua_id" value="<?php echo htmlspecialchars($config['groups']['hod_namua_id']); ?>">
                </div>
                <div>
                    <label>Nama Grup Superteam</label>
                    <input type="text" name="group_superteam_namua" value="<?php echo htmlspecialchars($config['groups']['superteam_namua']); ?>">
                </div>
                <div>
                    <label>ID Grup Superteam</label>
                    <input type="text" name="group_superteam_namua_id" value="<?php echo htmlspecialchars($config['groups']['superteam_namua_id']); ?>">
                </div>
            </div>
        </div>

        <div class="card">
            <h2>Jadwal</h2>
            <div class="grid">
                <div>
                    <label>Cron Daily Omzet</label>
                    <input type="text" name="schedule_daily_omzet" value="<?php echo htmlspecialchars($config['schedule']['daily_omzet']); ?>">
                </div>
                <div>
                    <label>Cron Reservasi Reminder</label>
                    <input type="text" name="schedule_reservasi_reminder" value="<?php echo htmlspecialchars($config['schedule']['reservasi_reminder']); ?>">
                </div>
                <div>
                    <label>Timezone</label>
                    <input type="text" name="schedule_timezone" value="<?php echo htmlspecialchars($config['schedule']['timezone']); ?>">
                </div>
            </div>
        </div>

        <div class="card actions">
            <button type="submit">Simpan Pengaturan</button>
        </div>
    </form>
</body>
</html>
