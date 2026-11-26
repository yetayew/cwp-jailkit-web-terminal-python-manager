
# Jailkit Integration

## Purpose

The custom web terminal is designed to work with CWP accounts for which the administrator has enabled Jailkit. The terminal is intended to operate within the corresponding user's jailed environment, rather than providing an unrestricted host shell.

## Expected workflow

1. The CWP administrator enables and configures Jailkit for the hosting account.
2. The terminal feature checks that the account is authorized to use it.
3. The server resolves the account to its trusted operating-system identity and configured jail.
4. The terminal process starts with the account's intended UID/GID and jail restrictions.
5. The session is terminated and cleaned up when the user disconnects or access expires.

The actual jail path and startup mechanism depend on the server's Jailkit configuration. A path such as `/home/jail/<username>` is an example, not a universal path that should be hard-coded.

## Security requirements

- Treat Jailkit enablement as a prerequisite, not as a substitute for terminal authorization.
- Never allow a client to choose an arbitrary username, jail path, executable, or operating-system identity.
- Verify that the user's jail and required runtime files are configured correctly.
- Do not run user commands as root.
- Ensure that the terminal process cannot escape the intended jail through incorrect privileges, mounts, capabilities, or configuration.
- Restrict access to service sockets and prevent one account from attaching to another account's terminal.
- Revalidate access when creating a session; do not rely solely on a short-lived browser value.
- Review the interaction between Jailkit, filesystem permissions, process isolation, and any CWP Cage configuration.

## Testing checklist

- A user without Jailkit enabled cannot open a terminal.
- An authorized jailed user can run permitted commands.
- The session cannot access another account's private files.
- The session does not have unintended root privileges.
- Forged usernames and altered client parameters do not change the authorized account.
- Expired sessions and disconnected clients are rejected or cleaned up.
- Service restarts do not leave stale sockets or reusable credentials.
- The behavior is verified on each supported CWP and operating-system version.

## Deployment notes

Document the actual Jailkit setup, required commands and files, account ownership, and tested CWP versions only after verifying them on a clean test server. Redact hostnames, credentials, customer names, and internal paths that reveal sensitive infrastructure.

Jailkit integration is configuration-sensitive. Do not assume that placing a process in a directory automatically confines it.
