# CWP Jailkit Web Terminal & Python Application Manager

A community project exploring improved developer tools for **Control Web Panel (CWP)**, including a Jailkit-based web terminal for hosting users and a multi-version Python Application Manager.

The goal is to share practical implementation experience, document security considerations, and encourage discussion with the CWP development team about potential native integration.

## Project Overview

This repository covers two related features.

### 1. Jailkit-Based Web Terminal

A browser-based terminal that allows hosting users to access a command-line environment within their administrator-configured Jailkit environment.

The implementation focuses on:

- Administrator-controlled terminal access.
- Execution within the hosting user's configured jailed environment.
- Integration with CWP hosting accounts.
- Isolation between hosting users.
- Security-conscious terminal access management.

A custom implementation already exists.

See [`web-terminal/README.md`](web-terminal/README.md) for implementation details.

### 2. Multi-Version Python Application Manager

A proposal for managing Python applications in CWP, inspired by the existing Node.js application management workflow.

The proposed functionality includes:

- Support for multiple Python versions.
- Per-application Python version selection.
- Virtual environment creation and management.
- Dependency installation and management.
- Application startup and restart controls.
- Application configuration and environment variables.
- Integration with CWP hosting account management.

**Status:** This component is a feature proposal, not an assertion that a complete Python Application Manager already exists.

See [`python-app-manager/README.md`](python-app-manager/README.md) for the proposal.

## Repository Status

| Component | Status |
|---|---|
| Jailkit-based web terminal | Existing custom implementation |
| Python Application Manager | Feature proposal |
| CWP integration | Proposed; subject to developer review |
| Security documentation | Design guidance; not a security certification |
| Native CWP integration | Not officially implemented or endorsed |

Implementation details and source code for the existing terminal may be documented under `web-terminal/`.

## Documentation

The repository includes documentation covering implementation, integration, security, and proposed features.

- [Web Terminal](docs/web-terminal.md)
- [Jailkit Integration](docs/jailkit-integration.md)
- [Python Application Manager](docs/python-application-manager.md)
- [Security Architecture](docs/security-architecture.md)
- [CWP Feature Proposal](docs/cwp-feature-proposal.md)

Component-specific documentation:

- [Web Terminal README](web-terminal/README.md)
- [Python Application Manager README](python-app-manager/README.md)

## Suggested Repository Structure

```text
cwp-jailkit-web-terminal-python-manager/
├── README.md
├── LICENSE
├── .gitignore
├── docs/
│   ├── web-terminal.md
│   ├── jailkit-integration.md
│   ├── python-application-manager.md
│   ├── security-architecture.md
│   └── cwp-feature-proposal.md
├── web-terminal/
│   └── README.md
├── python-app-manager/
│   └── README.md
└── screenshots/
    └── README.md
```

This structure is a suggested layout. Only files actually committed to the repository should be represented as existing project content.

## Project Goals

- Document the existing Jailkit-based web terminal implementation.
- Encourage secure, administrator-controlled terminal access for hosting users.
- Keep terminal execution within the user's configured jailed environment.
- Propose per-application Python version selection and virtual environment management.
- Explore how Python application management could fit into CWP's existing hosting workflow.
- Collect feedback from CWP developers and hosting administrators.
- Clearly distinguish implemented features from proposals and future work.
- Encourage security reviews and responsible implementation practices.

## Security and Privacy

Security is a core consideration for both proposed and implemented features.

Before deploying or contributing code:

- Restrict terminal access to accounts explicitly authorized by the administrator.
- Ensure terminal processes run under the appropriate hosting account and within its configured jailed environment.
- Review file permissions, process ownership, authentication, session handling, and access controls.
- Avoid exposing root privileges or administrative credentials to hosting users.
- Review how commands, processes, and application dependencies are managed.
- Test changes in a non-production environment before deploying them to production.
- Conduct a security review before exposing the terminal or application manager to hosting customers.

**Important:** This documentation describes implementation approaches and design considerations. It does not constitute a security certification or guarantee that a deployment is secure.

Never commit production secrets, session tokens, private keys, customer information, passwords, or unredacted logs. Review all files before publishing them.

## Compatibility

Compatibility depends on the CWP version, operating system, Jailkit configuration, and the specific implementation.

When reporting compatibility observations or issues, include:

- CWP version.
- Operating system and version.
- Relevant component and configuration.
- Steps to reproduce the issue.
- Relevant logs with sensitive information removed.

Do not assume compatibility with every CWP installation without testing.

## Contributing

Contributions and feedback are welcome.

Useful contributions include:

- Documentation improvements.
- Security reviews and recommendations.
- CWP compatibility observations.
- Bug reports and reproducible test cases.
- Improvements to the existing web terminal.
- Discussion of Python application management requirements.
- Suggestions for potential native CWP integration.

When opening an issue or submitting a pull request, clearly identify whether the contribution concerns the existing implementation or a proposed feature.

Please remove sensitive information from logs, screenshots, configuration files, and examples before sharing them.

## Disclaimer

This is an independent community project and feature proposal. It is not an official CWP product and is not endorsed by the CWP development team unless explicitly stated by them.

CWP and related product names belong to their respective owners.

The project is intended to share implementation experience, explore potential improvements, and encourage technical discussion about developer tools for CWP.
