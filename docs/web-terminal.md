# Web Terminal

## Overview

This document describes a custom browser-based terminal developed for hosting users in a CWP environment.

The implementation uses a Node.js service and `node-pty` to provide interactive terminal sessions through the browser. Access is intended for accounts for which the administrator has enabled Jailkit, and the terminal process is intended to run inside that account's jailed environment.

This document records the intended architecture. Confirm actual behavior against the implementation and deployment before relying on it.

## Intended user experience

- A hosting user opens the terminal from the CWP user panel.
- The server authenticates the user using trusted server-side session information.
- The service checks that terminal access is enabled for the account.
- A terminal session is started under the account's operating-system identity and within its configured jail.
- The browser exchanges terminal input and output with the server over an authenticated connection.
- The session can be closed and its resources cleaned up.

## Main components

- **CWP PHP integration:** presents the terminal entry point in the user panel and obtains the authenticated account context.
- **Node.js terminal service:** manages terminal connections and session lifecycle.
- **`node-pty`:** provides the pseudo-terminal interface.
- **Jailkit:** supplies the account's jailed environment when enabled and correctly configured.
- **Browser terminal client:** displays terminal output and sends user input.

## Important implementation requirements

- Do not trust a username, account ID, path, or authorization decision supplied by the browser.
- Authenticate and authorize every terminal connection on the server.
- Derive the account identity from a trusted CWP session or a securely validated server-side credential.
- Run commands with the intended account UID/GID and inside the correct jail; a directory path alone is not proof of isolation.
- Validate WebSocket origin and connection authorization.
- Restrict access to the terminal service and its Unix socket.
- Apply session timeouts, resource limits, and cleanup for disconnected clients.
- Log security-relevant events without recording passwords, tokens, or terminal secrets.

## Current status

The author has an existing custom implementation. The source code, deployment instructions, supported versions, and verification results should be added here before this repository is treated as a reproducible installation guide.

## Scope

This project documents the implementation and proposes possible native CWP integration. It does not claim that the terminal is part of CWP by default or that the design has been independently security audited.

