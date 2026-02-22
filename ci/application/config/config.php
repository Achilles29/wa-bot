<?php
defined('BASEPATH') OR exit('No direct script access allowed');

// $config['base_url'] should be set to the public URL that points to this CI app.
// Adjust as needed after deploy.
$config['base_url'] = '';

$config['index_page'] = 'index.php';
$config['uri_protocol'] = 'REQUEST_URI';
$config['language'] = 'english';
$config['charset'] = 'UTF-8';
$config['enable_hooks'] = FALSE;
$config['subclass_prefix'] = 'MY_';
$config['permitted_uri_chars'] = 'a-z 0-9~%.:_\-';

$config['csrf_protection'] = FALSE;

// sessions, encryption, etc. keep defaults for now

?>