<?php
/**
 * Minimal CodeIgniter 3 front controller wrapper for `ci/` folder.
 *
 * NOTE: This is a lightweight stub. You must download the official
 * CodeIgniter 3 `system` folder and place it into `ci/system` for the
 * framework to work.
 */

$system_path = __DIR__ . '/system';
$application_folder = __DIR__ . '/application';

if (!is_dir($system_path)) {
    header('Content-Type: text/plain; charset=utf-8', true, 500);
    echo "CodeIgniter system folder not found.\n";
    echo "Please download CodeIgniter 3 and extract the 'system' folder into: ".realpath(__DIR__)."/system\n";
    exit(1);
}

define('BASEPATH', rtrim($system_path, '/\\').DIRECTORY_SEPARATOR);
define('APPPATH', rtrim($application_folder, '/\\').DIRECTORY_SEPARATOR);

// Load the CodeIgniter bootstrap
require_once BASEPATH.'core/CodeIgniter.php';
