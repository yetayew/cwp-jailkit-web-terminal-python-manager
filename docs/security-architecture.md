
# Security Architecture and Review Checklist

## Purpose

This document lists security principles for a browser-based terminal and a proposed Python application manager in a multi-tenant hosting environment.

It is a design checklist, not a claim of certification or a substitute for a security audit.

## Trust boundaries

1. **Browser:** untrusted input. A browser-supplied username, path, command, or role must not determine authorization.
2. **CWP session and PHP integration:** should establish the authenticated user context using server-side validation.
3. **Terminal service:** should accept only authorized sessions and map them to a trusted account identity.
4. **Operating-system account and jail:** should enforce filesystem and process boundaries.
5. **Application runtime:** each user's applications and dependencies should remain separate from other users and the host system.
6. **Administrator controls:** should determine which accounts may use terminal and application-management features.

## Authentication and authorization

- Use server-side authentication; never trust a client-provided username as proof of identity.
- Use short-lived, scoped credentials only where necessary, and protect them from disclosure and replay.
- Validate the origin and authorization of WebSocket connections.
- Deny access by default when a session cannot be validated.
- Check account eligibility, including the administrator's terminal-access setting and Jailkit prerequisite.
- Do not expose administrative functions through user-facing endpoints.

## Process isolation

- Run commands and applications with the intended non-root account identity.
- Apply the configured jail and verify that its restrictions are effective.
- Do not assume that a chroot or directory alone is a complete security boundary.
- Restrict process, memory, CPU, disk, and file-descriptor usage where supported.
- Ensure one user cannot signal, inspect, or attach to another user's processes.
- Ensure stop/restart operations target only processes owned by the authorized account or application.

## Socket and network security

- Restrict Unix socket ownership and permissions to the minimum required.
- Keep internal application ports private unless explicitly exposed through a proxy.
- Use encrypted browser connections in production.
- Avoid logging session tokens, passwords, private keys, or sensitive terminal contents.
- Apply timeouts and connection limits.

## Python application security

- Use per-application virtual environments.
- Avoid modifying system Python packages for an individual application.
- Validate paths and avoid unsafe shell interpolation.
- Protect environment variables and configuration secrets.
- Limit application access to other accounts' files and sockets.
- Review package installation and application startup behavior.

## Verification before production

- Test negative authorization cases, not only successful login.
- Test forged account identifiers and path traversal attempts.
- Test cross-account file and process access.
- Test expired sessions, reconnects, and service restarts.
- Review dependencies and update procedures.
- Record the exact CWP, OS, Node.js, `node-pty`, Jailkit, and runtime versions tested.
- Obtain an independent security review before describing the implementation as production-secure.

## Responsible disclosure

Do not publish exploitable vulnerabilities, customer information, secrets, or unredacted logs in public issues. Contact the relevant maintainers privately for sensitive findings.
