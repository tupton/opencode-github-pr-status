# Dependencies

## Dependabot pull requests

`.github/dependabot.yml` opens weekly grouped pull requests, each at least seven days behind the release it picks up:

- **opencode**: `@opencode/*`, `@opentui/*`, and `solid-js` move together.
- **dev-dependencies**: every other development dependency.
- **actions**: all GitHub Actions, pinned by commit SHA with the version in a trailing comment.

Merging is the maintainer's decision. When asked to work on one, diagnose the failing check and push the fix to the Dependabot branch, or open a replacement pull request and say which one it supersedes. Stop there and report.

These pull requests are not triage requests; the request-surface flag in `issue-tracker.md` stays `no`.

## The OpenCode group

`test/package.test.ts` ties the `@opencode/*` and `@opentui/*` versions together, so change them as a set. It does not check `solid-js`.

- `@opencode/theme` equals the `@opencode/theme` peer version of the pinned `@opencode/plugin`.
- The `@opentui/*` peer ranges in `package.json` equal the ranges `@opencode/plugin` declares, and the installed `@opentui/*` versions fall inside them.

Any `@opencode/plugin` bump changes the OpenCode version the plugin is tested with: update that version in the `README.md` requirements in the same change.

A changed peer range also changes which OpenCode releases the plugin supports. That is a release decision: update the minimum OpenCode version and the fallback plugin version in the `README.md` requirements too.

## Audit failures

The Audit workflow runs `pnpm audit --audit-level high` on pushes to `main`, on pull requests, and every Monday. It exists because Dependabot cannot open security updates for transitive dependencies in a pnpm lockfile, so a red Audit run needs a manual fix. Prefer the first of these that clears it:

1. Bump the direct dependency that pulls in the vulnerable package.
2. Regenerate the lockfile so the transitive dependency resolves to a patched version.
3. Add an `overrides` entry in `pnpm-workspace.yaml`, scoped to the vulnerable range as the existing entries are.

Done when `pnpm audit --audit-level high`, `pnpm test`, and `pnpm typecheck` all pass.

## pnpm version

The `packageManager` field in `package.json` is the source of truth; CI reads it. Keep `mise.toml` equal to it.
