<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>WA Bot - Settings (CI3)</title>
  <style>body{font-family:system-ui,Arial;margin:20px}textarea{width:100%;height:400px;font-family:monospace}</style>
</head>
<body>
  <h1>WA Bot Settings (CI3)</h1>
  <p>This is a CI3 view scaffolding. The real UI uses the Node settings server; this page shows the `config.json` for convenience.</p>
  <form method="post" action="<?php echo site_url('settings/save'); ?>">
    <textarea name="cfg"><?php echo htmlspecialchars($config_json); ?></textarea>
    <div style="margin-top:8px">
      <button type="submit">Save (CI)</button>
    </div>
  </form>
</body>
</html>
