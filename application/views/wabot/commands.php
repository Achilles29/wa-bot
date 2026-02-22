<form method="post" action="<?php echo site_url('wabot/commands'); ?>">
    <div class="card">
        <h3>Pengaturan Command</h3>
        <label>Command Aktif (1 per baris)</label>
        <textarea name="commands_enabled"><?php echo htmlspecialchars(implode("\n", (array) $config['commands']['enabled'])); ?></textarea>
        <div class="hint">Contoh: omzet, reservasi, absen, menu</div>

        <label>Command Nonaktif (1 per baris)</label>
        <textarea name="commands_disabled"><?php echo htmlspecialchars(implode("\n", (array) $config['commands']['disabled'])); ?></textarea>

        <label>Alias Menu/Help (1 per baris)</label>
        <textarea name="commands_menu_aliases"><?php echo htmlspecialchars(implode("\n", (array) $config['commands']['menu_aliases'])); ?></textarea>

        <label>Custom Help Text</label>
        <textarea name="commands_custom_help_text"><?php echo htmlspecialchars((string) $config['commands']['custom_help_text']); ?></textarea>
        <div class="hint">Catatan: bagian ini menyiapkan data config command. Integrasi logika eksekusi command bisa disesuaikan di `index.js`.</div>
    </div>

    <div class="card actions">
        <button type="submit">Simpan Command</button>
    </div>
</form>
