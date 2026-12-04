# Security policy

## Supported versions

The latest commit on `main` receives security fixes. Older revisions are not maintained.

## Reporting a vulnerability

Do not open a public issue for a vulnerability.

Use GitHub's private vulnerability reporting on the repository (Security > Advisories > Report a vulnerability) or email contact@akshajtyagi.cv. Include affected routes or files, reproduction steps and impact. You should receive a response within a few days.

## Scope

In scope:

- Authentication or authorization bypass
- Exposure of reporter contact details or volunteer personal data
- SQL injection, cross-site scripting or request forgery
- Storage or service role key exposure
- Privilege escalation to admin

Out of scope:

- Missing hardening headers without a demonstrated impact
- Rate limits that only affect unrealistic traffic volumes
- Findings that require a compromised device or browser extension

## Safe harbor

Good-faith research on your own deployment is welcome. Do not access, modify or publish other people's data, and do not run denial-of-service tests.
