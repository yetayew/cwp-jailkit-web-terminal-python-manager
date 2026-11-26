# CWP Python Application Manager

## Overview

This directory documents a proposed Python Application Manager for CWP, inspired by the convenience of the existing Node.js application workflow.

**Status: proposal only.** No completed Python manager implementation is claimed here.

## Proposed features

- Multiple supported Python versions installed side by side.
- Interpreter selection per application.
- Per-application virtual environments.
- Dependency installation using `pip` and `requirements.txt`.
- Support for Django, Flask, FastAPI, and other Python frameworks.
- Start, stop, restart, status, and log controls.
- Entry-point and environment-variable configuration.
- Domain routing through Apache or Nginx.
- Per-account isolation and resource controls.

## Example workflow

1. Create a Python application in the CWP user panel.
2. Select an available Python interpreter.
3. Create an isolated virtual environment.
4. Install project dependencies.
5. Configure the application entry point and environment variables.
6. Start the application under the hosting account's identity.
7. Configure domain access and inspect application logs.

## Design requirements

The manager should not require hosting users to have root access. It should keep dependencies isolated, avoid exposing internal application ports, and ensure users can manage only their own applications and processes.

## Open questions

- Which Python versions should be supported on each CWP operating system?
- How should long-running processes be supervised?
- What Apache/Nginx integration is preferred?
- What per-account limits should administrators be able to configure?
- How should virtual environments and application configuration be backed up?

## Contribution status

This is a planning document for discussion with CWP developers. Add implementation details, tests, and deployment instructions only when those components actually exist.

