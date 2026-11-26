# CWP Jailkit Web Terminal & Python Application Manager

A community proposal and reference project for improving developer tools in Control Web Panel (CWP).

This repository covers two related ideas:

1. **Jailkit-based Web Terminal** — a browser-based terminal for hosting users, with access controlled by the administrator and terminal processes running within the user's configured jailed environment. A custom implementation already exists; see [`web-terminal/README.md`](web-terminal/README.md).
2. **Multi-Version Python Application Manager** — a proposal for managing Python applications in CWP in a way comparable to the existing Node.js application workflow. This is a proposal unless explicitly marked otherwise; see [`python-app-manager/README.md`](python-app-manager/README.md).

The goal is to share implementation experience, document security considerations, and invite discussion with the CWP development team about potential native integration.

## Repository status

| Component | Status |
|---|---|
| Jailkit-based web terminal | Existing custom implementation; details and source files may be added under `web-terminal/` |
| Python Application Manager | Feature proposal; not represented as an existing implementation |
| CWP integration | Proposed; subject to review by the CWP developers |
| Security documentation | Design guidance; not a security certification |

## Documentation

- [Web terminal](docs/web-terminal.md)
- [Jailkit integration](docs/jailkit-integration.md)
- [Python Application Manager](docs/python-application-manager.md)
- [Security architecture](docs/security-architecture.md)
- [CWP feature proposal](docs/cwp-feature-proposal.md)

## Suggested repository layout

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

## Goals

- Document the existing terminal approach and its Jailkit dependency.
- Encourage secure, administrator-controlled terminal access for hosting users.
- Propose per-application Python version selection and virtual environments.
- Collect feedback from CWP developers and hosting administrators.
- Keep the proposal clear about what is implemented, planned, or still under discussion.

## Security and privacy

Do not commit production secrets, session tokens, private keys, customer data, internal hostnames, or unredacted logs. Review all files before publishing. Avoid publishing installation commands that could expose a production server or weaken isolation.

The documentation describes a design and does not guarantee that a deployment is secure. Test any implementation in a non-production environment and obtain a security review before production use.

## Contributing

Issues and pull requests are welcome for documentation improvements, security review, compatibility notes, and feature discussion. Please include the CWP version and operating system when reporting compatibility observations, and never include sensitive server data.

## Disclaimer

This is an independent community project and feature proposal. It is not an official CWP product and is not endorsed by the CWP development team unless they explicitly state otherwise. CWP and related product names belong to their respective owners.
