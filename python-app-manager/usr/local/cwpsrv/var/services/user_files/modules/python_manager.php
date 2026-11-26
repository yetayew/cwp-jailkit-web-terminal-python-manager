<?php

//session_start();
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);
function getPythonConfig()
{
    $configFile =
        '/usr/local/cwpsrv/var/services/users/user_config.json';

    $defaults = [
        'user_enabled' => false,
        'port_range'   => [30000, 40000]
    ];

    if (!file_exists($configFile)) {
        return $defaults;
    }

    $json =
        json_decode(
            file_get_contents($configFile),
            true
        );

    if (
        !isset($json['python_config']) ||
        !is_array($json['python_config'])
    ) {
        return $defaults;
    }

    $config =
        $json['python_config'];

    return [
        'user_enabled' =>
            !empty($config['user_enabled']),

        'port_range' => [
            (int)($config['port_range'][0] ?? 30000),
            min(
                (int)($config['port_range'][1] ?? 40000),
                65535
            )
        ]
    ];
}

function pythonEnabled()
{
    $config = getPythonConfig();
    return !empty($config['user_enabled']);
}

function resolvePythonBinary($version)
{
    $version = trim($version);

    // fallback
    if ($version === '') {
        return 'python3';
    }

    // normalize input like: 3.10.12 → 3.10
    $parts = explode('.', $version);

    if (count($parts) < 2) {
        return 'python3';
    }

    $major = (int)$parts[0];
    $minor = (int)$parts[1];

    // preferred candidates in order
    $candidates = "python{$major}.{$minor}";

    return $candidates;
}
//==============================================================================================
function getFreePort()
{
    $appsFile =
        '/usr/local/cwpsrv/var/services/users/python_apps.json';

    $config =
        getPythonConfig();

    $startPort =
        (int)$config['port_range'][0];

    $endPort =
        (int)$config['port_range'][1];

    $usedPorts = [];

    if (file_exists($appsFile)) {

        $apps =
            json_decode(
                file_get_contents($appsFile),
                true
            ) ?: [];

        foreach ($apps as $app) {

            $port =
                (int)(
                    $app['extra_info']['port']
                    ?? 0
                );

            if ($port > 0) {
                $usedPorts[] = $port;
            }
        }
    }

    for (
        $port = $startPort;
        $port <= $endPort;
        $port++
    ) {

        // skip already assigned
        if (
            in_array(
                $port,
                $usedPorts
            )
        ) {
            continue;
        }

        // verify OS port free
        $conn =
            @fsockopen(
                '127.0.0.1',
                $port,
                $errno,
                $errstr,
                0.2
            );

        if ($conn === false) {
            return $port;
        }

        fclose($conn);
    }

    return false;
}
/* ==================================================
   ROUTER
================================================== */
$acc = $_GET['acc'] ?? '';
$is_api = !empty($acc);

/* ==================================================
   IMPORTANT: STOP ANY OUTPUT BEFORE JSON
================================================== */
if ($is_api) {
    header('Content-Type: application/json; charset=utf-8');
}

/* ==================================================
   PAGE DATA (ONLY WHEN NOT API)
================================================== */
$mod = [];

if (!$is_api) {

    $mod['mod_installed'] = 1;
    $pythonConfig =
        getPythonConfig();

    $mod['usr_config'] = [
        'user_enabled' =>
            $pythonConfig['user_enabled']
            ? 1
            : 0
    ];
    $mod['apps_quota'] = -1;

    /* --------------------------
       PYTHON VERSIONS
    -------------------------- */
    $file = '/usr/local/cwpsrv/var/services/users/python_versions.json';

    $mod['version_list'] = [];

    if (file_exists($file)) {
        $versions = json_decode(file_get_contents($file), true) ?: [];
        foreach ($versions as $v) {
            $mod['version_list'][] = [
                'ver' => $v['ver'],
                'default' => false
            ];
        }
    }

    $mod['version_count'] = count($mod['version_list']);

    /* --------------------------
       DOMAIN LIST
    -------------------------- */
    $current_user = $_SESSION['username'] ?? '';
    $domain_list = [];

    $dump_file = '/usr/local/cwpsrv/var/services/users/domainList';

    if (!empty($current_user) && file_exists($dump_file)) {

        $lines = file($dump_file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        $found_domains = [];

        $user_home_token = '/home/' . $current_user . '/';

        foreach ($lines as $line) {

            if (strpos($line, '.ssl.conf:') !== false) continue;

            if (strpos($line, $user_home_token) !== false) {

                $parts = explode('.conf:', $line);

                if (!empty($parts[0])) {
                    $domain_name = basename(trim($parts[0]));
                    if ($domain_name) $found_domains[] = $domain_name;
                }
            }
        }

        foreach (array_unique($found_domains) as $domain) {
            $domain_list[] = [
                'domain_label' => $domain
            ];
        }
    }

    $mod['domain_list'] = $domain_list;

    /* --------------------------
       APP LIST
    -------------------------- */
    $username = $_SESSION['username'] ?? '';
    $mod['app_list'] = [];

    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    if (file_exists($appsFile)) {
        $apps = json_decode(file_get_contents($appsFile), true) ?: [];

        foreach ($apps as $app) {
            if (trim($app['user'] ?? '') === $username) {
                $mod['app_list'][] = $app;
            }
        }
    }

    $mod['apps_qty'] = count($mod['app_list']);
}

/* ==================================================
   API ROUTES
================================================== */
function json_out($data)
{
    echo json_encode($data);
    exit;
}
    // ==================================================
    // 1. FILE EXPLORER
    // ==================================================

if ($acc === 'file_explorer') {

    header('Content-Type: application/json; charset=utf-8');

    try {

        $username = $_SESSION['username'] ?? '';

        if (empty($username)) {
            throw new Exception('Authentication required');
        }

        // User home directory (canonical)
        $homeDir = "/home/$username/";
        $homeReal = realpath($homeDir);

        if ($homeReal === false) {
            throw new Exception('Home directory not found');
        }

        //$homeReal = rtrim($homeReal, '/') . '/';

        // Requested directory (fallback to home)
        $baseDir = $_POST['basedir'] ?? $homeDir;

        $realBase = realpath($baseDir);

        // If invalid path, fallback safely to home
        if ($realBase === false) {
            $realBase = $homeReal;
        }

        $realBase = rtrim($realBase, '/') . '/';

        // SECURITY: ensure inside user home
        if (strpos($realBase, $homeReal) !== 0) {
            $realBase = $homeDir;
        }

        $items = scandir($realBase);

        if ($items === false) {
            throw new Exception('Cannot read directory');
        }

        $directories = [];

        // allow going up
        if ($realBase !== $homeReal) {
            $directories[] = '..';
        }
        

        foreach ($items as $item) {

            if ($item === '.' || $item === '..') {
                continue;
            }

            $fullPath = $realBase . $item;

            if (is_dir($fullPath)) {
                $directories[] = $item . '/';
            }
        }

        echo json_encode([
            'result' => 'success',
            'user' => $username,
            'directories' => $directories,
            'path' => $realBase
        ]);

    } catch (Throwable $e) {

        echo json_encode([
            'result' => 'error',
            'message' => $e->getMessage()
        ]);
    }

    exit;
}
// ==================================================
// 11. PYTHON APP SAVE (FIXED)
// ==================================================
if ($acc === 'python_app_save') {
    

    $app = json_decode($_POST['app'] ?? '', true);

    if (!$app || !is_array($app)) {
        echo json_encode([
            'result' => 'error',
            'code' => 4
        ]);
        exit;
    }
    $appPath = trim($app['path'] ?? '');
    $startupFile = trim($app['extra_info']['startup_file'] ?? '');
    $realPath = realpath($appPath);
    /* --------------------------
       STARTUP FILE CHECK
    -------------------------- */
    $startupPath = $realPath . '/' . $startupFile;

    if (!file_exists($startupPath)) {

        json_out([
            'result' => 'error',
            'msg'    => 'Startup file not found'
        ]);
    }
    $appsFile =
        '/usr/local/cwpsrv/var/services/users/python_apps.json';

    $apps = file_exists($appsFile)
        ? (json_decode(file_get_contents($appsFile), true) ?: [])
        : [];

    // FORCE CURRENT USER
    $app['user'] =
        $_SESSION['username'] ?? '';

    $app['key'] =
        md5(($app['name'] ?? '') . microtime(true));
    
    $app['cwp_key'] = bin2hex(random_bytes(16));
    $app['id']  = ($app['name'] ?? 'app') . '.' . $app['key'];
    $app['pid'] = " "; 
  
    $app['pyenv_path'] = '/root/.pyenv/versions' .'/'. $app['version'] . '/bin/python';
    
    $app['status'] = 'stopped';
    $freePort = getFreePort();

    if (!$freePort) {
        json_out([
            'result' => 'error',
            'msg' => 'No free ports available'
        ]);
    }

    $app['extra_info']['port'] = (string)$freePort;

    $apps[] = $app;

    file_put_contents(
        $appsFile,
        json_encode(
            $apps,
            JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
        ),
        LOCK_EX
    );

    echo json_encode([
        'result' => 'success',
        'list' => $apps
    ]);

    exit;
}
function getAppPidFile($app)
{
    return "/tmp/python_app_{$app['id']}.pid";
}
// ==================================================
// 15. APP PIP INSTALL
// ==================================================
if ($acc === 'app_pipinstall') {

    $key = $_POST['key'] ?? '';

    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    $apps = file_exists($appsFile)
        ? (json_decode(file_get_contents($appsFile), true) ?: [])
        : [];

    foreach ($apps as $index => $app) {

        if (($app['key'] ?? '') === $key) {

            $appPath = $app['path'];

            // mark running
            $apps[$index]['pip_install_running'] = true;

            file_put_contents(
                $appsFile,
                json_encode($apps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );

            // ==================================================
            // VENV PATH (always inside app)
            // ==================================================
            $venvPath = $appPath . '/venv';

            // ==================================================
            // PYTHON RESOLVER (must return valid binary)
            // ==================================================
            $pythonVersion = trim($app['version'] ?? '');
            //$python = 'python3';
            //$python = $app['pyenv_path'];
            $python = resolvePythonBinary($pythonVersion);
      

            // ==================================================
            // 1. CREATE VENV
            // ==================================================
            $cmd1 = $python
                  . " -m venv "
                  . escapeshellarg($venvPath)
                  . " 2>&1";

            $out1 = shell_exec($cmd1);

            // ==================================================
            // PIP PATH INSIDE VENV
            // ==================================================
            $pip = $venvPath . "/bin/python -m pip";

            // ==================================================
            // 2. UPGRADE PIP
            // ==================================================
            $cmd2 = $pip
                  . " install --upgrade pip 2>&1";

            $out2 = shell_exec($cmd2);

            // ==================================================
            // 3. INSTALL REQUIREMENTS
            // ==================================================
            $requirements = $appPath . "/requirements.txt";
            $out3 = "";

            if (file_exists($requirements)) {

                $cmd3 = $pip
                      . " install -r "
                      . escapeshellarg($requirements)
                      . " 2>&1";

                $out3 = shell_exec($cmd3);

            } else {
                $out3 = "No requirements.txt found, skipping.";
            }

            // ==================================================
            // FINISH
            // ==================================================
            $apps[$index]['pip_install_running'] = false;

            file_put_contents(
                $appsFile,
                json_encode($apps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );

            file_put_contents(
                "/tmp/python_pip_install_{$key}.log",
                "VENV: {$venvPath}\n\n{$out1}\n{$out2}\n{$out3}"
            );

            echo json_encode([
                'result' => 'success',
                'venv' => $venvPath
            ]);

            exit;
        }
    }

    echo json_encode([
        'result' => 'error',
        'code' => 1,
        'msg' => 'App not found'
    ]);

    exit;
}
/* ==================================================
   DELETE APP (FIXED)
================================================== */
if ($acc === 'delete_app') {

    $key = $_POST['key_id'] ?? '';
    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    if (!$key) {
        json_out(['result' => 'error', 'msg' => 'Missing key']);
    }

    if (!file_exists($appsFile)) {
        json_out(['result' => 'error', 'msg' => 'Apps file missing']);
    }

    $raw = file_get_contents($appsFile);

    if ($raw === false || trim($raw) === '') {
        json_out(['result' => 'error', 'msg' => 'Cannot read apps file']);
    }

    $apps = json_decode($raw, true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($apps)) {
        json_out([
            'result' => 'error',
            'msg' => 'Corrupted JSON: ' . json_last_error_msg()
        ]);
    }

    $newApps = [];

    foreach ($apps as $app) {
        if (($app['key'] ?? '') !== $key) {
            $newApps[] = $app;
        }
    }

    $json = json_encode($newApps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

    if ($json === false) {
        json_out([
            'result' => 'error',
            'msg' => 'JSON encode failed: ' . json_last_error_msg()
        ]);
    }

    $result = file_put_contents($appsFile, $json, LOCK_EX);

    if ($result === false) {
        json_out([
            'result' => 'error',
            'msg' => 'Write failed (permissions or lock issue)'
        ]);
    }

    clearstatcache(true, $appsFile);

    json_out([
        'result' => 'success',
        'deleted' => $key
    ]);
}

/* ==================================================
   APP INFO
================================================== */
if ($acc === 'python_app_info') {
  
    $key = $_POST['key_id'] ?? '';
    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    $apps = file_exists($appsFile)
        ? (json_decode(file_get_contents($appsFile), true) ?: [])
        : [];

    foreach ($apps as $app) {

        if (($app['key'] ?? '') === $key) {
            json_out([
                'result' => 'success',
                'info' => $app
            ]);
        }
    }

    json_out([
        'result' => 'error',
        'code' => 1
    ]);
}
/* ==================================================
   APP STATUS
================================================== */
if ($acc === 'app_status') {

    $action = $_POST['action'] ?? '';
    $key    = $_POST['key'] ?? '';
    $cwpKey = $_POST['cwp_key'] ?? '';

    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    $apps = file_exists($appsFile)
        ? (json_decode(file_get_contents($appsFile), true) ?: [])
        : [];

    foreach ($apps as $index => $app) {

        if (($app['key'] ?? '') !== $key) {
            continue;
        }
        $startup = $app['extra_info']['startup_file'] ?? 'app.py';
        $startupPath = rtrim($app['path'], '/') . '/' . $startup;
       
        $port = (int)$app['extra_info']['port'];

        switch ($action) {

            case 'start':
                // Check if port already used
                $existingPid = trim(shell_exec(
                    "ss -lntp | grep $port 2>/dev/null"
                ));

                if ($existingPid) {

                    json_out([
                        'result' => 'error',
                        'message' => "Port {$port} is already in use "
                    ]);
                    break;
                }
                if(!file_exists($startupPath)){
                  json_out([
                      'result' => 'error',
                      'code' => 2
                  ]);
                  break;
                }
                $apps[$index]['status'] = 'running';
                break;

            case 'stop':
                $apps[$index]['status'] = 'stopped';
                $apps[$index]['pid'] = "";
                break;

            case 'restart':
                $apps[$index]['status'] = 'stopped';
                file_put_contents(
                    $appsFile,
                    json_encode($apps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
                    LOCK_EX
                );
                sleep(3);
                // Check if port already used
                $existingPid = trim(shell_exec(
                    "ss -lntp | grep $port 2>/dev/null"
                ));

                if ($existingPid) {

                    json_out([
                        'result' => 'error',
                        'message' => "Port {$port} is already in use "
                    ]);
                    break;
                }
                if(!file_exists($startupPath)){
                  json_out([
                      'result' => 'error',
                      'code' => 2
                  ]);
                  break;
                }
                $apps[$index]['status'] = 'running';
                $apps[$index]['pid'] = "";
                break;

            default:
                json_out([
                    'result' => 'error',
                    'code' => 1,
                    'msg' => 'Invalid action'
                ]);
        }

        file_put_contents(
            $appsFile,
            json_encode($apps, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
            LOCK_EX
        );
        sleep(5);
        

        json_out([
            'result' => 'success',
            'app_status' => $apps[$index]['status']
        ]);
    }

    json_out([
        'result' => 'error',
        'code' => 2
    ]);
}

/* ==================================================
   GET APP LOG
================================================== */
if ($acc === 'get_app_log') {
  
    $key   = trim($_POST['key'] ?? '');
    $lines = (int)($_POST['lines'] ?? 200);

    if (empty($key)) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'Missing app key'
        ]);
    }

    $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

    if (!file_exists($appsFile)) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'Apps file missing'
        ]);
    }

    $apps = json_decode(file_get_contents($appsFile), true) ?: [];

    $selectedApp = null;
    $username = $_SESSION['username'] ?? '';

    foreach ($apps as $app) {

        // Security: app must belong to current user
        if (
            ($app['key'] ?? '') === $key &&
            ($app['user'] ?? '') === $username
        ) {
            $selectedApp = $app;
            break;
        }
    }

    if (!$selectedApp) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'App not found'
        ]);
    }

    // log file location
    $logFile = $app['path'] . "app.log";

    // fallback for pip install logs
    if (!file_exists($logFile)) {
        $pipLog = "/tmp/python_pip_install_{$key}.log";

        if (file_exists($pipLog)) {
            $logFile = $pipLog;
        }
    }

    if (!file_exists($logFile)) {
        json_out([
            'result' => 'success',
            'log'    => ['No logs available']
        ]);
    }

    $content = file($logFile, FILE_IGNORE_NEW_LINES);

    if ($content === false) {
        json_out([
            'result' => 'error',
            'msg'    => 'Cannot read log file'
        ]);
    }

    // Get last N lines
    $content = array_slice($content, -$lines);

    json_out([
        'result' => 'success',
        'log'    => $content
    ]);
}

/* ==================================================
   APP PIP LOGGER
================================================== */
if ($acc === 'app_pip_logger') {


    $key = trim($_POST['key'] ?? '');

    if (empty($key)) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'Missing key'
        ]);
    }

    $appsFile =
        '/usr/local/cwpsrv/var/services/users/python_apps.json';

    if (!file_exists($appsFile)) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'Apps file missing'
        ]);
    }

    $apps = json_decode(
        file_get_contents($appsFile),
        true
    ) ?: [];

    $username = $_SESSION['username'] ?? '';
    $targetApp = null;

    foreach ($apps as $app) {

        // Security check
        if (
            ($app['key'] ?? '') === $key &&
            ($app['user'] ?? '') === $username
        ) {
            $targetApp = $app;
            break;
        }
    }

    if (!$targetApp) {
        json_out([
            'result' => 'error',
            'code'   => 1,
            'msg'    => 'App not found'
        ]);
    }

    $logFile = "/tmp/python_pip_install_{$key}.log";

    $lines = [];

    if (file_exists($logFile)) {

        $content = file(
            $logFile,
            FILE_IGNORE_NEW_LINES
        );

        if (is_array($content)) {

            // only latest 200 lines
            $content = array_slice($content, -200);

            foreach ($content as $line) {

                if (trim($line) !== '') {
                    $lines[] = htmlspecialchars(
                        $line,
                        ENT_QUOTES,
                        'UTF-8'
                    );
                }
            }
        }
    }

    // read running state from app
    $pidRunning =
        ($targetApp['pip_install_running'] ?? false) === true;

    json_out([
        'result'      => 'success',
        'lines'       => $lines,
        'pid_running' => $pidRunning
    ]);
}
/* ==================================================
   DEFAULT RESPONSE (IMPORTANT)
================================================== */
if ($is_api) {
    json_out([
        'result' => 'error',
        'msg' => 'Invalid action'
    ]);
}
