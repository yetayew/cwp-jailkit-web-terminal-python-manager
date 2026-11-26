<?php
class PythonHandler {

    public $mod_vars = [];

    private $view;
    private $js_dir;

    public function __construct() {
        // Paths relative to this handler
        $this->view   = __DIR__ . '/views/';
        $this->js_dir = __DIR__ . '/js/';

        $this->mod_vars['python_installed']  = $this->check_python_installed();
        $this->mod_vars['pip_installed']     = $this->check_pip_installed();
        $this->mod_vars['pyenv_installed'] = $this->check_pyenv_installed() ? true : false;

        // UI / defaults
        $this->mod_vars['python_installing'] = false;
        $this->mod_vars['pyenv_installing'] = false;
        $this->mod_vars['apps_count']        = 0;
        $this->mod_vars['apps_map']          = [];
        $config_file = '/usr/local/cwpsrv/htdocs/resources/admin/include/modules/python/user_config.json';

        $this->mod_vars['usr_config'] = [];

        if (file_exists($config_file)) {
            $this->mod_vars['usr_config'] =
                json_decode(file_get_contents($config_file), true) ?: [];
        }
    }

    // -----------------------
    // Python & pip check
    // -----------------------
    private function check_python_installed() {
        $checks = ['/usr/bin/python3','python3','/root/.pyenv/shims/python3'];
        foreach($checks as $cmd) {
            $output = shell_exec("$cmd --version 2>&1");
            if(!empty($output) && strpos($output,'Python') !== false) return true;
        }
        return false;
    }

    private function check_pip_installed() {
        $checks = ['/usr/bin/pip3','pip3','/root/.pyenv/shims/pip3'];
        foreach($checks as $cmd) {
            $output = shell_exec("$cmd --version 2>&1");
            if(!empty($output) && strpos($output,'pip') !== false) return true;
        }
        return false;
    }
    // -------------------------------------------------
    // CHECK PYENV
    // -------------------------------------------------
    private function check_pyenv_installed() {

        $versions_dir = '/root/.pyenv/versions/';

        // Check if directory exists
        if (!is_dir($versions_dir)) {
            return false;
        }

        // Scan directory
        $items = scandir($versions_dir);

        // Remove . and ..
        $versions = array_diff($items, ['.', '..']);

        // If any folder exists → pyenv installed
        foreach ($versions as $item) {
            if (is_dir($versions_dir . $item)) {
                return true;
            }
        }

        return false;
    }
  	// -----------------------
    // PYTHON VERSIONS LIST
    // -----------------------
    private function get_version_list() {

        $dir = "/root/.pyenv/versions";
        $list = [];

        if (!is_dir($dir)) {
            return $list;
        }

        $default = trim(shell_exec(
            "PYENV_ROOT=/root/.pyenv /root/.pyenv/bin/pyenv global 2>/dev/null"
        ));

        // already sorted correctly by pyenv
        $items = explode("\n", trim(shell_exec(
            "PYENV_ROOT=/root/.pyenv /root/.pyenv/bin/pyenv versions --bare"
        )));

        foreach ($items as $item) {

            if ($item === '') continue;

            $list[] = [
                "ver" => $item,
                "ver_name" => $item,
                "path" => "/root/.pyenv/versions/$item",
                "default" => ($item === $default),
                "qty" => 0
            ];
        }

        return $list;
    }
    // -----------------------
    // PYENV AVAILABLE VERSIONS
    // -----------------------
    private function get_available_versions() {

        $cmd = 'bash -lc "export PYENV_ROOT=/root/.pyenv; '
             . 'export PATH=$PYENV_ROOT/bin:$PYENV_ROOT/shims:$PATH; '
             . '/root/.pyenv/libexec/pyenv install --list"';

        $output = shell_exec($cmd . " 2>&1");

        if (empty($output)) {
            return [];
        }

        $lines = explode("\n", $output);
        $versions = [];

        foreach ($lines as $line) {
            $line = trim($line);

            // skip empty lines
            if ($line === '') {
                continue;
            }

            // skip header / noise lines
            if (stripos($line, 'available versions') !== false) {
                continue;
            }

            // remove indentation artifacts already handled by trim()
            // accept only semantic version-like strings
            if (preg_match('/^\d+(\.\d+)+$/', $line)) {
                $versions[] = [
                    'ver_name' => $line,
                    'ver'      => $line
                ];
            }
        }

        // optional: sort versions cleanly
        usort($versions, function ($a, $b) {
            return version_compare($a['ver'], $b['ver']);
        });

        return $versions;
    }

    // -----------------------
    // Render Dashboard
    // -----------------------
    public function render_dashboard() {
        $dashboard_path = $this->view . 'dashboard.html';
        $versions_path = $this->view . 'version_list.html';
        $apps_path = $this->view . 'app_list.html';
        $js_path_main = $this->js_dir.'python_manager.js';
        $js_path = $this->js_dir.'python_apps.js';
        $js_explo = $this->js_dir.'file_explorer.js';
        $js_conso = $this->js_dir.'python_console.js'; 
        $version_list = $this->get_version_list();
        $version_availables =  $this->get_available_versions(); 
        function safe_include($file, $vars = []) {
            if (file_exists($file)) {
                extract($vars);
                ob_start();
                include($file);
                return ob_get_clean();
            }
            return "";
        }
      
        $versions  = safe_include($versions_path,['mod_vars' =>$this->mod_vars]);  
        $js_main = safe_include($js_path_main,['mod_vars' =>$this->mod_vars]);
        $js = safe_include($js_path,['mod_vars' =>$this->mod_vars]);
        $apps  = safe_include($apps_path);
        $explor  = safe_include($js_explo,['mod_vars' =>$this->mod_vars]);
        $consol  = safe_include($js_conso,['mod_vars' =>$this->mod_vars]);
        

        if (file_exists($dashboard_path)) {
            // Render dashboard HTML
            $mod_vars = $this->mod_vars;
            ob_start();
            include($dashboard_path);
            $html_output = ob_get_clean();

            // Output the JS variables before including JS files
            echo "<script type='text/javascript'>\n";
            echo "let installing = " . ($this->mod_vars['pyenv_installing'] ? 'true' : 'false') . ";\n";
            echo "let version_list = " . json_encode($version_list) . ";\n";
            echo "let version_availables = " . json_encode($version_availables) . ";\n";
            echo "let log_install_lines = [];\n";
            echo "let log_install_lines_index = 0;\n";
            echo "let logs_modal_time = null;\n";
            echo "let ver_list_table = null;\n";
            echo "</script>\n";

           
            //  Output the dashboard HTML
            echo $html_output;

        } else {
            echo "<h3>Dashboard view missing at: $dashboard_path</h3>";
        }
    }
   }
?>
