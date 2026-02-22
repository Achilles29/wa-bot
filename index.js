console.log('🚀 index.js dijalankan (Baileys)...');

const fs = require('fs');
const path = require('path');
const http = require('http');
const mysql = require('mysql2/promise');
const cron = require('node-cron');
const pino = require('pino');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');

const config = {
  db: {
    host: 'localhost',
    user: 'root',
    password: '29011989',
    database: 'namua',
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
  },
  admins: ['6285730012324', '6285231412324', '6285292961993', '6281548929293'],
  admins_raw: ['255675242426487', '139754075119826'], // isi jika WA mengirim ID non-nomor (contoh: '255675242426487')
  groups: {
    omzet_harian: 'CAFE PUSAT',
    omzet_harian_id: '120363147815009475@g.us',
    hod_namua: 'HOD NAMUA',
    hod_namua_id: '120363239042303962@g.us',
    superteam_namua: 'SUPERTEAM NAMUA',
    superteam_namua_id: '120363221130631505@g.us'
  },
  schedule: {
    daily_omzet: '0 10 * * *',
    reservasi_reminder: '00 07 * * *',
    timezone: 'Asia/Jakarta'
  },
  commands: {
    enabled: [],
    disabled: [],
    menu_aliases: ['!menu', '!help', '!list'],
    custom_help_text: ''
  }
};

function normalizeNumber(n) {
  const digits = String(n || '').replace(/\D+/g, '');
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

const ADMIN_IDS = new Set();
const ADMIN_RAW_IDS = new Set();
const LID_TO_NUMBER = new Map();
const db = mysql.createPool(config.db);
const SYNC_PORT = Number(process.env.WA_SYNC_PORT || 3070);
const SYNC_TOKEN = String(process.env.WA_SYNC_TOKEN || 'local-dev-token');
let currentSock = null;
let syncServerStarted = false;

async function ensureWaContactMapTable() {
  await db.query(
    `CREATE TABLE IF NOT EXISTS wa_contact_map (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      phone_number VARCHAR(30) NOT NULL,
      raw_id VARCHAR(100) NOT NULL,
      source VARCHAR(30) DEFAULT 'runtime',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_phone_raw (phone_number, raw_id),
      KEY idx_phone (phone_number),
      KEY idx_raw (raw_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  );
}

async function ensureWaPendingAdminsTable() {
  await db.query(
    `CREATE TABLE IF NOT EXISTS wa_pending_admins (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      phone_number VARCHAR(30) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_pending_phone (phone_number)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  );
}

async function saveContactMap(phoneNumber, rawId) {
  const phone = String(phoneNumber || '').trim();
  const raw = String(rawId || '').trim();
  if (!phone || !raw) return;
  if (!/^62\d{8,13}$/.test(phone)) return;
  try {
    await db.query(
      `INSERT INTO wa_contact_map (phone_number, raw_id, source)
       VALUES (?, ?, 'runtime')
       ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP, source = VALUES(source)`,
      [phone, raw]
    );
  } catch (err) {
    console.warn('⚠️ Gagal simpan mapping kontak:', err?.code || err?.message || err);
  }
}

async function syncContactMapFromCache() {
  let synced = 0;
  for (const [rawId, phone] of LID_TO_NUMBER.entries()) {
    await saveContactMap(phone, rawId);
    synced += 1;
  }
  return synced;
}

async function syncContactMapFromSock(sock) {
  if (sock?.contacts) {
    buildContactMapping(sock.contacts);
  }
  return syncContactMapFromCache();
}

function startInternalSyncServer() {
  if (syncServerStarted) return;

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      if (url.pathname !== '/internal/sync-contact-map') {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, message: 'Not found' }));
        return;
      }

      const token = String(url.searchParams.get('token') || '');
      if (token !== SYNC_TOKEN) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, message: 'Forbidden' }));
        return;
      }

      const count = await syncContactMapFromSock(currentSock);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, synced: count }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, message: String(err?.message || err) }));
    }
  });

  server.listen(SYNC_PORT, '127.0.0.1', () => {
    console.log(`🔄 Internal sync endpoint ready on 127.0.0.1:${SYNC_PORT}`);
  });

  syncServerStarted = true;
}

function refreshAdminSets() {
  ADMIN_IDS.clear();
  ADMIN_RAW_IDS.clear();
  (config.admins || []).forEach(n => ADMIN_IDS.add(normalizeNumber(n)));
  (config.admins_raw || []).forEach(v => ADMIN_RAW_IDS.add(String(v)));
}

async function loadRuntimeConfigFromDb() {
  try {
    const [adminRows] = await db.query(
      `SELECT admin_type, admin_value
       FROM wa_admins
       WHERE is_active = 1`
    );

    const admins = [];
    const adminsRaw = [];
    (adminRows || []).forEach(row => {
      const type = String(row.admin_type || '').toLowerCase();
      const value = String(row.admin_value || '').trim();
      if (!value) return;
      if (type === 'raw') adminsRaw.push(value);
      else admins.push(value);
    });
    config.admins = admins;
    config.admins_raw = adminsRaw;

    const [groupRows] = await db.query(
      `SELECT group_key, group_name, group_jid
       FROM wa_groups
       WHERE is_active = 1`
    );
    (groupRows || []).forEach(row => {
      const key = String(row.group_key || '');
      if (key === 'omzet_harian') {
        config.groups.omzet_harian = String(row.group_name || config.groups.omzet_harian);
        config.groups.omzet_harian_id = String(row.group_jid || config.groups.omzet_harian_id);
      } else if (key === 'hod_namua') {
        config.groups.hod_namua = String(row.group_name || config.groups.hod_namua);
        config.groups.hod_namua_id = String(row.group_jid || config.groups.hod_namua_id);
      } else if (key === 'superteam_namua') {
        config.groups.superteam_namua = String(row.group_name || config.groups.superteam_namua);
        config.groups.superteam_namua_id = String(row.group_jid || config.groups.superteam_namua_id);
      }
    });

    const [scheduleRows] = await db.query(
      `SELECT schedule_key, cron_expr, timezone
       FROM wa_schedules
       WHERE is_active = 1`
    );
    (scheduleRows || []).forEach(row => {
      const key = String(row.schedule_key || '');
      if (key === 'daily_omzet') {
        config.schedule.daily_omzet = String(row.cron_expr || config.schedule.daily_omzet);
      } else if (key === 'reservasi_reminder') {
        config.schedule.reservasi_reminder = String(row.cron_expr || config.schedule.reservasi_reminder);
      }
      if (row.timezone) {
        config.schedule.timezone = String(row.timezone);
      }
    });

    const [settingRows] = await db.query(
      `SELECT setting_key, setting_value
       FROM wa_settings
       WHERE setting_key IN ('timezone')`
    );
    (settingRows || []).forEach(row => {
      if (row.setting_key === 'timezone' && row.setting_value) {
        config.schedule.timezone = String(row.setting_value);
      }
    });

    const [mapRows] = await db.query(
      `SELECT phone_number, raw_id
       FROM wa_contact_map
       WHERE phone_number REGEXP '^62[0-9]{8,13}$'`
    );
    (mapRows || []).forEach(row => {
      const raw = String(row.raw_id || '').trim();
      const phone = String(row.phone_number || '').trim();
      if (raw && phone) {
        LID_TO_NUMBER.set(raw, phone);
      }
    });

    refreshAdminSets();
    console.log('✅ Config runtime dimuat dari database (wa_ tables).');
  } catch (err) {
    console.warn('⚠️ Gagal load config dari DB, pakai fallback hardcoded:', err?.code || err?.message || err);
    refreshAdminSets();
  }
}

async function refreshAdminsOnlyFromDb() {
  const [adminRows] = await db.query(
    `SELECT admin_type, admin_value
     FROM wa_admins
     WHERE is_active = 1`
  );
  const admins = [];
  const adminsRaw = [];
  (adminRows || []).forEach(row => {
    const type = String(row.admin_type || '').toLowerCase();
    const value = String(row.admin_value || '').trim();
    if (!value) return;
    if (type === 'raw') adminsRaw.push(value);
    else admins.push(value);
  });
  config.admins = admins;
  config.admins_raw = adminsRaw;
  refreshAdminSets();
}

async function maybeRefreshAdminsFromDb() {
  try {
    await refreshAdminsOnlyFromDb();
  } catch {}
}

async function autoBindPendingAdmin(rawBase) {
  const raw = String(rawBase || '').trim();
  if (!raw) return;
  if (LID_TO_NUMBER.has(raw)) return;

  try {
    const [rows] = await db.query(
      `SELECT id, phone_number
       FROM wa_pending_admins
       ORDER BY created_at ASC
       LIMIT 1`
    );
    if (!rows?.length) return;

    const pending = rows[0];
    const phone = String(pending.phone_number || '').trim();
    if (!phone) return;

    await saveContactMap(phone, raw);
    LID_TO_NUMBER.set(raw, phone);
    await db.query(`DELETE FROM wa_pending_admins WHERE id = ?`, [pending.id]);
    console.log('🔗 Auto-bind raw ke nomor admin:', raw, '->', phone);
  } catch {}
}

refreshAdminSets();

function getTextMessage(msg) {
  const m = msg.message || {};
  if (m.conversation) return m.conversation;
  if (m.extendedTextMessage?.text) return m.extendedTextMessage.text;
  if (m.imageMessage?.caption) return m.imageMessage.caption;
  if (m.videoMessage?.caption) return m.videoMessage.caption;
  return '';
}

function isLikelyPhoneNumber(n) {
  const digits = String(n || '');
  return /^62\d{8,13}$/.test(digits);
}

function normalizeJidToNumber(jid) {
  if (!jid) return '';
  const base = String(jid).split('@')[0];
  const noDevice = base.split(':')[0];
  return normalizeNumber(noDevice);
}

function addContactMapping(contact) {
  if (!contact) return;
  const contactId = contact.id || contact.jid || contact?.jid;
  const contactLid = contact.lid || (String(contactId || '').includes('@lid') ? contactId : null);
  const lidBase = contactLid ? String(contactLid).split('@')[0].split(':')[0] : '';
  const number = normalizeJidToNumber(contactId);
  if (lidBase && number && isLikelyPhoneNumber(number)) {
    LID_TO_NUMBER.set(lidBase, number);
    saveContactMap(number, lidBase).catch(() => {});
  }
}

function buildContactMapping(contacts) {
  Object.values(contacts || {}).forEach(addContactMapping);
}

function resolveNumberFromRaw(rawBase, sock) {
  if (!rawBase) return '';
  if (LID_TO_NUMBER.has(rawBase)) return LID_TO_NUMBER.get(rawBase);
  if (sock?.contacts) {
    buildContactMapping(sock.contacts);
  }
  return LID_TO_NUMBER.get(rawBase) || '';
}

function getSenderNumber(msg, sock) {
  const sender = msg.key?.participant || msg.key?.remoteJid || '';
  const base = String(sender).split('@')[0];
  const noDevice = base.split(':')[0];
  const normalized = normalizeNumber(noDevice);
  if (!isLikelyPhoneNumber(normalized)) {
    const mapped = resolveNumberFromRaw(noDevice, sock);
    if (mapped) return mapped;
  }
  return normalized;
}

function getSenderRaw(msg) {
  const sender = msg.key?.participant || msg.key?.remoteJid || '';
  return String(sender).split('@')[0];
}

function getSenderRawBase(msg) {
  const raw = getSenderRaw(msg);
  return String(raw).split(':')[0];
}

async function getMappedPhoneFromRaw(rawBase) {
  const key = String(rawBase || '').trim();
  if (!key) return '';

  if (LID_TO_NUMBER.has(key)) return LID_TO_NUMBER.get(key);

  try {
    const [rows] = await db.query(
      `SELECT phone_number
       FROM wa_contact_map
       WHERE raw_id = ?
       ORDER BY updated_at DESC
       LIMIT 1`,
      [key]
    );
    const mapped = rows?.[0]?.phone_number ? String(rows[0].phone_number) : '';
    if (mapped && isLikelyPhoneNumber(mapped)) {
      LID_TO_NUMBER.set(key, mapped);
      return mapped;
    }
  } catch {
    // ignore query failures and fallback to existing checks
  }

  return '';
}

async function isAdmin(msg, sock) {
  const normalized = getSenderNumber(msg, sock);
  const raw = getSenderRaw(msg);
  const rawBase = getSenderRawBase(msg);
  if (ADMIN_IDS.has(normalized) || ADMIN_RAW_IDS.has(raw) || ADMIN_RAW_IDS.has(rawBase)) {
    return true;
  }

  const mapped = await getMappedPhoneFromRaw(rawBase);
  if (mapped && ADMIN_IDS.has(normalizeNumber(mapped))) {
    return true;
  }

  return false;
}

function formatRupiah(n) {
  const num = Number(n || 0);
  return 'Rp ' + num.toLocaleString('id-ID');
}

function truncate(text, max = 30) {
  const str = String(text || '');
  if (str.length <= max) return str;
  return str.slice(0, Math.max(0, max - 1)) + '…';
}

function padRight(text, len) {
  const str = String(text || '');
  if (str.length >= len) return str;
  return str + ' '.repeat(len - str.length);
}

function padLeft(text, len) {
  const str = String(text || '');
  if (str.length >= len) return str;
  return ' '.repeat(len - str.length) + str;
}

function renderTable(headers, rows) {
  const headerLine = headers.map(h => padRight(h.label, h.width)).join(' ');
  const sepLine = headers.map(h => '-'.repeat(h.width)).join(' ');
  const bodyLines = rows.map(row =>
    headers.map(h => {
      const val = row[h.key] ?? '';
      return h.align === 'right' ? padLeft(val, h.width) : padRight(val, h.width);
    }).join(' ')
  );
  return ['```', headerLine, sepLine, ...bodyLines, '```'].join('\n');
}

function parseDateArg(arg) {
  const raw = String(arg || '').trim().toLowerCase();
  if (!raw || raw === 'hari ini' || raw === 'today' || raw === 'now') {
    return { type: 'today', label: 'hari ini' };
  }
  if (raw === 'kemarin' || raw === 'yesterday') {
    return { type: 'yesterday', label: 'kemarin' };
  }
  if (raw === 'besok' || raw === 'tomorrow') {
    return { type: 'tomorrow', label: 'besok' };
  }
  const m1 = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m1) {
    return { type: 'date', date: `${m1[1]}-${m1[2]}-${m1[3]}` };
  }
  const m2 = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m2) {
    const dd = String(m2[1]).padStart(2, '0');
    const mm = String(m2[2]).padStart(2, '0');
    const yyyy = m2[3];
    return { type: 'date', date: `${yyyy}-${mm}-${dd}` };
  }
  return { type: 'invalid', raw };
}

function buildDateWhere(column, parsed) {
  if (parsed.type === 'today') {
    return { sql: `${column} = CURDATE()`, params: [] };
  }
  if (parsed.type === 'yesterday') {
    return { sql: `${column} = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`, params: [] };
  }
  if (parsed.type === 'tomorrow') {
    return { sql: `${column} = DATE_ADD(CURDATE(), INTERVAL 1 DAY)`, params: [] };
  }
  if (parsed.type === 'date') {
    return { sql: `${column} = ?`, params: [parsed.date] };
  }
  return { sql: '1=0', params: [] };
}

function formatDateLabel(parsed) {
  if (parsed.type === 'today') return 'hari ini';
  if (parsed.type === 'yesterday') return 'kemarin';
  if (parsed.type === 'tomorrow') return 'besok';
  if (parsed.type === 'date') return parsed.date;
  return 'tanggal tidak valid';
}

function formatTime(dt) {
  if (!dt) return '-';
  const date = new Date(dt);
  if (Number.isNaN(date.getTime())) {
    const parts = String(dt).split(' ');
    return parts[1] ? parts[1].slice(0, 5) : String(dt);
  }
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

async function getOmzetByDate(parsed) {
  const where = buildDateWhere('tanggal', parsed);
  const [rows] = await db.query(
    `SELECT COALESCE(SUM(total_penjualan), 0) AS omzet, COUNT(*) AS transaksi
     FROM pr_transaksi
     WHERE ${where.sql}
       AND (status_pembayaran IS NULL OR status_pembayaran NOT IN ('BATAL','REFUND'))`,
    where.params
  );
  return rows[0] || { omzet: 0, transaksi: 0 };
}

async function resolveGroupJid(sock, groupName, groupId) {
  if (groupId && String(groupId).includes('@g.us')) return groupId;
  if (!groupName) return null;
  const groups = await sock.groupFetchAllParticipating();
  const entries = Object.values(groups || {});
  const target = entries.find(g => String(g.subject || '').toLowerCase() === String(groupName).toLowerCase());
  return target ? target.id : null;
}

const commandRegistry = [];
const keyMap = new Map();
const aliasMap = new Map();
const prefixAliases = [];

function registerCommand(def) {
  if (!def || !def.aliases || !def.handler) return;
  commandRegistry.push(def);
  if (def.key) {
    keyMap.set(String(def.key), def);
  }
  def.aliases.forEach(alias => {
    const normalized = String(alias).trim().toLowerCase();
    aliasMap.set(normalized, def);
    prefixAliases.push(normalized);
  });
}

function loadCommands() {
  const dir = path.join(__dirname, 'commands');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  const enabled = new Set((config.commands?.enabled || []).map(v => String(v).toLowerCase()));
  const disabled = new Set((config.commands?.disabled || []).map(v => String(v).toLowerCase()));
  commandRegistry.length = 0;
  keyMap.clear();
  aliasMap.clear();
  prefixAliases.length = 0;

  const getDefName = (def) => {
    if (!def) return '';
    if (def.name) return String(def.name).toLowerCase();
    const firstAlias = Array.isArray(def.aliases) ? def.aliases[0] : '';
    if (firstAlias) return String(firstAlias).replace(/^!+/, '').trim().toLowerCase();
    if (def.label) return String(def.label).trim().toLowerCase().replace(/\s+/g, '_');
    return '';
  };

  files.forEach(file => {
    delete require.cache[require.resolve(path.join(dir, file))];
    const mod = require(path.join(dir, file));
    const defs = Array.isArray(mod) ? mod : [mod];
    defs.forEach(def => {
      const defName = getDefName(def);
      if (defName && disabled.has(defName)) return;
      if (enabled.size > 0 && defName && !enabled.has(defName)) return;
      registerCommand(def);
    });
  });
}

function buildMenuText() {
  const customHelp = String(config.commands?.custom_help_text || '').trim();
  const lines = ['Daftar perintah:'];
  const menuItems = commandRegistry
    .filter(c => c.showInMenu !== false && c.key)
    .sort((a, b) => Number(a.key) - Number(b.key));
  menuItems.forEach(item => {
    lines.push(`${item.key}. ${item.label}`);
  });
  lines.push('Ketik nomor atau perintah langsung. Contoh: 1 kemarin');
  if (customHelp) {
    lines.push('');
    lines.push(customHelp);
  }
  return lines.join('\n');
}

function getMenuAliases() {
  const aliases = (config.commands?.menu_aliases || [])
    .map(v => String(v).trim().toLowerCase())
    .filter(Boolean);
  if (aliases.length) return aliases;
  return ['!help', '!menu', '!list'];
}

function findCommand(raw) {
  const trimmed = String(raw || '').trim();
  const lower = trimmed.toLowerCase();
  const numberMatch = lower.match(/^(\d+)(?:\s+(.*))?$/);
  if (numberMatch) {
    const def = keyMap.get(numberMatch[1]);
    if (def) {
      return { def, args: numberMatch[2] || '' };
    }
  }
  if (aliasMap.has(lower)) {
    return { def: aliasMap.get(lower), args: '' };
  }
  const prefix = prefixAliases.find(a => lower.startsWith(a + ' '));
  if (prefix) {
    const def = aliasMap.get(prefix);
    const args = trimmed.slice(prefix.length).trim();
    return { def, args };
  }
  return null;
}

async function handleCommand(sock, msg, body) {
  const raw = String(body || '').trim();
  const found = findCommand(raw);
  if (!found) {
    const menuAlias = getMenuAliases()[0] || '!menu';
    await sock.sendMessage(msg.key.remoteJid, { text: `Perintah tidak dikenali. Ketik ${menuAlias}` }, { quoted: msg });
    return;
  }
  const def = found.def;
  const args = found.args || '';
  const finalArgs = args || def.defaultArgs || '';
  const ctx = {
    db,
    config,
    sock,
    msg,
    formatRupiah,
    parseDateArg,
    buildDateWhere,
    formatDateLabel,
    formatTime,
    resolveGroupJid,
    getOmzetByDate,
    getSenderNumber,
    truncate,
    padRight,
    padLeft,
    renderTable
  };
  try {
    const reply = await def.handler(ctx, finalArgs);
    if (reply) {
      await sock.sendMessage(msg.key.remoteJid, { text: reply }, { quoted: msg });
    }
  } catch (err) {
    console.error('❌ Command error:', err);
    await sock.sendMessage(msg.key.remoteJid, { text: 'Terjadi error saat proses perintah.' }, { quoted: msg });
  }
}

let isStarting = false;
let reconnectTimer = null;
let absenTasks = [];
let reconnectDelayMs = 3000;

function stopAbsenTasks() {
  absenTasks.forEach(task => {
    try {
      task.stop();
    } catch {}
  });
  absenTasks = [];
}

function timeMinusMinutes(timeStr, minutes) {
  const [h, m] = String(timeStr || '').split(':').map(v => Number(v));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const total = h * 60 + m - minutes;
  const norm = (total + 24 * 60) % (24 * 60);
  const hh = Math.floor(norm / 60);
  const mm = norm % 60;
  return { hour: hh, minute: mm };
}

async function sendAbsenDaily(sock, groupId) {
  const today = parseDateArg('hari ini');
  const where = buildDateWhere('js.tanggal', today);
  const [rows] = await db.query(
    `SELECT js.tanggal, p.nama AS nama_pegawai, d.nama_divisi, s.kode_shift, s.nama_shift, s.jam_mulai
     FROM abs_jadwal_shift js
     LEFT JOIN abs_pegawai p ON p.id = js.pegawai_id
     LEFT JOIN abs_shift s ON s.id = js.shift_id
     LEFT JOIN abs_divisi d ON d.id = s.divisi_id
     WHERE ${where.sql}
     ORDER BY s.jam_mulai ASC, d.nama_divisi ASC, p.nama ASC`,
    where.params
  );

  const lines = [
    '⏰📣 Ini adalah pesan otomatis.',
    'Jangan lupa absen hari ini ya.',
    ''
  ];
  if (!rows.length) {
    lines.push('Tidak ada jadwal pegawai hari ini.');
    await sock.sendMessage(groupId, { text: lines.join('\n') });
    return;
  }

  const rowsData = rows.map((row, idx) => ({
    no: String(idx + 1),
    nama: truncate(row.nama_pegawai || '-', 18),
    divisi: truncate(row.nama_divisi || '-', 10),
    shift: truncate(row.nama_shift || row.kode_shift || 'SHIFT', 12),
    jam: row.jam_mulai ? String(row.jam_mulai).slice(0, 5) : '--:--'
  }));

  lines.push(renderTable(
    [
      { key: 'no', label: 'No', width: 3 },
      { key: 'nama', label: 'Nama', width: 18 },
      { key: 'divisi', label: 'Divisi', width: 10 },
      { key: 'shift', label: 'Shift', width: 12 },
      { key: 'jam', label: 'Jam', width: 5 }
    ],
    rowsData
  ));
  await sock.sendMessage(groupId, { text: lines.join('\n') });
}

async function sendAbsenShiftReminder(sock, groupId, shiftRow) {
  const today = parseDateArg('hari ini');
  const where = buildDateWhere('js.tanggal', today);
  const [rows] = await db.query(
    `SELECT p.nama AS nama_pegawai, d.nama_divisi, s.nama_shift, s.kode_shift, s.jam_mulai
     FROM abs_jadwal_shift js
     LEFT JOIN abs_pegawai p ON p.id = js.pegawai_id
     LEFT JOIN abs_shift s ON s.id = js.shift_id
     LEFT JOIN abs_divisi d ON d.id = s.divisi_id
     WHERE ${where.sql} AND js.shift_id = ?
     ORDER BY d.nama_divisi ASC, p.nama ASC`,
    [...where.params, shiftRow.id]
  );
  if (!rows.length) return;

  const jam = shiftRow.jam_mulai ? String(shiftRow.jam_mulai).slice(0, 5) : '--:--';
  const shiftName = shiftRow.nama_shift || shiftRow.kode_shift || 'SHIFT';
  const divisi = shiftRow.nama_divisi || '-';

  const lines = [
    '⏳📣 Reminder absen otomatis.',
    `15 menit lagi shift ${shiftName} (${divisi}) dimulai jam ${jam}.`,
    'Jangan lupa absen yaaaa.',
    ''
  ];

  const rowsData = rows.map((row, idx) => ({
    no: String(idx + 1),
    nama: truncate(row.nama_pegawai || '-', 20),
    divisi: truncate(row.nama_divisi || '-', 10)
  }));

  lines.push(renderTable(
    [
      { key: 'no', label: 'No', width: 3 },
      { key: 'nama', label: 'Nama', width: 20 },
      { key: 'divisi', label: 'Divisi', width: 10 }
    ],
    rowsData
  ));

  await sock.sendMessage(groupId, { text: lines.join('\n') });
}

async function scheduleAbsenReminders(sock) {
  stopAbsenTasks();
  const groupId = config.groups.superteam_namua_id || '120363221130631505@g.us';
  if (!groupId) return;

  // Daily 07:00 reminder
  absenTasks.push(
    cron.schedule('0 7 * * *', async () => {
      try {
        await sendAbsenDaily(sock, groupId);
      } catch (err) {
        console.error('❌ Gagal kirim reminder absen harian:', err);
      }
    }, { timezone: config.schedule.timezone || 'Asia/Jakarta' })
  );

  // Per-shift reminder (15 menit sebelum jam mulai)
  const [shiftRows] = await db.query(
    `SELECT s.id, s.nama_shift, s.kode_shift, s.jam_mulai, d.nama_divisi
     FROM abs_shift s
     LEFT JOIN abs_divisi d ON d.id = s.divisi_id`
  );
  shiftRows.forEach(shift => {
    const t = timeMinusMinutes(shift.jam_mulai, 15);
    if (!t) return;
    const cronExpr = `${t.minute} ${t.hour} * * *`;
    absenTasks.push(
      cron.schedule(cronExpr, async () => {
        try {
          await sendAbsenShiftReminder(sock, groupId, shift);
        } catch (err) {
          console.error('❌ Gagal kirim reminder absen shift:', err);
        }
      }, { timezone: config.schedule.timezone || 'Asia/Jakarta' })
    );
  });
}

async function sendDailyRequestToAdmins(sock) {
  const today = parseDateArg('hari ini');
  const where = buildDateWhere('x.tanggal', today);
  const label = formatDateLabel(today);

  const [purchaseBarRows] = await db.query(
    `SELECT x.nama_barang, x.nama_bahan_baku, x.merk, x.kuantitas, x.total_harga, x.status
     FROM bl_purchase_bar x
     WHERE ${where.sql}
     ORDER BY x.total_harga DESC, x.created_at ASC`,
    where.params
  );
  const [purchaseKitchenRows] = await db.query(
    `SELECT x.nama_barang, x.nama_bahan_baku, x.merk, x.kuantitas, x.total_harga, x.status
     FROM bl_purchase_kitchen x
     WHERE ${where.sql}
     ORDER BY x.total_harga DESC, x.created_at ASC`,
    where.params
  );
  const [storeBarRows] = await db.query(
    `SELECT b.nama_barang, p.merk, x.kuantitas, (x.kuantitas * p.harga_satuan) AS subtotal, x.status
     FROM bl_store_request_bar x
     LEFT JOIN bl_db_purchase p ON p.id = x.bl_db_purchase_id
     LEFT JOIN bl_db_belanja b ON b.id = p.bl_db_belanja_id
     WHERE ${where.sql}
     ORDER BY subtotal DESC, x.created_at ASC`,
    where.params
  );
  const [storeKitchenRows] = await db.query(
    `SELECT b.nama_barang, p.merk, x.kuantitas, (x.kuantitas * p.harga_satuan) AS subtotal, x.status
     FROM bl_store_request_kitchen x
     LEFT JOIN bl_db_purchase p ON p.id = x.bl_db_purchase_id
     LEFT JOIN bl_db_belanja b ON b.id = p.bl_db_belanja_id
     WHERE ${where.sql}
     ORDER BY subtotal DESC, x.created_at ASC`,
    where.params
  );

  const buildSection = (title, rows, isStore = false) => {
    const lines = [title];
    if (!rows.length) {
      lines.push('Tidak ada data.');
      return lines.join('\n');
    }
    const tableRows = rows.map((row, idx) => {
      const nama = row.nama_barang || row.nama_bahan_baku || '-';
      const merk = row.merk ? ` ${row.merk}` : '';
      return {
        no: String(idx + 1),
        item: truncate(`${nama}${merk}`, 26),
        qty: String(row.kuantitas ?? '-'),
        total: formatRupiah(isStore ? (row.subtotal || 0) : (row.total_harga || 0)),
        status: row.status ? String(row.status).toUpperCase() : '-'
      };
    });
    lines.push(renderTable(
      [
        { key: 'no', label: 'No', width: 3 },
        { key: 'item', label: 'Item', width: 28 },
        { key: 'qty', label: 'Qty', width: 4, align: 'right' },
        { key: 'total', label: 'Total', width: 13, align: 'right' },
        { key: 'status', label: 'Status', width: 9 }
      ],
      tableRows
    ));
    return lines.join('\n');
  };

  const message = [
    '⏰📣 Ini adalah pesan otomatis.',
    `Rincian request divisi (${label})`,
    '',
    buildSection('Purchase BAR', purchaseBarRows, false),
    '',
    buildSection('Purchase KITCHEN', purchaseKitchenRows, false),
    '',
    buildSection('Store BAR', storeBarRows, true),
    '',
    buildSection('Store KITCHEN', storeKitchenRows, true)
  ].join('\n');

  for (const admin of ADMIN_IDS) {
    const jid = `${admin}@c.us`;
    await sock.sendMessage(jid, { text: message });
  }
}

async function start() {
  if (isStarting) return;
  isStarting = true;
  startInternalSyncServer();
  await ensureWaContactMapTable();
  await ensureWaPendingAdminsTable();
  await loadRuntimeConfigFromDb();
  loadCommands();
  const { state, saveCreds } = await useMultiFileAuthState('./auth_info');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' })
  });

  currentSock = sock;

  sock.ev.on('creds.update', saveCreds);
  buildContactMapping(sock.contacts);
  sock.ev.on('contacts.update', updates => {
    (updates || []).forEach(addContactMapping);
  });

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('📱 Scan QR ini dengan WA HP');
      require('qrcode-terminal').generate(qr, { small: true });
    }
    if (connection === 'open') {
      console.log('✅ WA Bot siap & sudah login (Baileys)');
      syncContactMapFromSock(sock).then(count => {
        console.log('🔄 Sync contact map selesai. Rows:', count);
      }).catch(() => {});
      isStarting = false;
      reconnectDelayMs = 3000;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (config.schedule?.daily_omzet) {
        cron.schedule(config.schedule.daily_omzet, async () => {
          try {
            const groupName = config.groups.omzet_harian;
            const groupId = config.groups.omzet_harian_id;
            const groupJid = await resolveGroupJid(sock, groupName, groupId);
            if (!groupJid) return;
            const data = await getOmzetByDate(parseDateArg('hari ini'));
            const text = `Omzet hari ini: ${formatRupiah(data.omzet)}\nTransaksi: ${data.transaksi}`;
            await sock.sendMessage(groupJid, { text });
            console.log('✅ Omzet harian terkirim ke grup', groupName || groupJid);
          } catch (err) {
            console.error('❌ Gagal kirim omzet harian:', err);
          }
        }, { timezone: config.schedule.timezone || 'Asia/Jakarta' });
      }

      if (config.schedule?.reservasi_reminder) {
        cron.schedule(config.schedule.reservasi_reminder, async () => {
          try {
            const groupId = config.groups.superteam_namua_id || '120363221130631505@g.us';
            if (!groupId) return;
            const today = parseDateArg('hari ini');
            const tomorrow = parseDateArg('besok');

            const whereToday = buildDateWhere('r.tanggal', today);
            const whereTomorrow = buildDateWhere('r.tanggal', tomorrow);
            const baseSelect = `
              SELECT r.id, r.kode_reservasi, r.nama_customer, r.no_hp, r.tanggal, r.jam, r.jumlah_orang,
                     r.dp_amount, r.total_bayar, r.status, r.catatan
              FROM pr_reservasi r
              WHERE %WHERE%
              ORDER BY r.jam ASC, r.id ASC`;

            const [todayRows] = await db.query(
              baseSelect.replace('%WHERE%', whereToday.sql),
              whereToday.params
            );

            const [tomorrowRows] = await db.query(
              baseSelect.replace('%WHERE%', whereTomorrow.sql),
              whereTomorrow.params
            );

            const lines = ['⚡📣 Ini adalah pesan otomatis.', ''];
            const buildSection = async (title, rows) => {
              lines.push(title);
              if (!rows.length) {
                lines.push('Tidak ada reservasi.');
                return;
              }
              const header = [
                { key: 'no', label: 'No', width: 3 },
                { key: 'kode', label: 'Kode', width: 10 },
                { key: 'nama', label: 'Nama', width: 18 },
                { key: 'jam', label: 'Jam', width: 5 },
                { key: 'tamu', label: 'Tamu', width: 4, align: 'right' },
                { key: 'dp', label: 'DP', width: 11, align: 'right' },
                { key: 'total', label: 'Total', width: 11, align: 'right' },
                { key: 'status', label: 'Status', width: 8 }
              ];
              const rowsData = rows.map((row, idx) => ({
                no: String(idx + 1),
                kode: row.kode_reservasi || `RSV-${row.id}`,
                nama: truncate(row.nama_customer || '-', 18),
                jam: row.jam ? String(row.jam).slice(0, 5) : '--:--',
                tamu: String(row.jumlah_orang ?? '-'),
                dp: formatRupiah(row.dp_amount || 0),
                total: formatRupiah(row.total_bayar || 0),
                status: row.status ? String(row.status).toUpperCase() : '-'
              }));
              lines.push(renderTable(header, rowsData));

              for (const row of rows) {
                const [detailRows] = await db.query(
                  `SELECT rd.id, rd.qty, rd.harga, rd.catatan, rd.is_paket, rd.pr_produk_paket_id,
                          p.nama_produk, pp.nama_paket
                   FROM pr_reservasi_detail rd
                   LEFT JOIN pr_produk p ON p.id = rd.produk_id
                   LEFT JOIN pr_produk_paket pp ON pp.id = rd.pr_produk_paket_id
                   WHERE rd.reservasi_id = ?
                   ORDER BY rd.id ASC`,
                  [row.id]
                );

                const detailIds = detailRows.map(r => r.id);
                let extraMap = new Map();
                if (detailIds.length) {
                  const [extraRows] = await db.query(
                    `SELECT re.reservasi_detail_id, re.jumlah, re.harga, re.subtotal, e.nama_extra
                     FROM pr_reservasi_detail_extra re
                     LEFT JOIN pr_produk_extra e ON e.id = re.pr_produk_extra_id
                     WHERE re.reservasi_detail_id IN (${detailIds.map(() => '?').join(',')})
                     ORDER BY re.reservasi_detail_id ASC, re.id ASC`,
                    detailIds
                  );
                  extraRows.forEach(ex => {
                    const list = extraMap.get(ex.reservasi_detail_id) || [];
                    list.push(ex);
                    extraMap.set(ex.reservasi_detail_id, list);
                  });
                }

                lines.push(`• ${row.kode_reservasi || `RSV-${row.id}`} | ${row.nama_customer || '-'}`);
                if (row.catatan) lines.push(`  Catatan: ${row.catatan}`);
                if (!detailRows.length) {
                  lines.push('  (tidak ada item)');
                  continue;
                }
                detailRows.forEach((d, i) => {
                  const isPaket = Number(d.is_paket) === 1;
                  const namaItem = isPaket ? (d.nama_paket || 'Paket') : (d.nama_produk || 'Produk');
                  const qty = d.qty ?? '-';
                  const harga = formatRupiah(d.harga || 0);
                  lines.push(`  - ${i + 1}. ${truncate(namaItem, 28)} | Qty ${qty} | ${harga}`);
                  if (d.catatan) lines.push(`    Catatan: ${d.catatan}`);
                  const extras = extraMap.get(d.id) || [];
                  extras.forEach(ex => {
                    const ename = ex.nama_extra || 'Extra';
                    const eqty = ex.jumlah ?? '-';
                    const etotal = formatRupiah(ex.subtotal || (ex.harga || 0) * (ex.jumlah || 1));
                    lines.push(`    + ${truncate(ename, 24)} | Qty ${eqty} | ${etotal}`);
                  });
                });
              }
            };

            await buildSection('📅 Reservasi Hari Ini', todayRows);
            lines.push('');
            await buildSection('📅 Reservasi Besok', tomorrowRows);

            await sock.sendMessage(groupId, { text: lines.join('\n') });
            console.log('✅ Reminder reservasi terkirim ke grup', groupId);
          } catch (err) {
            console.error('❌ Gagal kirim reminder reservasi:', err);
          }
        }, { timezone: config.schedule.timezone || 'Asia/Jakarta' });
      }

      scheduleAbsenReminders(sock).catch(err => {
        console.error('❌ Gagal setup reminder absen:', err);
      });

      // Request divisi ke admin jam 04:00 setiap hari
      cron.schedule('0 4 * * *', async () => {
        try {
          await sendDailyRequestToAdmins(sock);
          console.log('✅ Request divisi terkirim ke admin (04:00).');
        } catch (err) {
          console.error('❌ Gagal kirim request divisi ke admin:', err);
        }
      }, { timezone: config.schedule.timezone || 'Asia/Jakarta' });
    } else if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      if (statusCode === 440) {
        reconnectDelayMs = Math.max(reconnectDelayMs, 60000);
      } else {
        reconnectDelayMs = Math.min(reconnectDelayMs * 2, 120000);
      }
      console.log('⚠️ WA disconnected:', statusCode, 'reconnect:', shouldReconnect, 'delay:', reconnectDelayMs, 'ms');
      isStarting = false;
      if (shouldReconnect && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          start();
        }, reconnectDelayMs);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages?.[0];
    if (!msg || !msg.message) return;
    if (msg.key?.fromMe) return;
    const text = getTextMessage(msg).trim();
    const isNumberCmd = /^\d+/.test(text);
    if (!text.startsWith('!') && !isNumberCmd) return;
    const senderNum = getSenderNumber(msg, sock);
    const senderRaw = getSenderRaw(msg);
    const senderRawBase = getSenderRawBase(msg);
    saveContactMap(senderNum, senderRawBase).catch(() => {});
    await maybeRefreshAdminsFromDb();
    await autoBindPendingAdmin(senderRawBase);
    if (!(await isAdmin(msg, sock))) {
      const lower = text.toLowerCase();
      if (lower === '!whoami') {
        await sock.sendMessage(
          msg.key.remoteJid,
          { text: `ID pengirim:\n- normalized: ${senderNum}\n- raw: ${senderRaw}\n- raw_base: ${senderRawBase}` },
          { quoted: msg }
        );
        return;
      }
      await sock.sendMessage(
        msg.key.remoteJid,
        { text: `Akses ditolak. Perintah hanya untuk admin.\nID kamu: ${senderNum}\nRaw: ${senderRaw}` },
        { quoted: msg }
      );
      return;
    }
    if (getMenuAliases().includes(text.toLowerCase())) {
      await sock.sendMessage(msg.key.remoteJid, { text: buildMenuText() }, { quoted: msg });
      return;
    }
    await handleCommand(sock, msg, text);
  });
}

start().catch(err => {
  console.error('❌ Start error:', err);
});
