CodeIgniter 3 scaffold for WA-bot front-end

What I created:
- `ci/index.php` : front controller stub that expects `ci/system` and `ci/application`.
- `ci/application/` : minimal `config`, `routes`, `controllers/Settings.php` and a view.

What you must do to complete installation:
1. Download CodeIgniter 3 (https://codeigniter.com/download) and extract the `system` folder into `ci/system`.
2. Ensure PHP (>=7.2) and webserver (Apache/Nginx) are installed and configured.
3. Point your webserver document root to `.../wa-bot/ci` or access via `http://yourserver/wa-bot/ci/index.php`.
4. Adjust `application/config/config.php` -> `$config['base_url']` to your site URL.

Notes:
- I did not overwrite your Node bot files. This CI app lives in `ci/` subfolder so both can co-exist.
- Later we can replace the simple Node settings UI with pages served by this CI app, or keep the Node settings server and call it from CI.
