# ActionPin

ActionPin is a GitHub-native workflow hardening product for small engineering teams.

It helps teams scan GitHub Actions workflows, explain security risks, open remediation pull requests, and block unsafe workflow changes before they merge.

## Monorepo layout

- `apps/web`: Next.js application
- `apps/api`: API service
- `apps/worker`: background jobs and GitHub processing
- `packages/*`: shared libraries for billing, config, database access, queueing, rules, AI, and UI

## Local development

Requirements:

- `node >= 20`
- `pnpm 9`

Common commands:

```bash
pnpm install
pnpm dev
pnpm test
pnpm lint
pnpm typecheck
```

## License

This project is licensed under the GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`). See [LICENSE](/Users/calin/Dev/ActionPin/LICENSE).

If you modify ActionPin and make it available for users over a network, the AGPL requires you to offer the corresponding source code for that running version to those users.
