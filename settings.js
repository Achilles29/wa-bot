const express = require('express');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const CONFIG_PATH = path.join(__dirname, 'config.json');
const PORT = process.env.WA_SETTINGS_PORT || 3001;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (e) {
    return null;
  }
}

app.get('/api/config', (req, res) => {
  const cfg = readConfig();
  if (!cfg) return res.status(500).json({ error: 'Failed read config' });
  res.json(cfg);
});

app.post('/api/config', (req, res) => {
  const data = req.body;
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2), 'utf8');
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

// restart PM2 process named wa-bot (requires permissions)
app.post('/api/restart', (req, res) => {
  exec('pm2 restart wa-bot', (err, stdout, stderr) => {
    if (err) return res.status(500).json({ error: String(err), stderr });
    return res.json({ ok: true, out: stdout });
  });
});

app.listen(PORT, () => {
  console.log(`⚙️ WA settings server listening on http://localhost:${PORT}`);
});
