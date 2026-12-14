## Development

Scripts are in `package.json`; run them with pnpm. `pnpm build` and `pnpm test` need Bun, which `mise.toml` does not install.

- Verify a change with both `pnpm test` and `pnpm typecheck`. Neither covers the other: Bun runs the tests without type checking.
- `pnpm test` rebuilds `dist/` first, and `test/package.test.ts` exercises that build as an installed package, so a build error surfaces as a test failure.
- Tests inject `RunCommand`, so they need neither GitHub credentials nor a pull request.

### Dependencies

Dependabot and the Audit workflow manage updates. Read `docs/agents/dependencies.md` before changing a dependency version, working on a Dependabot pull request, or fixing a failed Audit run.

### Releases

Follow `RELEASING.md`. Releasing ends with an npm approval that only the maintainer can give.

## Agent skills

### Issue tracker

Track issues in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five default triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout. See `docs/agents/domain.md`.
