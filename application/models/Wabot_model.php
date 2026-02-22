<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Wabot_model extends CI_Model {

    public function ensureTables()
    {
        $this->db->query("CREATE TABLE IF NOT EXISTS wa_admins (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            admin_type VARCHAR(20) NOT NULL,
            admin_value VARCHAR(100) NOT NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_admin (admin_type, admin_value)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_groups (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            group_key VARCHAR(50) NOT NULL,
            group_name VARCHAR(120) DEFAULT NULL,
            group_jid VARCHAR(120) DEFAULT NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_group_key (group_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_schedules (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            schedule_key VARCHAR(50) NOT NULL,
            cron_expr VARCHAR(80) NOT NULL,
            timezone VARCHAR(60) DEFAULT 'Asia/Jakarta',
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_schedule_key (schedule_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_commands (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            command_name VARCHAR(80) NOT NULL,
            is_enabled TINYINT(1) NOT NULL DEFAULT 1,
            aliases TEXT NULL,
            description TEXT NULL,
            sort_order INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_command_name (command_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_settings (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            setting_key VARCHAR(80) NOT NULL,
            setting_value TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_setting_key (setting_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_contact_map (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            phone_number VARCHAR(30) NOT NULL,
            raw_id VARCHAR(100) NOT NULL,
            source VARCHAR(30) DEFAULT 'runtime',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_phone_raw (phone_number, raw_id),
            KEY idx_phone (phone_number),
            KEY idx_raw (raw_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->db->query("CREATE TABLE IF NOT EXISTS wa_pending_admins (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            phone_number VARCHAR(30) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_pending_phone (phone_number)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $this->ensureColumn('wa_admins', 'admin_type', "VARCHAR(20) NOT NULL DEFAULT 'number'");
        $this->ensureColumn('wa_admins', 'admin_value', "VARCHAR(100) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_admins', 'is_active', "TINYINT(1) NOT NULL DEFAULT 1");
        $this->ensureColumn('wa_admins', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_admins', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_groups', 'group_key', "VARCHAR(50) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_groups', 'group_name', "VARCHAR(120) NULL DEFAULT NULL");
        $this->ensureColumn('wa_groups', 'group_jid', "VARCHAR(120) NULL DEFAULT NULL");
        $this->ensureColumn('wa_groups', 'is_active', "TINYINT(1) NOT NULL DEFAULT 1");
        $this->ensureColumn('wa_groups', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_groups', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_schedules', 'schedule_key', "VARCHAR(50) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_schedules', 'cron_expr', "VARCHAR(80) NOT NULL DEFAULT '0 0 * * *'");
        $this->ensureColumn('wa_schedules', 'timezone', "VARCHAR(60) NULL DEFAULT 'Asia/Jakarta'");
        $this->ensureColumn('wa_schedules', 'is_active', "TINYINT(1) NOT NULL DEFAULT 1");
        $this->ensureColumn('wa_schedules', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_schedules', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_commands', 'command_name', "VARCHAR(80) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_commands', 'is_enabled', "TINYINT(1) NOT NULL DEFAULT 1");
        $this->ensureColumn('wa_commands', 'aliases', "TEXT NULL");
        $this->ensureColumn('wa_commands', 'description', "TEXT NULL");
        $this->ensureColumn('wa_commands', 'sort_order', "INT NOT NULL DEFAULT 0");
        $this->ensureColumn('wa_commands', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_commands', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_settings', 'setting_key', "VARCHAR(80) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_settings', 'setting_value', "TEXT NULL");
        $this->ensureColumn('wa_settings', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_settings', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_contact_map', 'phone_number', "VARCHAR(30) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_contact_map', 'raw_id', "VARCHAR(100) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_contact_map', 'source', "VARCHAR(30) NULL DEFAULT 'runtime'");
        $this->ensureColumn('wa_contact_map', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
        $this->ensureColumn('wa_contact_map', 'updated_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");

        $this->ensureColumn('wa_pending_admins', 'phone_number', "VARCHAR(30) NOT NULL DEFAULT ''");
        $this->ensureColumn('wa_pending_admins', 'created_at', "TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP");
    }

    private function ensureColumn($table, $column, $definition)
    {
        if (!$this->db->table_exists($table)) {
            return;
        }
        if ($this->db->field_exists($column, $table)) {
            return;
        }
        $this->db->query("ALTER TABLE {$table} ADD COLUMN {$column} {$definition}");
    }

    public function seedDefaultsIfEmpty($defaults)
    {
        $countAdmins = (int) $this->db->count_all('wa_admins');
        if ($countAdmins === 0 && !empty($defaults['admins'])) {
            foreach ($defaults['admins'] as $value) {
                $this->db->insert('wa_admins', [
                    'admin_type' => 'number',
                    'admin_value' => (string) $value,
                    'is_active' => 1
                ]);
            }
        }

        $countRaw = (int) $this->db->where('admin_type', 'raw')->from('wa_admins')->count_all_results();
        if ($countRaw === 0 && !empty($defaults['admins_raw'])) {
            foreach ($defaults['admins_raw'] as $value) {
                $this->db->insert('wa_admins', [
                    'admin_type' => 'raw',
                    'admin_value' => (string) $value,
                    'is_active' => 1
                ]);
            }
        }

        if ((int) $this->db->count_all('wa_groups') === 0 && !empty($defaults['groups'])) {
            $this->upsertGroup('omzet_harian', $defaults['groups']['omzet_harian'], $defaults['groups']['omzet_harian_id']);
            $this->upsertGroup('hod_namua', $defaults['groups']['hod_namua'], $defaults['groups']['hod_namua_id']);
            $this->upsertGroup('superteam_namua', $defaults['groups']['superteam_namua'], $defaults['groups']['superteam_namua_id']);
        }

        if ((int) $this->db->count_all('wa_schedules') === 0 && !empty($defaults['schedule'])) {
            $tz = $defaults['schedule']['timezone'];
            $this->upsertSchedule('daily_omzet', $defaults['schedule']['daily_omzet'], $tz);
            $this->upsertSchedule('reservasi_reminder', $defaults['schedule']['reservasi_reminder'], $tz);
        }

        if ((int) $this->db->count_all('wa_commands') === 0) {
            $seedCommands = ['menu', 'omzet', 'reservasi', 'absen', 'whoami'];
            foreach ($seedCommands as $i => $name) {
                $this->db->insert('wa_commands', [
                    'command_name' => $name,
                    'is_enabled' => 1,
                    'aliases' => null,
                    'description' => null,
                    'sort_order' => $i + 1
                ]);
            }
        }

        $this->upsertSetting('timezone', $defaults['schedule']['timezone']);
        $this->upsertSetting('notes', $defaults['notes']);
        $this->upsertSetting('menu_aliases', implode("\n", (array) $defaults['commands']['menu_aliases']));
        $this->upsertSetting('custom_help_text', (string) $defaults['commands']['custom_help_text']);
    }

    public function getConfigFromDb($defaults)
    {
        $config = $defaults;

        $adminRows = $this->db->select('admin_type, admin_value')->where('is_active', 1)->get('wa_admins')->result_array();
        $config['admins'] = [];
        $config['admins_raw'] = [];
        foreach ($adminRows as $row) {
            if ($row['admin_type'] === 'raw') {
                $config['admins_raw'][] = $row['admin_value'];
            } else {
                $config['admins'][] = $row['admin_value'];
            }
        }

        $groupRows = $this->db->select('group_key, group_name, group_jid, is_active')->get('wa_groups')->result_array();
        foreach ($groupRows as $row) {
            if ((int) $row['is_active'] !== 1) continue;
            if ($row['group_key'] === 'omzet_harian') {
                $config['groups']['omzet_harian'] = (string) $row['group_name'];
                $config['groups']['omzet_harian_id'] = (string) $row['group_jid'];
            } elseif ($row['group_key'] === 'hod_namua') {
                $config['groups']['hod_namua'] = (string) $row['group_name'];
                $config['groups']['hod_namua_id'] = (string) $row['group_jid'];
            } elseif ($row['group_key'] === 'superteam_namua') {
                $config['groups']['superteam_namua'] = (string) $row['group_name'];
                $config['groups']['superteam_namua_id'] = (string) $row['group_jid'];
            }
        }

        $scheduleRows = $this->db->select('schedule_key, cron_expr, timezone, is_active')->get('wa_schedules')->result_array();
        foreach ($scheduleRows as $row) {
            if ((int) $row['is_active'] !== 1) continue;
            if ($row['schedule_key'] === 'daily_omzet') {
                $config['schedule']['daily_omzet'] = (string) $row['cron_expr'];
            } elseif ($row['schedule_key'] === 'reservasi_reminder') {
                $config['schedule']['reservasi_reminder'] = (string) $row['cron_expr'];
            }
            if (!empty($row['timezone'])) {
                $config['schedule']['timezone'] = (string) $row['timezone'];
            }
        }

        $cmdRows = $this->db->select('command_name, is_enabled')->order_by('sort_order', 'ASC')->get('wa_commands')->result_array();
        $config['commands']['enabled'] = [];
        $config['commands']['disabled'] = [];
        foreach ($cmdRows as $row) {
            if ((int) $row['is_enabled'] === 1) {
                $config['commands']['enabled'][] = $row['command_name'];
            } else {
                $config['commands']['disabled'][] = $row['command_name'];
            }
        }

        $settingsRows = $this->db->select('setting_key, setting_value')->get('wa_settings')->result_array();
        foreach ($settingsRows as $row) {
            if ($row['setting_key'] === 'timezone' && !empty($row['setting_value'])) {
                $config['schedule']['timezone'] = (string) $row['setting_value'];
            } elseif ($row['setting_key'] === 'notes') {
                $config['notes'] = (string) $row['setting_value'];
            } elseif ($row['setting_key'] === 'menu_aliases') {
                $config['commands']['menu_aliases'] = $this->splitLines((string) $row['setting_value']);
            } elseif ($row['setting_key'] === 'custom_help_text') {
                $config['commands']['custom_help_text'] = (string) $row['setting_value'];
            }
        }

        return $config;
    }

    public function replaceAdmins($numbers, $raws)
    {
        $this->db->where('admin_type', 'number')->delete('wa_admins');
        foreach ((array) $numbers as $value) {
            $value = trim((string) $value);
            if ($value === '') continue;
            $this->db->insert('wa_admins', [
                'admin_type' => 'number',
                'admin_value' => $value,
                'is_active' => 1
            ]);
        }

        $this->db->where('admin_type', 'raw')->delete('wa_admins');
        foreach ((array) $raws as $value) {
            $value = trim((string) $value);
            if ($value === '') continue;
            $this->db->insert('wa_admins', [
                'admin_type' => 'raw',
                'admin_value' => $value,
                'is_active' => 1
            ]);
        }
    }

    public function getAdminsTable()
    {
        return $this->db
            ->select('id, admin_type, admin_value, is_active, created_at, updated_at')
            ->order_by('id', 'DESC')
            ->get('wa_admins')
            ->result_array();
    }

    public function addAdminRaw($rawId)
    {
        $rawId = trim((string) $rawId);
        if ($rawId === '') return false;

        $exists = $this->db
            ->where('admin_type', 'raw')
            ->where('admin_value', $rawId)
            ->get('wa_admins')
            ->row_array();

        if ($exists) {
            $this->db->where('id', $exists['id'])->update('wa_admins', ['is_active' => 1]);
            return true;
        }

        return (bool) $this->db->insert('wa_admins', [
            'admin_type' => 'raw',
            'admin_value' => $rawId,
            'is_active' => 1
        ]);
    }

    public function addAdminNumber($phoneNumber)
    {
        $normalized = preg_replace('/\D+/', '', (string) $phoneNumber);
        if ($normalized === '') return false;
        if (strpos($normalized, '0') === 0) {
            $normalized = '62' . substr($normalized, 1);
        }

        $exists = $this->db
            ->where('admin_type', 'number')
            ->where('admin_value', $normalized)
            ->get('wa_admins')
            ->row_array();

        if ($exists) {
            $this->db->where('id', $exists['id'])->update('wa_admins', ['is_active' => 1]);
            return true;
        }

        $ok = (bool) $this->db->insert('wa_admins', [
            'admin_type' => 'number',
            'admin_value' => $normalized,
            'is_active' => 1
        ]);

        if ($ok) {
            $this->queuePendingAdminPhone($normalized);
        }

        return $ok;
    }

    public function queuePendingAdminPhone($phoneNumber)
    {
        $normalized = preg_replace('/\D+/', '', (string) $phoneNumber);
        if ($normalized === '') return false;
        if (strpos($normalized, '0') === 0) {
            $normalized = '62' . substr($normalized, 1);
        }

        $exists = $this->db
            ->where('phone_number', $normalized)
            ->get('wa_pending_admins')
            ->row_array();

        if ($exists) {
            return (bool) $this->db
                ->where('id', $exists['id'])
                ->update('wa_pending_admins', ['created_at' => date('Y-m-d H:i:s')]);
        }

        return (bool) $this->db->insert('wa_pending_admins', [
            'phone_number' => $normalized
        ]);
    }

    public function deleteAdmin($id)
    {
        return (bool) $this->db->where('id', (int) $id)->delete('wa_admins');
    }

    public function findRawIdByPhone($phone)
    {
        $normalized = preg_replace('/\D+/', '', (string) $phone);
        if ($normalized === '') return '';
        if (strpos($normalized, '0') === 0) {
            $normalized = '62' . substr($normalized, 1);
        }

        $row = $this->db
            ->select('raw_id')
            ->where('phone_number', $normalized)
            ->order_by('updated_at', 'DESC')
            ->limit(1)
            ->get('wa_contact_map')
            ->row_array();

        return $row ? (string) $row['raw_id'] : '';
    }

    public function upsertGroup($key, $name, $jid)
    {
        $exists = $this->db->where('group_key', $key)->get('wa_groups')->row_array();
        $data = [
            'group_name' => $name,
            'group_jid' => $jid,
            'is_active' => 1
        ];
        if ($exists) {
            $this->db->where('group_key', $key)->update('wa_groups', $data);
        } else {
            $data['group_key'] = $key;
            $this->db->insert('wa_groups', $data);
        }
    }

    public function upsertSchedule($key, $cronExpr, $timezone)
    {
        $exists = $this->db->where('schedule_key', $key)->get('wa_schedules')->row_array();
        $data = [
            'cron_expr' => $cronExpr,
            'timezone' => $timezone,
            'is_active' => 1
        ];
        if ($exists) {
            $this->db->where('schedule_key', $key)->update('wa_schedules', $data);
        } else {
            $data['schedule_key'] = $key;
            $this->db->insert('wa_schedules', $data);
        }
    }

    public function replaceCommands($enabled, $disabled)
    {
        $this->db->empty_table('wa_commands');

        $sort = 1;
        foreach ((array) $enabled as $name) {
            $name = trim((string) $name);
            if ($name === '') continue;
            $this->db->insert('wa_commands', [
                'command_name' => $name,
                'is_enabled' => 1,
                'sort_order' => $sort++
            ]);
        }
        foreach ((array) $disabled as $name) {
            $name = trim((string) $name);
            if ($name === '') continue;
            $this->db->insert('wa_commands', [
                'command_name' => $name,
                'is_enabled' => 0,
                'sort_order' => $sort++
            ]);
        }
    }

    public function upsertSetting($key, $value)
    {
        $exists = $this->db->where('setting_key', $key)->get('wa_settings')->row_array();
        $data = ['setting_value' => $value];
        if ($exists) {
            $this->db->where('setting_key', $key)->update('wa_settings', $data);
        } else {
            $data['setting_key'] = $key;
            $this->db->insert('wa_settings', $data);
        }
    }

    private function splitLines($text)
    {
        $lines = preg_split('/\r\n|\r|\n/', $text);
        $result = [];
        foreach ($lines as $line) {
            $value = trim((string) $line);
            if ($value !== '') {
                $result[] = $value;
            }
        }
        return array_values(array_unique($result));
    }
}
