<?php

$username = $_SESSION['username'] ?? '';

if (!$username) {
    header('Location: /login/index.php');
    exit;
}

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$parts = array_values(
    array_filter(
        explode('/', trim($uri, '/')),
        'strlen'
    )
);

$sessionId = '';

foreach ($parts as $part) {
    if (strpos($part, 'cwp_') === 0) {
        $sessionId = $part;
        break;
    }
}

if ($sessionId === '') {
    http_response_code(403);
    exit('CWP session not found');
}

/*
|--------------------------------------------------------------------------
| Terminal authentication
|--------------------------------------------------------------------------
*/

$authDir = '/usr/local/cwpsrv/var/services/users/web_terminal_auth';

$secret = bin2hex(random_bytes(32));
$expires = time() + 60;

/*
 * Unique filename for this ticket.
 */
$authFile = $authDir . '/' . hash('sha256', $secret) . '.json';

/*
 * Authentication record.
 */
$auth = [
    'username' => $username,
    'session'  => $sessionId,
    'expires'  => $expires
];

/*
 * Create the ticket with restrictive permissions.
 */
$oldUmask = umask(0077);

try {
    $result = file_put_contents(
        $authFile,
        json_encode($auth, JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );
} finally {
    umask($oldUmask);
}


if ($result === false) {
    http_response_code(500);
    ?>
      <div class="admin-notice-wrapper" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: 20px; box-sizing: border-box; background-color: #f4f6f8;">

        <style>
            .admin-notice-card {
                text-align: center;
                background: #ffffff;
                padding: 40px 35px;
                border-radius: 12px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
                max-width: 500px;
                width: 100%;
                box-sizing: border-box;
            }
            .admin-notice-icon {
                font-size: 40px;
                color: #4a5568;
                margin-bottom: 20px;
            }
            .admin-notice-title {
                font-size: 22px;
                margin: 0 0 15px 0;
                color: #1a202c;
                font-weight: 600;
                line-height: 1.3;
            }
            .admin-notice-text {
                font-size: 15px;
                line-height: 1.6;
                color: #4a5568;
                margin: 0 0 30px 0;
            }
            .admin-notice-btn {
                display: inline-block;
                background-color: #2b6cb0;
                color: #ffffff;
                text-decoration: none;
                padding: 12px 28px;
                border-radius: 6px;
                font-weight: 500;
                transition: background-color 0.2s ease;
            }
            .admin-notice-btn:hover {
                background-color: #2c5282;
            }
        </style>

        <div class="admin-notice-card">
            <div class="admin-notice-icon">ℹ️</div>
            <h1 class="admin-notice-title">Subscription Status Notice</h1>
            <p class="admin-notice-text">This service has reached its current package allocation limit. If you are the website administrator or owner, please log into your account dashboard to view subscription options, update your plan, or manage your resource allocations.</p>
            
        </div>

    </div>


    <?php
    exit;
}

echo '<script>';
echo 'window.terminalAuth = ' . json_encode([
    'secret' => $secret
], JSON_UNESCAPED_SLASHES) . ';';
echo '</script>';

?>
