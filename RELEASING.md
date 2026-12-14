# Release a version

A release has two halves. Pushing a tag makes CI **stage** the version on npm. The version is not installable until the maintainer **approves** it with two-factor authentication. A green Publish run therefore means "staged", not "published".

## Stage

1. Run `pnpm version <version> --no-git-tag-version`, then `pnpm install --lockfile-only` to keep the lockfile in sync.
2. Update the version in the `README.md` install command. If the supported OpenCode range changed, also update the tested OpenCode version and the fallback plugin version in the requirements.
3. Commit `package.json`, `README.md`, and any changes to `pnpm-lock.yaml`.
4. Run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm typecheck`. Merge the version change into the default branch.
5. Tag that commit `v<version>` and push the tag. The `publish.yml` workflow checks that the tag matches `package.json`, then runs `npm stage publish` through npm trusted publishing.

## Approve

Only the maintainer can do this step: it prompts for two-factor authentication. An agent stops after staging and asks the maintainer to approve.

1. Sign in with `npm login` if `npm whoami` fails.
2. Find the staged version: `npm stage list opencode-github-pr-status`.
3. Optionally inspect it: `npm stage view <stage-id>` or `npm stage download <stage-id>`.
4. Publish it: `npm stage approve <stage-id>`. To discard it instead, run `npm stage reject <stage-id>`.
5. Confirm with `npm view opencode-github-pr-status version`.

## Troubleshooting

- **The Publish run is green but the version is not on npm.** It is staged and waiting for approval.
- **Re-running Publish fails on `npm stage publish`.** The version is already staged; the workflow only skips versions that are fully published. Approve or reject the staged version instead of re-running.
- **The staged contents are wrong.** Reject it, fix the problem, and stage again.

Trusted publishing needs a GitHub-hosted runner and the `id-token: write` permission already declared in `publish.yml`. Never publish from a local checkout or put an npm token in this repository or in GitHub secrets.
