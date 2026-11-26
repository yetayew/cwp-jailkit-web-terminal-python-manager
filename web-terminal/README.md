# CWP Jailkit Web Terminal

## Overview

This directory is intended for the source code and documentation of the author's existing custom browser-based terminal for CWP hosting users.

The current implementation uses Node.js and `node-pty`. The intended operating model is that the administrator enables Jailkit for an account and the terminal runs inside that account's jailed environment.

## Status

**Existing custom implementation.** The complete source code and reproducible setup instructions have not necessarily been included in this repository yet. Do not treat this directory as installable until those files and instructions have been added and tested.

## Intended components

- CWP user-panel integration.
- Server-side session validation and authorization.
- Node.js terminal service.
- `node-pty` pseudo-terminal handling.
- Browser terminal client and WebSocket transport.
- Jailkit-aware process startup and account isolation.

Update this list to match the actual code before release.

## Security expectations

- Derive the account identity from trusted server-side authentication.
- Do not trust a browser-supplied username or secret as authorization.
- Run the terminal as the correct non-root account and within its configured jail.
- Restrict service sockets and WebSocket access.
- Handle session expiration, disconnection, process cleanup, and resource limits.
- Never publish production credentials, session tokens, private keys, or customer data.

## Planned documentation

When publishing the implementation, include:

- Supported CWP and operating-system versions.
- Required Node.js and `node-pty` versions.
- Installation and removal steps.
- Jailkit prerequisites and configuration.
- Service and socket permissions.
- Reverse-proxy/WebSocket configuration.
- Troubleshooting and security testing results.

## Disclaimer

This is an independent custom implementation and is not an official CWP component unless explicitly adopted by CWP.

