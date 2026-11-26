
# Python Application Manager Proposal

## Summary

This document proposes a native CWP interface for deploying and managing Python applications, comparable in ease of use to the existing Node.js application workflow.

**Status: proposed feature.** This repository does not claim that the manager has already been implemented.

## Proposed capabilities

### Python versions

- Support multiple Python versions side by side where compatible with the operating system.
- Let each application select a supported interpreter independently.
- Show the selected interpreter and its version in the CWP interface.
- Allow administrators to control which Python versions are available to hosting accounts.

### Environments and dependencies

- Create and remove per-application virtual environments.
- Install dependencies from `requirements.txt` using the selected environment's `pip`.
- Keep application dependencies isolated from system Python and other applications.
- Display installation errors and useful application logs.

### Application lifecycle

- Configure the application root, working directory, entry point, and startup command.
- Start, stop, restart, and inspect application status.
- Configure environment variables securely.
- Support common frameworks such as Django, Flask, and FastAPI.
- Provide appropriate integration with Apache or Nginx for domain-based access.
- Offer a documented mechanism for background workers where supported.

### Hosting controls

- Respect account ownership, permissions, and resource limits.
- Provide per-account application limits if needed by the hosting provider.
- Keep applications isolated from other customers.
- Allow administrators to enable or disable the feature globally and per account.

## Suggested user workflow

1. The user creates a Python application in the CWP panel.
2. The user selects an available Python version.
3. CWP creates an application-specific virtual environment.
4. The user installs dependencies.
5. The user configures the entry point and environment variables.
6. CWP starts the application under the correct account identity.
7. The user maps a domain or application path and reviews logs and status.

## Security considerations

- Do not execute user-supplied commands with root privileges.
- Validate paths and configuration values.
- Keep secrets out of logs and source-control files.
- Apply process, memory, CPU, and filesystem controls.
- Ensure stop/restart operations affect only the application's processes.
- Design reverse-proxy rules to prevent one account from routing into another account's application.
- Document supported deployment models and their limitations.

## Questions for CWP developers

- Which Python versions and operating systems should be supported?
- Should applications run under a dedicated process manager or an existing CWP service?
- Which Apache/Nginx integration model is preferred?
- How should administrators configure resource and application limits?
- Could this be integrated with CWP's existing account isolation mechanisms?

## Acceptance criteria for a future implementation

- A hosting user can create an application without root access.
- Two applications can use different supported Python versions.
- Each application has an isolated virtual environment.
- Users can manage application lifecycle and view logs.
- Domain routing works without exposing internal application ports publicly.
- Access controls prevent cross-account management or file access.
