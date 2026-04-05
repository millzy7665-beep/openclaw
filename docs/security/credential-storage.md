---
title:
  page: "Credential Storage Security"
  nav: "Credential Storage"
description:
  main: "Security guidance for the ~/.nemoclaw/credentials.json file, including file permissions, rotation, and best practices."
  agent: "Documents security guidance for credential storage at ~/.nemoclaw/credentials.json. Use when reviewing credential security, file permissions, or key rotation practices."
keywords: ["nemoclaw credential storage", "credentials.json security permissions"]
topics: ["generative_ai", "ai_agents"]
tags: ["nemoclaw", "security", "credentials"]
content:
  type: reference
  difficulty: technical_beginner
  audience: ["developer", "engineer", "security_engineer"]
status: published
---

<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
  SPDX-License-Identifier: Apache-2.0
-->

# Credential Storage Security

NemoClaw stores API keys and tokens on disk at `~/.nemoclaw/credentials.json`.
This page covers the file layout, permission model, and best practices for securing, rotating, and auditing stored credentials.

## Location

NemoClaw stores provider API keys and tokens at:

```text
~/.nemoclaw/credentials.json    (mode 0600, owner-only read/write)
```

The directory `~/.nemoclaw/` is created with mode `0700` (owner-only access).

## Plaintext Warning

Credentials are stored as **plaintext JSON**.
The file relies on Unix file permissions (`0600`) for access control.
There is no encryption at rest.

```json
{
  "NVIDIA_API_KEY": "nvapi-...",
  "GITHUB_TOKEN": "ghp_...",
  "ANTHROPIC_API_KEY": "sk-ant-..."
}
```

NemoClaw enforces `0600` permissions on every write (see `bin/lib/credentials.js`).
The CLI also rejects unsafe `HOME` directories (`/tmp`, `/var/tmp`, `/dev/shm`, `/`) to prevent credential storage in world-readable locations.

## Security Recommendations

### File Permissions

Verify that permissions are correct:

```console
$ ls -la ~/.nemoclaw/credentials.json
# Expected: -rw------- 1 <user> <group> ... credentials.json
```

If permissions are wrong, fix them:

```console
$ chmod 700 ~/.nemoclaw && chmod 600 ~/.nemoclaw/credentials.json
```

### Do Not Commit to Version Control

Add `~/.nemoclaw/` to your global gitignore:

```console
$ echo '.nemoclaw/' >> ~/.gitignore_global
$ git config --global core.excludesFile ~/.gitignore_global
```

### Exclude from Backups and Cloud Sync

Prevent credential files from being copied to less-secure locations:

```console
$ echo '.nemoclaw/' >> ~/.backupignore
```

If using Dropbox, iCloud, or similar cloud sync services, exclude the directory from syncing.

### Use Environment Variables in CI/CD

For CI/CD pipelines, prefer environment variables over stored credentials.
NemoClaw checks environment variables first before reading `credentials.json` (see `bin/lib/credentials.js`):

```console
$ export NVIDIA_API_KEY=nvapi-...
$ nemoclaw onboard
```

### Rotate Keys Regularly

Use API keys with expiration where possible.
Rotate long-lived keys quarterly at minimum.

## Credential Rotation

Re-run onboarding to update stored keys:

```console
$ nemoclaw onboard
```

Or edit the file directly (permissions are preserved on save by the CLI):

```console
$ vi ~/.nemoclaw/credentials.json
```

## Deleting Credentials

Remove all stored credentials:

```console
$ rm ~/.nemoclaw/credentials.json
```

Remove all NemoClaw configuration and credentials:

```console
$ rm -rf ~/.nemoclaw/
```

## Audit

Check current file permissions and ownership:

```console
$ ls -la ~/.nemoclaw/
$ ls -la ~/.nemoclaw/credentials.json
```

Expected output:

```text
drwx------  ... .nemoclaw/
-rw-------  ... credentials.json
```

## Next Steps

- [Architecture](../reference/architecture.md) for the full host-side state and config reference.
- [Security Best Practices](best-practices.md) for the complete security controls framework.
