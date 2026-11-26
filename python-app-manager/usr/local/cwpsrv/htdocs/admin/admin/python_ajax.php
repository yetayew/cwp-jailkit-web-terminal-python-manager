<?php
header('Content-Type: application/json');

// --------------------
// BASIC SECURITY (fix properly for CWP)
// --------------------
ob_start();
require_once "/usr/local/cwpsrv/htdocs/admin/admin/loader_ajax.php";
$loader_output = ob_get_clean();
$pyenv = "/root/.pyenv/bin/pyenv";
$versions_dir = "/root/.pyenv/versions/";

$action = $_GET['acc'] ?? '';

function getCWPUsers() {

    $vhostDir = '/etc/nginx/conf.d/vhosts/';
    $users = [];

    foreach (glob($vhostDir . '*.conf') as $file) {

        // skip ssl duplicate files
        if (strpos($file, '.ssl.conf') !== false) {
            continue;
        }

        $content = file_get_contents($file);

        // extract username
        if (!preg_match('#root /home/([^/]+)/#', $content, $m)) {
            continue;
        }

        $user = $m[1];

        // extract domain from filename
        $domain = basename($file, '.conf');

        // create user entry
        if (!isset($users[$user])) {

            $users[$user] = [
                'user' => $user,
                'domains' => []
            ];
        }

        // avoid duplicates
        if (!in_array($domain, $users[$user]['domains'])) {
            $users[$user]['domains'][] = $domain;
        }
    }

    return array_values($users);
}
// --------------------
// ROUTER
// --------------------
switch ($action) {

    // ==================================================
    // 1. INSTALL PYENV
    // ==================================================
    case 'install_pyenv':

        shell_exec("curl https://pyenv.run | bash > /tmp/pyenv_install.log 2>&1 &");

        echo json_encode(['result' => 'success']);
        break;

    // ==================================================
    // 2. INSTALL STATUS
    // ==================================================
    case 'pyenv_install_status':

        $log = @file_get_contents('/tmp/pyenv_install.log');
        $installed = is_dir('/root/.pyenv');

        echo json_encode([
            'result' => $installed ? 'success' : 'running',
            'log' => $log
        ]);
        break;

    // ==================================================
    // 3. AVAILABLE VERSIONS (FROM PYENV)
    // ==================================================
    case 'version_availables':

        $output = shell_exec("PYENV_ROOT=/root/.pyenv /root/.pyenv/bin/pyenv install --list 2>&1");

        $lines = explode("\n", $output);
        $list = [];

        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || strpos($line, 'Available versions') !== false) continue;

            $list[] = [
                "ver" => $line,
                "ver_name" => $line
            ];
        }

        echo json_encode([
            "result" => "success",
            "list" => $list
        ]);
        exit;

    // ==================================================
    // 4. INSTALLED VERSIONS (FROM /root/.pyenv/versions)
    // ==================================================
    case 'version_list':

        $list = [];

        $default = trim(shell_exec(
            "PYENV_ROOT=/root/.pyenv /root/.pyenv/bin/pyenv global 2>/dev/null"
        ));

        // ✅ already sorted correctly by pyenv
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

        echo json_encode([
            "result" => "success",
            "list" => $list
        ]);
        break;			

    // ==================================================
    // 5. INSTALL PYTHON VERSION
    // ==================================================
    case 'install':

        $version = $_POST['version'] ?? '';

        if (!preg_match('/^3\.\d+\.\d+$/', $version)) {
            echo json_encode(['result' => 'error', 'msg' => 'invalid version']);
            exit;
        }

        $version = escapeshellarg($version);
		$cmd = "$pyenv install $version > /tmp/pyenv_install_version.log 2>&1 &";
		shell_exec($cmd);
        echo json_encode(['result' => 'success']);
        break;

    // ==================================================
    // 6. SET DEFAULT VERSION
    // ==================================================
    case 'set_as_default':

        $version = $_POST['version'] ?? '';

        if (!preg_match('/^3\.\d+\.\d+$/', $version)) {
            echo json_encode(['result' => 'error']);
            exit;
        }

        shell_exec("$pyenv global $version");

        echo json_encode(['result' => 'success']);
        break;

    // ==================================================
    // 7. UNINSTALL VERSION
    // ==================================================
    case 'uninstall_python':

        $version = $_POST['version'] ?? '';

        if (!preg_match('/^3\.\d+\.\d+$/', $version)) {
            echo json_encode(['result' => 'error']);
            exit;
        }

        shell_exec("$pyenv uninstall -f $version");

        echo json_encode(['result' => 'success']);
        break;

    // ==================================================
    // 8. DELETE ALL PYENV
    // ==================================================
    case 'whole_uninstall':

        shell_exec("rm -rf /root/.pyenv");

        echo json_encode(['result' => 'success']);
        break;

    // ==================================================
    // 9. SAVE USER CONFIG
    // ==================================================
    case 'save_usr_config':

        $config = json_decode($_POST['usr_config'] ?? '', true);

        if (!$config) {
            echo json_encode([
                'result' => 'error',
                'code'   => 2
            ]);
            exit;
        }

        $configFile = '/usr/local/cwpsrv/var/services/users/user_config.json';

        $save_data = [
            'python_config' => $config
        ];

        file_put_contents(
            $configFile,
            json_encode($save_data, JSON_PRETTY_PRINT)
        );

        echo json_encode([
            'result' => 'success',
            'usr_config' => $save_data
        ]);

        break;
    // ==================================================
    // 10. GET PYTHON APPS
    // ==================================================
    case 'python_apps':

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = [];

        // load saved apps
        if (file_exists($appsFile)) {

            $json = file_get_contents($appsFile);

            $apps = json_decode($json, true);

            if (!is_array($apps)) {
                $apps = [];
            }
        }

        echo json_encode([
            'result' => 'success',
            'list' => $apps,
            'users' => getCWPUsers()
        ]);

        break;
    // ==================================================
    // 11. FILE EXPLORER
    // ==================================================
    case 'file_explorer':

        $baseDir = $_POST['basedir'] ?? '/home/';
        $directories = ['..'];

        if (is_dir($baseDir)) {

            $items = scandir($baseDir);

            foreach ($items as $item) {

                if ($item == '.' || $item == '..') {
                    continue;
                }

                if (is_dir($baseDir . '/' . $item)) {
                    $directories[] = $item . '/';
                }
            }
        }

        echo json_encode([
            'result' => 'success',
            'directories' => $directories
        ]);

        break;
    // ==================================================
    // 11. PYTHON APP SAVE
    // ==================================================
    case 'python_app_save':

        $app = json_decode($_POST['app'] ?? '', true);

        if (!$app) {
            echo json_encode([
                'result' => 'error',
                'code' => 4
            ]);
            exit;
        }

        // storage file
        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        // load existing
        $apps = [];

        if (file_exists($appsFile)) {
            $apps = json_decode(file_get_contents($appsFile), true) ?: [];
        }

        // generate app key
        $app['key'] = md5($app['name'] . time());
        $app['cwp_key'] = bin2hex(random_bytes(16));
        $app['id']  = ($app['name'] ?? 'app') . '.' . $app['key'];

        // default status
        $app['status'] = 'stopped';

        // save
        $apps[] = $app;

        file_put_contents(
            $appsFile,
            json_encode($apps, JSON_PRETTY_PRINT)
        );

        echo json_encode([
            'result' => 'success',
            'list' => $apps
        ]);

        break;
    // ==================================================
    // 12. PYTHON APP INFO
    // ==================================================
    case 'python_app_info':

        $key = $_POST['key_id'] ?? '';

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = [];

        if (file_exists($appsFile)) {

            $apps = json_decode(
                file_get_contents($appsFile),
                true
            ) ?: [];
        }

        foreach ($apps as $app) {

            if (($app['key'] ?? '') === $key) {

                echo json_encode([
                    'result' => 'success',
                    'info' => $app
                ]);

                exit;
            }
        }

        echo json_encode([
            'result' => 'key not found error',
            'code' => 1
        ]);

        break;

    // ==================================================
    // 13. STATUS LISTENER
    // ==================================================
    case 'status_listener':

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = [];

        if (file_exists($appsFile)) {

            $apps = json_decode(
                file_get_contents($appsFile),
                true
            ) ?: [];
        }

        $list = [];

        foreach ($apps as $app) {

            $list[] = [
                'key' => $app['key'],
                'status' => $app['status'] ?? 'stopped'
            ];
        }

        echo json_encode([
            'result' => 'success',
            'list' => $list
        ]);

        break;

    // ==================================================
    // 14. APP STATUS
    // ==================================================
    case 'app_status':

        $action = $_POST['action'] ?? '';
        $key    = $_POST['key'] ?? '';
        $cwpKey = $_POST['cwp_key'] ?? '';

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = file_exists($appsFile)
            ? (json_decode(file_get_contents($appsFile), true) ?: [])
            : [];

        foreach ($apps as $index => $app) {

            // Match by key
            if (($app['key'] ?? '') !== $key) {
                continue;
            }

            switch ($action) {

                case 'start':
                    $apps[$index]['status'] = 'running';
                    break;

                case 'stop':
                    $apps[$index]['status'] = 'stopped';
                    $apps[$index]['pid'] = '';
                    break;

                case 'restart':
                    $apps[$index]['status'] = 'running';
                    $apps[$index]['pid'] = '';
                    break;

                default:
                    echo json_encode([
                        'result' => 'error',
                        'code' => 1,
                        'msg' => 'Invalid action'
                    ]);
                    break;
            }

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
                'app_status' => $apps[$index]['status']
            ]);
            exit;
        }

        echo json_encode([
            'result' => 'error',
            'code' => 2,
            'msg' => 'Application not found'
        ]);
        break;

    // ==================================================
    // 15. APP PIP INSTALL
    // ==================================================
    case 'app_pipinstall':

        $key = $_POST['key'] ?? '';

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = [];

        if (file_exists($appsFile)) {

            $apps = json_decode(
                file_get_contents($appsFile),
                true
            ) ?: [];
        }

        foreach ($apps as $index => $app) {

            if (($app['key'] ?? '') === $key) {

                $apps[$index]['pip_install_running'] = true;

                file_put_contents(
                    $appsFile,
                    json_encode($apps, JSON_PRETTY_PRINT)
                );

                file_put_contents(
                    "/tmp/python_pip_install_{$key}.log",
                    "Collecting flask\nInstalling dependencies\nDone\n"
                );

                echo json_encode([
                    'result' => 'success'
                ]);

                exit;
            }
        }

        echo json_encode([
            'result' => 'error',
            'code' => 1
        ]);

        break;

    // ==================================================
    // 16. APP PIP LOGGER
    // ==================================================
    case 'app_pip_logger':

        $key = $_POST['key'] ?? '';

        $logFile = "/tmp/python_pip_install_{$key}.log";

        $lines = [];

        if (file_exists($logFile)) {

            $lines = explode(
                "\n",
                trim(file_get_contents($logFile))
            );
        }

        echo json_encode([
            'result' => 'success',
            'pid_running' => false,
            'lines' => $lines
        ]);

        break;

    // ==================================================
    // 17. GET APP LOG
    // ==================================================
    case 'get_app_log':

        $key   = trim($_POST['key'] ?? '');
        $lines = (int)($_POST['lines'] ?? 200);

        if (empty($key)) {
            echo json_encode([
                'result' => 'error',
                'code'   => 1,
                'msg'    => 'Missing app key'
            ]);
            exit;
        }

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        if (!file_exists($appsFile)) {
            echo json_encode([
                'result' => 'error',
                'code'   => 1,
                'msg'    => 'Apps file missing'
            ]);
            exit;
        }

        $apps = json_decode(file_get_contents($appsFile), true) ?: [];

        $app = null;

        // Find app by key
        foreach ($apps as $a) {
            if (($a['key'] ?? '') === $key) {
                $app = $a;
                break;
            }
        }

        if (!$app) {
            echo json_encode([
                'result' => 'error',
                'code'   => 2,
                'msg'    => 'App not found'
            ]);
            exit;
        }

        // app log path
        $logFile = rtrim($app['path'] ?? '', '/') . '/app.log';

        // fallback to pip install log
        if (!file_exists($logFile)) {
            $pipLog = "/tmp/python_pip_install_{$key}.log";

            if (file_exists($pipLog)) {
                $logFile = $pipLog;
            }
        }

        if (!file_exists($logFile)) {
            echo json_encode([
                'result' => 'success',
                'log'    => ['No logs available']
            ]);
            exit;
        }

        $content = file($logFile, FILE_IGNORE_NEW_LINES);

        if ($content === false) {
            echo json_encode([
                'result' => 'error',
                'msg'    => 'Cannot read log file'
            ]);
            exit;
        }

        // last N lines
        $content = array_slice($content, -$lines);

        echo json_encode([
            'result' => 'success',
            'log'    => $content
        ]);
        break;

    // ==================================================
    // 18. DELETE APP
    // ==================================================
    case 'delete_app':

        $key = $_POST['key_id'] ?? '';

        $appsFile = '/usr/local/cwpsrv/var/services/users/python_apps.json';

        $apps = [];

        if (file_exists($appsFile)) {

            $apps = json_decode(
                file_get_contents($appsFile),
                true
            ) ?: [];
        }

        $newApps = [];

        foreach ($apps as $app) {

            if (($app['key'] ?? '') !== $key) {
                $newApps[] = $app;
            }
        }

        file_put_contents(
            $appsFile,
            json_encode($newApps, JSON_PRETTY_PRINT)
        );

        echo json_encode([
            'result' => 'success'
        ]);

        break; 
  
    // ==================================================
    // DEFAULT
    // ==================================================
    default:
        echo json_encode([
            'result' => 'error',
            'msg' => 'invalid action'
        ]);
        break;
}
?>
