<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo htmlspecialchars($title ?? 'WA Bot Settings'); ?></title>
    <style>
        :root {
            --bg: #f3f5f9;
            --card: #ffffff;
            --line: #e3e8ef;
            --text: #1f2937;
            --muted: #64748b;
            --primary: #1d4ed8;
            --primary-soft: #e8efff;
            --danger: #b91c1c;
            --danger-soft: #fee2e2;
            --success: #166534;
            --success-soft: #dcfce7;
        }
        * { box-sizing: border-box; }
        body { margin: 0; background: var(--bg); color: var(--text); font-family: Inter, Arial, sans-serif; }
        .app { display: flex; min-height: 100vh; }
        .sidebar {
            width: 260px;
            background: #0f172a;
            color: #e2e8f0;
            padding: 20px 14px;
            position: sticky;
            top: 0;
            height: 100vh;
        }
        .brand { font-weight: 700; font-size: 18px; margin: 4px 10px 18px; }
        .brand small { display: block; margin-top: 4px; color: #94a3b8; font-weight: 400; font-size: 12px; }
        .menu a {
            display: block;
            color: #cbd5e1;
            text-decoration: none;
            padding: 10px 12px;
            border-radius: 8px;
            margin-bottom: 6px;
            font-size: 14px;
        }
        .menu a:hover { background: #1e293b; color: #fff; }
        .menu a.active { background: #1d4ed8; color: #fff; }
        .main { flex: 1; padding: 24px; }
        .topbar { margin-bottom: 16px; }
        .topbar h1 { margin: 0; font-size: 24px; }
        .topbar p { margin: 6px 0 0; color: var(--muted); }
        .alert { border-radius: 10px; padding: 10px 12px; margin-bottom: 14px; font-size: 14px; }
        .alert-ok { background: var(--success-soft); color: var(--success); border: 1px solid #bbf7d0; }
        .alert-err { background: var(--danger-soft); color: var(--danger); border: 1px solid #fecaca; }
        .card {
            background: var(--card);
            border: 1px solid var(--line);
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 14px;
        }
        .card h3 { margin: 0 0 12px; font-size: 18px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
        label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
        input, textarea {
            width: 100%;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 10px 12px;
            font-size: 14px;
            margin-bottom: 10px;
            background: #fff;
        }
        textarea { min-height: 110px; }
        .hint { font-size: 12px; color: var(--muted); margin: -2px 0 10px; }
        .actions { display: flex; gap: 8px; }
        button {
            border: 0;
            border-radius: 8px;
            background: var(--primary);
            color: #fff;
            padding: 10px 14px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
        }
        button:hover { opacity: 0.95; }
        .kpi {
            padding: 14px;
            border: 1px solid var(--line);
            border-radius: 10px;
            background: #fff;
        }
        .kpi .label { color: var(--muted); font-size: 12px; margin-bottom: 6px; }
        .kpi .val { font-weight: 700; font-size: 20px; }
        @media (max-width: 900px) {
            .app { display: block; }
            .sidebar { width: 100%; height: auto; position: relative; }
            .main { padding: 16px; }
        }
    </style>
</head>
<body>
<div class="app">
    <aside class="sidebar">
        <div class="brand">
            WA Bot Panel
            <small>CodeIgniter 3</small>
        </div>
        <nav class="menu">
            <a class="<?php echo ($active_menu === 'dashboard') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/dashboard'); ?>">Dashboard</a>
            <a class="<?php echo ($active_menu === 'admin') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/admin'); ?>">Admin</a>
            <a class="<?php echo ($active_menu === 'groups') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/groups'); ?>">Grup</a>
            <a class="<?php echo ($active_menu === 'commands') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/commands'); ?>">Command</a>
            <a class="<?php echo ($active_menu === 'schedule') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/schedule'); ?>">Jadwal</a>
            <a class="<?php echo ($active_menu === 'others') ? 'active' : ''; ?>" href="<?php echo site_url('wabot/others'); ?>">Lainnya</a>
        </nav>
    </aside>

    <main class="main">
        <div class="topbar">
            <h1><?php echo htmlspecialchars($title ?? 'WA Bot Settings'); ?></h1>
            <p>Kelola konfigurasi bot berdasarkan kategori dari satu panel.</p>
        </div>

        <?php if (!empty($message)): ?>
            <div class="alert alert-ok"><?php echo htmlspecialchars($message); ?></div>
        <?php endif; ?>
        <?php if (!empty($error)): ?>
            <div class="alert alert-err"><?php echo htmlspecialchars($error); ?></div>
        <?php endif; ?>

        <?php $this->load->view($content_view); ?>
    </main>
</div>
</body>
</html>
