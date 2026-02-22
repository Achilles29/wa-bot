<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Wabot extends CI_Controller {

    private $defaults = [];

    public function __construct()
    {
        parent::__construct();
        $this->load->helper('url');
        $this->load->database();
        $this->load->model('Wabot_model');

        $this->defaults = [
            'db' => [
                'host' => (string) ($this->db->hostname ?? 'localhost'),
                'user' => (string) ($this->db->username ?? ''),
                'password' => '',
                'database' => (string) ($this->db->database ?? 'namua'),
                'waitForConnections' => true,
                'connectionLimit' => 5,
                'queueLimit' => 0
            ],
            'admins' => [],
            'admins_raw' => [],
            'groups' => [
                'omzet_harian' => '',
                'omzet_harian_id' => '',
                'hod_namua' => '',
                'hod_namua_id' => '',
                'superteam_namua' => '',
                'superteam_namua_id' => ''
            ],
            'schedule' => [
                'daily_omzet' => '0 10 * * *',
                'reservasi_reminder' => '00 07 * * *',
                'timezone' => 'Asia/Jakarta'
            ],
            'commands' => [
                'enabled' => [],
                'disabled' => [],
                'menu_aliases' => ['!menu', '!help', '!list'],
                'custom_help_text' => ''
            ],
            'notes' => ''
        ];

        $this->Wabot_model->ensureTables();
        $this->Wabot_model->seedDefaultsIfEmpty($this->defaults);
    }

    public function index()
    {
        return $this->dashboard();
    }

    public function dashboard()
    {
        $config = $this->loadConfig();
        $summary = [
            'admin_count' => count($config['admins']),
            'admin_raw_count' => count($config['admins_raw']),
            'group_count' => count(array_filter($config['groups'])),
            'timezone' => $config['schedule']['timezone'],
            'daily_omzet' => $config['schedule']['daily_omzet'],
            'reservasi_reminder' => $config['schedule']['reservasi_reminder']
        ];
        $this->render('wabot/dashboard', [
            'title' => 'Dashboard',
            'active_menu' => 'dashboard',
            'summary' => $summary,
            'config' => $config
        ]);
    }

    public function admin()
    {
        $config = $this->loadConfig();
        $flash = ['message' => '', 'error' => ''];

        if (strtoupper($this->input->method()) === 'POST') {
            $action = (string) $this->input->post('action', true);
            if ($action === 'delete_admin') {
                $adminId = (int) $this->input->post('admin_id', true);
                if ($adminId > 0 && $this->Wabot_model->deleteAdmin($adminId)) {
                    $flash['message'] = 'Admin berhasil dihapus.';
                } else {
                    $flash['error'] = 'Gagal menghapus admin.';
                }
            } elseif ($action === 'sync_mapping') {
                $syncResult = $this->triggerBotMappingSync();
                if ($syncResult['ok']) {
                    $flash['message'] = 'Sync mapping berhasil. Jumlah data tersinkron: ' . (int) $syncResult['synced'];
                } else {
                    $flash['error'] = 'Sync mapping gagal: ' . $syncResult['message'];
                }
            } else {
                $phoneInput = (string) $this->input->post('phone_number', true);
                $rawInput = trim((string) $this->input->post('raw_id', true));
                $rawResolved = $rawInput !== '' ? $rawInput : $this->Wabot_model->findRawIdByPhone($phoneInput);

                if ($rawResolved === '') {
                    if ($this->Wabot_model->addAdminNumber($phoneInput)) {
                        $this->Wabot_model->queuePendingAdminPhone($phoneInput);
                        $flash['message'] = 'Raw ID belum ketemu, admin disimpan sebagai nomor HP terlebih dahulu. Bot tetap bisa mengenali nomor ini.';
                    } else {
                        $flash['error'] = 'Gagal menambahkan admin dari nomor HP.';
                    }
                } else {
                    if ($this->Wabot_model->addAdminRaw($rawResolved)) {
                        $flash['message'] = 'Admin raw ID berhasil ditambahkan.';
                    } else {
                        $flash['error'] = 'Gagal menambahkan admin raw ID.';
                    }
                }
            }
            $config = $this->loadConfig();
        }

        $adminsTable = $this->Wabot_model->getAdminsTable();
        $this->render('wabot/admin', [
            'title' => 'Pengaturan Admin',
            'active_menu' => 'admin',
            'message' => $flash['message'],
            'error' => $flash['error'],
            'config' => $config,
            'admins_table' => $adminsTable
        ]);
    }

    public function lookup_raw_id()
    {
        $phone = (string) $this->input->get('phone', true);
        $rawId = $this->Wabot_model->findRawIdByPhone($phone);

        $this->output->set_content_type('application/json');
        if ($rawId === '') {
            $this->output->set_output(json_encode([
                'ok' => false,
                'raw_id' => '',
                'message' => 'Raw ID belum tersedia untuk nomor ini.'
            ]));
            return;
        }

        $this->output->set_output(json_encode([
            'ok' => true,
            'raw_id' => $rawId,
            'message' => 'Raw ID ditemukan.'
        ]));
    }

    public function groups()
    {
        $config = $this->loadConfig();
        $flash = $this->handleSave('groups', $config);
        $this->render('wabot/groups', [
            'title' => 'Pengaturan Grup',
            'active_menu' => 'groups',
            'message' => $flash['message'],
            'error' => $flash['error'],
            'config' => $config
        ]);
    }

    public function commands()
    {
        $config = $this->loadConfig();
        $flash = $this->handleSave('commands', $config);
        $this->render('wabot/commands', [
            'title' => 'Pengaturan Command',
            'active_menu' => 'commands',
            'message' => $flash['message'],
            'error' => $flash['error'],
            'config' => $config
        ]);
    }

    public function schedule()
    {
        $config = $this->loadConfig();
        $flash = $this->handleSave('schedule', $config);
        $this->render('wabot/schedule', [
            'title' => 'Pengaturan Jadwal',
            'active_menu' => 'schedule',
            'message' => $flash['message'],
            'error' => $flash['error'],
            'config' => $config
        ]);
    }

    public function others()
    {
        $config = $this->loadConfig();
        $flash = $this->handleSave('others', $config);
        $this->render('wabot/others', [
            'title' => 'Pengaturan Lainnya',
            'active_menu' => 'others',
            'message' => $flash['message'],
            'error' => $flash['error'],
            'config' => $config
        ]);
    }

    private function render($contentView, $data = [])
    {
        $data['content_view'] = $contentView;
        $this->load->view('layouts/wabot_main', $data);
    }

    private function handleSave($section, &$config)
    {
        if (strtoupper($this->input->method()) !== 'POST') {
            return ['message' => '', 'error' => ''];
        }

        $this->applyPostBySection($section);
        $config = $this->loadConfig();
        return ['message' => 'Pengaturan berhasil disimpan ke database (prefix wa_)', 'error' => ''];
    }

    private function applyPostBySection($section)
    {
        switch ($section) {
            case 'admin':
                $admins = $this->splitLines((string) $this->input->post('admins', false));
                $adminsRaw = $this->splitLines((string) $this->input->post('admins_raw', false));
                $this->Wabot_model->replaceAdmins($admins, $adminsRaw);
                break;

            case 'groups':
                $this->Wabot_model->upsertGroup(
                    'omzet_harian',
                    (string) $this->input->post('group_omzet_harian', true),
                    (string) $this->input->post('group_omzet_harian_id', true)
                );
                $this->Wabot_model->upsertGroup(
                    'hod_namua',
                    (string) $this->input->post('group_hod_namua', true),
                    (string) $this->input->post('group_hod_namua_id', true)
                );
                $this->Wabot_model->upsertGroup(
                    'superteam_namua',
                    (string) $this->input->post('group_superteam_namua', true),
                    (string) $this->input->post('group_superteam_namua_id', true)
                );
                break;

            case 'commands':
                $enabled = $this->splitLines((string) $this->input->post('commands_enabled', false));
                $disabled = $this->splitLines((string) $this->input->post('commands_disabled', false));
                $menuAliases = $this->splitLines((string) $this->input->post('commands_menu_aliases', false));
                $customHelp = (string) $this->input->post('commands_custom_help_text', false);

                $enabledUnique = array_values(array_unique($enabled));
                $disabledUnique = array_values(array_unique(array_diff($disabled, $enabledUnique)));

                $this->Wabot_model->replaceCommands($enabledUnique, $disabledUnique);
                $this->Wabot_model->upsertSetting('menu_aliases', implode("\n", $menuAliases));
                $this->Wabot_model->upsertSetting('custom_help_text', $customHelp);
                break;

            case 'schedule':
                $dailyOmzet = (string) $this->input->post('schedule_daily_omzet', true);
                $reservasiReminder = (string) $this->input->post('schedule_reservasi_reminder', true);
                $timezone = (string) $this->input->post('schedule_timezone', true);

                $this->Wabot_model->upsertSchedule('daily_omzet', $dailyOmzet, $timezone);
                $this->Wabot_model->upsertSchedule('reservasi_reminder', $reservasiReminder, $timezone);
                $this->Wabot_model->upsertSetting('timezone', $timezone);
                break;

            case 'others':
                $notes = (string) $this->input->post('notes', false);
                $this->Wabot_model->upsertSetting('notes', $notes);
                break;
        }
    }

    private function loadConfig()
    {
        return $this->Wabot_model->getConfigFromDb($this->defaults);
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

    private function triggerBotMappingSync()
    {
        $port = (int) getenv('WA_SYNC_PORT');
        if ($port <= 0) $port = 3070;
        $token = getenv('WA_SYNC_TOKEN');
        if (!$token) $token = 'local-dev-token';

        $url = 'http://127.0.0.1:' . $port . '/internal/sync-contact-map?token=' . rawurlencode($token);

        $raw = '';
        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 3);
            curl_setopt($ch, CURLOPT_TIMEOUT, 8);
            $raw = curl_exec($ch);
            $err = curl_error($ch);
            $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if ($raw === false) {
                return ['ok' => false, 'message' => $err ?: 'Tidak bisa menghubungi service bot'];
            }
            if ($status >= 400) {
                return ['ok' => false, 'message' => 'HTTP ' . $status];
            }
        } else {
            $ctx = stream_context_create(['http' => ['timeout' => 8]]);
            $raw = @file_get_contents($url, false, $ctx);
            if ($raw === false) {
                return ['ok' => false, 'message' => 'Tidak bisa menghubungi service bot (curl/fopen)'];
            }
        }

        $json = json_decode($raw, true);
        if (!is_array($json) || empty($json['ok'])) {
            return ['ok' => false, 'message' => is_array($json) ? ($json['message'] ?? 'Unknown error') : 'Invalid response'];
        }

        return ['ok' => true, 'synced' => (int) ($json['synced'] ?? 0)];
    }
}
