<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Settings extends CI_Controller {

    public function __construct()
    {
        parent::__construct();
        $this->load->helper('url');
    }

    public function index()
    {
        $cfgFile = APPPATH . '../config.json';
        $configData = [];
        if (file_exists($cfgFile)) {
            $json = file_get_contents($cfgFile);
            $configData = json_decode($json, true) ?: [];
        }
        $data['config_json'] = json_encode($configData, JSON_PRETTY_PRINT);
        $this->load->view('settings_view', $data);
    }

}
