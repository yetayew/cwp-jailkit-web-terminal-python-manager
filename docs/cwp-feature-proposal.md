# CWP Feature Proposal

## Title

Native Jailkit-Based User Web Terminal and Multi-Version Python Application Manager

## Summary

This proposal asks the CWP development team to consider two developer-focused capabilities:

1. A browser-based terminal for hosting users, gated by administrator settings and integrated with Jailkit.
2. A Python Application Manager with multiple Python versions, virtual environments, dependency installation, lifecycle controls, and domain integration.

The author has developed a custom web terminal for their own CWP hosting environment. The existing implementation uses Node.js and `node-pty`, with terminal sessions intended to run in the user's configured Jailkit environment when Jailkit is enabled for that account.

The Python Application Manager is a proposal for future development, not an existing feature in this repository.

## Why these features would help

Hosting customers increasingly deploy applications that need command-line access and application-specific runtimes. Native CWP support could reduce manual administration, make the user experience more consistent, and let hosting providers manage access centrally.

## Requested web terminal capabilities

- User-panel integration.
- Administrator-controlled enablement per account and/or globally.
- Jailkit prerequisite and correct account UID/GID enforcement.
- Server-side authentication and authorization.
- Secure WebSocket handling.
- Session timeouts, resource limits, and process cleanup.
- Clear status and error messages for users and administrators.

## Requested Python capabilities

- Multiple supported Python versions.
- Per-application interpreter selection.
- Per-application virtual environments.
- `pip` and `requirements.txt` support.
- Django, Flask, FastAPI, and other common frameworks.
- Application start, stop, restart, status, and logs.
- Environment variables and entry-point configuration.
- Apache/Nginx domain integration.
- Per-account isolation and resource controls.

## Suggested implementation approach

1. Discuss supported architectures and security requirements with CWP maintainers.
2. Review the existing custom terminal implementation as a possible reference.
3. Agree on authentication, Jailkit integration, and account isolation expectations.
4. Prototype on a non-production CWP installation.
5. Test supported CWP and operating-system versions.
6. Document installation, administration, troubleshooting, and upgrade procedures.

## Questions for maintainers

- Is a native Jailkit-integrated terminal planned or already under consideration?
- Is there a preferred way to contribute a reference implementation or integration proposal?
- Would the team consider a Python manager comparable to Node.js application support?
- What packaging, compatibility, testing, and security review requirements would apply?

## Scope and disclaimer

This is an independent proposal, not an official CWP roadmap item. The author does not claim that CWP has accepted or endorsed these features.

