# Contributing

## Development workflow

1. Install dependencies with `pnpm install`.
2. Copy `.env.example` to `.env`.
3. Run `pnpm --filter @workspace/db db:migrate`.
4. Start the workspace with `pnpm dev`.

## Before opening a pull request

Run:

```bash
pnpm lint
pnpm test
pnpm typecheck
```

## Scope expectations

- Keep changes narrowly scoped to the issue being solved.
- Reuse shared helpers and existing package boundaries where possible.
- Avoid drive-by refactors in unrelated files.
- Update docs when behavior, setup, or deployment steps change.

## Pull requests

- Explain the user-facing or operational change.
- Call out new environment variables, migrations, or deploy steps.
- Include screenshots for meaningful UI changes.

## Security

Do not open public issues for security vulnerabilities. Follow [SECURITY.md](/Users/calin/Dev/ActionPin/SECURITY.md).
