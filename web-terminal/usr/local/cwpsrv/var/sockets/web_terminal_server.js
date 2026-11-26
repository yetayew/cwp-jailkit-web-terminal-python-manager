'use strict';

var express = require('express');
var https = require('https');
var fs = require('fs');
var os = require('os');
var crypto = require('crypto');
var pty = require('node-pty');

var app = express();

var SOCKETFILE = '/root/web_terminal.sock';


/*
 * =====================================================
 * REMOVE OLD SOCKET
 * =====================================================
 */

if (fs.existsSync(SOCKETFILE)) {

    try {

        fs.unlinkSync(SOCKETFILE);

    } catch (err) {

        console.error(
            'Failed to remove old socket:',
            err
        );

        process.exit(1);
    }
}


/*
 * =====================================================
 * SSL CERTIFICATE
 * =====================================================
 */

var keyFile;
var certFile;


if (
    fs.existsSync(
        '/etc/pki/tls/private/hostname.key'
    )
) {

    keyFile =
        '/etc/pki/tls/private/hostname.key';

} else {

    keyFile =
        '/etc/pki/tls/private/' +
        os.hostname() +
        '.key';
}


if (
    fs.existsSync(
        '/etc/pki/tls/certs/hostname.bundle'
    )
) {

    certFile =
        '/etc/pki/tls/certs/hostname.bundle';

} else {

    certFile =
        '/etc/pki/tls/certs/' +
        os.hostname() +
        '.cert';
}


var options = {

    key:
        fs.readFileSync(keyFile),

    cert:
        fs.readFileSync(certFile)

};


var server =
    https.createServer(
        options,
        app
    );


/*
 * =====================================================
 * SOCKET.IO
 * =====================================================
 */

var io =
    require('socket.io')(
        server,
        {
            path:
                '/zcloud-user-terminal/socket.io/'
        }
    );


/*
 * =====================================================
 * LISTEN ON UNIX SOCKET
 * =====================================================
 */

server.listen(
    SOCKETFILE,
    function () {

        try {

            fs.chmodSync(
                SOCKETFILE,
                0o600
            );

        } catch (err) {

            console.error(
                'Socket chmod failed:',
                err
            );

        }


        console.log(
            '========================================'
        );

        console.log(
            'ZCLOUD USER WEB TERMINAL STARTED'
        );

        console.log(
            'Socket:',
            SOCKETFILE
        );

        console.log(
            '========================================'
        );

    }
);


/*
 * =====================================================
 * CONNECTION
 * =====================================================
 */

io.on(
    'connection',
    function (socket) {

        console.log(
            'Web terminal connected:',
            socket.id
        );


        var term = null;

        var authenticated = false;

        var username = null;


        /*
         * =================================================
         * AUTHENTICATE
         * =================================================
         */

        socket.on(
            'authenticate',
            function (data) {

                /*
                 * Prevent authentication twice.
                 */

                if (authenticated) {

                    return;

                }


                /*
                 * Authenticate using a server-side ticket.
                 */

                var secret =
                    data && data.secret;

                if (
                    typeof secret !== 'string' ||
                    !/^[a-f0-9]{64}$/.test(secret)
                ) {
                    socket.emit(
                        'output',
                        '\r\n[ERROR] Authentication failed\r\n'
                    );

                    socket.disconnect();

                    return;
                }

                var authDir = '/usr/local/cwpsrv/var/services/users/web_terminal_auth';

                var authFile =
                    authDir + '/' +
                    crypto.createHash('sha256')
                        .update(secret)
                        .digest('hex') +
                    '.json';

                /*
                 * Atomically claim the ticket.
                 * Only one connection can successfully rename it.
                 */

                var claimedFile =
                    authFile + '.claimed-' +
                    process.pid + '-' +
                    crypto.randomBytes(8).toString('hex');

                var ticket;

                try {
                    var owner = require('child_process')
   					    .execFileSync('stat', ['-c', '%U', authFile], { encoding: 'utf8' }).trim();
                    fs.renameSync(authFile, claimedFile);

                    try {
                        var stat = fs.lstatSync(claimedFile);

                        if (
                            !stat.isFile() ||
                            stat.isSymbolicLink()
                        ) {
                            throw new Error('Invalid ticket file');
                        }

                        ticket = JSON.parse(
                            fs.readFileSync(claimedFile, 'utf8')
                        );
                    } finally {
                        try {
                            fs.unlinkSync(claimedFile);
                        } catch (cleanupError) {
                            console.error(
                                'Ticket cleanup failed:',
                                cleanupError.message
                            );
                        }
                    }
                } catch (err) {
                    console.warn('Terminal ticket rejected');

                    socket.emit(
                        'output',
                        '\r\n[ERROR] Authentication failed or ticket already used\r\n'
                    );

                    socket.disconnect();

                    return;
                }

                /*
                 * Validate the server-side ticket.
                 */

                if (
                    !ticket ||
                    typeof ticket.username !== 'string' ||
                    !/^[a-zA-Z0-9._-]+$/.test(ticket.username) ||
                    typeof ticket.session !== 'string' ||
                    !ticket.session.startsWith('cwp_') ||
                    !Number.isInteger(ticket.expires) ||
                    ticket.expires <= Math.floor(Date.now() / 1000)
                ) {
                    socket.emit(
                        'output',
                        '\r\n[ERROR] Authentication failed or ticket expired\r\n'
                    );

                    socket.disconnect();

                    return;
                }

                /*
                 * Identity comes from the validated server-side record,
                 * never from the browser. and ignore the ticket if owner and username doesnot match
                 */
                                                  
                console.log('[TERMINAL AUTH] File owner:', owner);
                console.log('[TERMINAL AUTH] Ticket username:', ticket.username);  
                                                 
                if (owner !== ticket.username) {
                    try {
                        require('child_process').execFileSync(
                            '/usr/local/cwp/php71/bin/php',
                            [
                                '/usr/local/cwpsrv/htdocs/resources/admin/include/libs/notifications/cli.php',
                                '--level=danger',
                                '--subject=Web Terminal Security Alert',
                                '--message=Owner "' + owner +
                                    '" does not match ticket username "' +
                                    ticket.username + '". Terminal access rejected.'
                            ],
                            { timeout: 5000, stdio: 'ignore' }
                        );
                    } catch (err) {
                        console.log('[TERMINAL AUTH] REJECTED: owner and username do not match');
                        console.error('[TERMINAL AUTH] Failed to create dashboard alert:', err.message);
                    }

                    socket.disconnect();
                    return;
                }
                                                          
                require('child_process').execFileSync(
                            '/usr/local/cwp/php71/bin/php',
                            [
                                '/usr/local/cwpsrv/htdocs/resources/admin/include/libs/notifications/cli.php',
                                '--level=danger',
                                '--subject=Web Terminal Security Alert',
                                '--message=Owner "' + owner +
                                    '" matchs ticket username "' +
                                    ticket.username + '". Terminal access accepted.'
                            ],
                            { timeout: 5000, stdio: 'ignore' }
                        );                                         
                console.log('[TERMINAL AUTH] ACCEPTED: owner and username match');                                       
                username = ticket.username;


                /*
                 * =================================================
                 * USERNAME REQUIRED
                 * =================================================
                 */

                if (!username) {

                    socket.emit(
                        'output',
                        '\r\n[ERROR] Username missing\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                /*
                 * =================================================
                 * USERNAME VALIDATION
                 * =================================================
                 */

                if (
                    !/^[a-zA-Z0-9._-]+$/.test(
                        username
                    )
                ) {

                    socket.emit(
                        'output',
                        '\r\n[ERROR] Invalid username\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                /*
                 * =================================================
                 * USER HOME
                 * =================================================
                 */

                var userHome =
                    '/home/' + username;


                if (
                    !fs.existsSync(
                        userHome
                    )
                ) {

                    socket.emit(
                        'output',
                        '\r\n[ERROR] User home does not exist\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                /*
                 * =================================================
                 * READ /etc/passwd
                 * =================================================
                 */

                var passwd;

                try {

                    passwd =
                        fs.readFileSync(
                            '/etc/passwd',
                            'utf8'
                        );

                } catch (err) {

                    console.error(
                        'Cannot read /etc/passwd:',
                        err
                    );

                    socket.emit(
                        'output',
                        '\r\n[ERROR] Cannot read system users\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                /*
                 * =================================================
                 * FIND USER
                 * =================================================
                 */

                var userLine = null;


                passwd
                    .split('\n')
                    .some(
                        function (line) {

                            var parts =
                                line.split(':');


                            if (
                                parts[0] === username
                            ) {

                                userLine =
                                    parts;

                                return true;

                            }


                            return false;

                        }
                    );


                /*
                 * =================================================
                 * USER NOT FOUND
                 * =================================================
                 */

                if (!userLine) {

                    socket.emit(
                        'output',
                        '\r\n[ERROR] System user not found\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                /*
                 * =================================================
                 * UID / GID
                 * =================================================
                 */

                var uid =
                    parseInt(
                        userLine[2],
                        10
                    );


                var gid =
                    parseInt(
                        userLine[3],
                        10
                    );


                if (
                    !Number.isInteger(uid) ||
                    !Number.isInteger(gid)
                ) {

                    socket.emit(
                        'output',
                        '\r\n[ERROR] Invalid user UID/GID\r\n'
                    );

                    socket.disconnect();

                    return;

                }


                console.log(
                    'Starting terminal:',
                    username,
                    'UID:',
                    uid,
                    'GID:',
                    gid
                );


                /*
                 * =================================================
                 * TERMINAL ENVIRONMENT
                 * =================================================
                 *
                 * IMPORTANT:
                 *
                 * PS1 is configured here.
                 *
                 * We DO NOT send:
                 *
                 * export PS1=...
                 *
                 * through term.write().
                 *
                 * Therefore the command cannot appear
                 * inside the terminal.
                 *
                 * \u = username
                 * \A = HH:MM
                 * \w = current working directory
                 * =================================================
                 */

                var terminalEnv =
                    Object.assign(
                        {},
                        process.env,
                        {
                            BASH_ENV:
    							'/etc/zcloud-terminal.bash',
                            HOME:
                                userHome,

                            USER:
                                username,

                            LOGNAME:
                                username,

                            SHELL:
                                '/bin/bash',

                            TERM:
                                'xterm-256color',

                            COLORTERM:
                                'truecolor',

                            /*
                             * =================================================
                             * COLORED PROMPT
                             * =================================================
                             *
                             * Username  = green
                             * @zcloud   = white
                             * Time      = cyan
                             * Directory = blue
                             * >         = yellow
                             */

                            PS1:
                                '\\[\\033[1;32m\\]\\u\\[\\033[0m\\]' +
                                '@\\[\\033[1;37m\\]zcloud\\[\\033[0m\\] ' +
                                '\\[\\033[1;36m\\][\\A]\\[\\033[0m\\] ' +
                                '\\[\\033[1;34m\\]\\w\\[\\033[0m\\]' +
                                '\\[\\033[1;33m\\] $\\[\\033[0m\\] ',

                            /*
                             * =================================================
                             * LS COLORS
                             * =================================================
                             */

                            LS_COLORS:
                                'di=1;34:' +
                                'fi=0:' +
                                'ln=1;36:' +
                                'pi=33:' +
                                'so=1;35:' +
                                'bd=33;1:' +
                                'cd=33;1:' +
                                'or=31;1:' +
                                'mi=31;1:' +
                                'ex=1;32:' +

                                '*.zip=1;31:' +
                                '*.tar=1;31:' +
                                '*.gz=1;31:' +
                                '*.bz2=1;31:' +
                                '*.7z=1;31:' +

                                '*.html=1;32:' +
                                '*.htm=1;32:' +
                                '*.php=1;35:' +
                                '*.js=1;33:' +
                                '*.css=1;36:' +
                                '*.json=1;33:' +
                                '*.txt=0;37:' +

                                '*.jpg=1;35:' +
                                '*.jpeg=1;35:' +
                                '*.png=1;35:' +
                                '*.gif=1;35:' +
                                '*.svg=1;35:'
                        }
                    );


                /*
                 * =================================================
                 * SPAWN BASH
                 * =================================================
                 *
                 * --noprofile
                 * --norc
                 *
                 * Prevent user startup files from replacing
                 * our PS1.
                 *
                 * -i
                 *
                 * Makes Bash interactive.
                 * =================================================
                 */

                try {

                    const jailPath =
                        `/home/jail/${username}`;


                    if (!fs.existsSync(jailPath)) {

                        socket.emit(
                            'output',
                            '\r\n' +
                            'Web Terminal access is not included with your current hosting package.\r\n' +
                            '\r\n' +
                            'Please upgrade your hosting package to access the Web Terminal,\r\n' +
                            'or contact the server administrator for assistance.\r\n' +
                            '\r\n'
                        );

                        return;

                    }


                    term = pty.spawn(
                        '/usr/sbin/jk_chrootlaunch',
                        [
                            '-j',
                            jailPath,

                            '-u',
                            String(uid),

                            '-g',
                            String(gid),

                            '-x',
                            '/bin/bash',

                            '--',
                            '-i'
                        ],
                        {
                            name: 'xterm-256color',

                            cols: 125,

                            rows: 45,

                            cwd:
                                `/home/${username}`,

                            env:
                                terminalEnv
                        }
                    );

                } catch (err) {

                    console.error(
                        'PTY spawn failed:',
                        err
                    );

                    socket.emit(
                        'output',
                        `\r\n[ERROR] ${err.message || err}\r\n`
                    );

                    socket.disconnect();

                    return;
                }

                /*
                 * =================================================
                 * AUTHENTICATION COMPLETE
                 * =================================================
                 */

                authenticated =
                    true;


                /*
                 * =================================================
                 * PTY OUTPUT
                 * =================================================
                 */

                term.on(
                    'data',
                    function (data) {

                        if (
                            socket.connected
                        ) {

                            socket.emit(
                                'output',
                                data
                            );

                        }

                    }
                );


                /*
                 * =================================================
                 * PTY EXIT
                 * =================================================
                 */

                term.on(
                    'exit',
                    function (code, signal) {

                        console.log(
                            'Terminal exited:',
                            username,
                            'code:',
                            code,
                            'signal:',
                            signal
                        );


                        if (
                            socket.connected
                        ) {

                            socket.emit(
                                'output',
                                '\r\n[Process exited]\r\n'
                            );

                            socket.disconnect();

                        }

                    }
                );


                /*
                 * =================================================
                 * READY
                 * =================================================
                 */

                socket.emit(
                    'ready',
                    {
                        username:
                            username
                    }
                );


                console.log(
                    'Terminal ready:',
                    username
                );

            }
        );


        /*
         * =====================================================
         * RAW TERMINAL INPUT
         * =====================================================
         *
         * Browser sends:
         *
         * {
         *     data: "ls"
         * }
         *
         * or:
         *
         * "ls"
         *
         * Both are accepted.
         * =====================================================
         */

        socket.on(
            'input',
            function (data) {

                if (
                    !authenticated ||
                    !term
                ) {

                    return;

                }


                var input =
                    data;


                /*
                 * Handle:
                 *
                 * { data: "ls" }
                 */

                if (
                    data &&
                    typeof data === 'object'
                ) {

                    input =
                        data.data;

                }


                /*
                 * Only strings are accepted.
                 */

                if (
                    typeof input !== 'string'
                ) {

                    return;

                }


                console.log(
                    'PTY INPUT:',
                    JSON.stringify(input)
                );


                try {

                    term.write(
                        input
                    );

                } catch (err) {

                    console.error(
                        'PTY write failed:',
                        err
                    );

                }

            }
        );


        /*
         * =====================================================
         * RESIZE
         * =====================================================
         */

        socket.on(
            'resize',
            function (data) {

                if (
                    !authenticated ||
                    !term ||
                    !data
                ) {

                    return;

                }


                var cols =
                    parseInt(
                        data.cols,
                        10
                    );


                var rows =
                    parseInt(
                        data.rows,
                        10
                    );


                /*
                 * Validate dimensions.
                 */

                if (
                    !Number.isInteger(cols) ||
                    !Number.isInteger(rows)
                ) {

                    return;

                }


                if (
                    cols < 1 ||
                    rows < 1
                ) {

                    return;

                }


                /*
                 * Protect PTY from unreasonable sizes.
                 */

                if (cols > 500) {

                    cols = 500;

                }


                if (rows > 200) {

                    rows = 200;

                }


                try {

                    term.resize(
                        cols,
                        rows
                    );

                } catch (err) {

                    console.error(
                        'PTY resize failed:',
                        err
                    );

                }

            }
        );


        /*
         * =====================================================
         * DISCONNECT
         * =====================================================
         */

        socket.on(
            'disconnect',
            function () {

                console.log(
                    'Web terminal disconnected:',
                    username || 'unknown'
                );


                if (term) {

                    try {

                        term.kill();

                    } catch (err) {

                        console.error(
                            'PTY kill error:',
                            err
                        );

                    }


                    term =
                        null;

                }

            }
        );

    }
);
