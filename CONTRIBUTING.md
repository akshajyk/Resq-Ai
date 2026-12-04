# Contributing to ResQ

Thanks for taking the time to improve ResQ. This guide covers the local workflow and the checks a pull request should pass.

## Before you start

- Open an issue for anything larger than a small fix so the approach can be discussed first.
- Check existing issues and pull requests to avoid duplicate work.
- Never commit real emergency data, personal contact details or API keys.

## Local setup

```bash
git clone https://github.com/akshajyk/Resq-Ai.git
cd Resq-Ai
npm install
cp example.env .env.local
npm run dev
```

Demo mode needs no external services. For cloud mode, follow the Supabase section in the README.

## Making a change

1. Fork the repository and create a branch from `main`, for example `fix/board-filter`.
2. Keep changes focused. Separate refactors from behavior changes.
3. Match the existing TypeScript, component and styling conventions.
4. Add or update documentation when behavior or configuration changes.
5. Run the checks before opening a pull request:

```bash
npm run typecheck
npm run lint
```

## Pull requests

- Describe the problem and the change, not just the files touched.
- Include reproduction steps for bug fixes.
- Call out schema changes and required environment variables.
- Keep the pull request title short and imperative, for example `Fix assignment release race`.

## Code conventions

- TypeScript strict mode. Avoid `any` in new code.
- Server data access goes through `lib/data`. Do not call Supabase from client components.
- Validate all external input with Zod at the route boundary.
- Use the existing design tokens and components instead of one-off colors or spacing.
- Keep comments for non-obvious decisions only.

## Security

Do not open a public issue for a security problem. Follow [SECURITY.md](SECURITY.md).

By contributing, you agree that your contributions are licensed under the MIT License.
