<form method="post" action="<?php echo site_url('wabot/groups'); ?>">
    <div class="card">
        <h3>Pengaturan Grup</h3>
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
        <div class="hint">Format ID grup biasanya berakhiran <strong>@g.us</strong>.</div>
    </div>

    <div class="card actions">
        <button type="submit">Simpan Grup</button>
    </div>
</form>
