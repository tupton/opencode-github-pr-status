# Release a version

A release has three steps. Pushing a version tag makes CI **stage** the version on npm. The maintainer then **approves** it with two-factor authentication, which makes it installable. Then the maintainer **announces** it with a GitHub release. A green Publish run means "staged", not "published".

Nothing in the docs carries the release version. Update the `README.md` requirements in the change that alters supported OpenCode versions (see `docs/agents/dependencies.md`), not at release time.

## Stage

1. Check out `main`, pull, and confirm the working tree is clean.
2. Run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm typecheck`.
3. Run `npm version <patch|minor|major>`, or `npm version <version>` to pick an exact version. This updates `package.json`, commits, and tags that commit `v<version>`.
4. Push the commit and the tag together: `git push --atomic origin main v<version>`.

The `publish.yml` workflow runs the tests, checks that the tag matches `package.json`, then runs `npm stage publish` through npm trusted publishing.

## Approve

Only the maintainer can do this step: `npm stage approve` and `npm stage reject` both prompt for two-factor authentication. An agent stops after pushing the tag and asks the maintainer to approve.

1. Sign in with `npm login` if `npm whoami` fails.
2. Find the staged version: `npm stage list opencode-github-pr-status`.
3. Optionally inspect it: `npm stage view <stage-id>` or `npm stage download <stage-id>`.
4. Publish it: `npm stage approve <stage-id>`. To discard it instead, run `npm stage reject <stage-id>`.
5. Confirm with `npm view opencode-github-pr-status version`.

## Announce

Create the GitHub release only after the version is on npm, so the release never points at a version that cannot be installed. Create it from the existing tag, either in the GitHub UI or with `gh release create v<version> --verify-tag --generate-notes`. Do not let the release create the tag: the tag already exists and points at the version commit.

## Troubleshooting

- **The Publish run is green but the version is not on npm.** It is staged and waiting for approval.
- **Re-running Publish fails on `npm stage publish`.** The version is already staged; the workflow only skips versions that are fully published. Approve or reject the staged version instead of re-running.
- **The staged contents are wrong.** Reject it, fix the problem on `main`, and release the next patch version. Do not move a pushed tag.
- **The push was rejected because `main` moved.** `--atomic` pushed nothing. Delete the local tag with `git tag -d v<version>`, reset the version commit with `git reset --hard HEAD~1`, pull, and start again.

## Trusted publisher

The npm package settings for `opencode-github-pr-status` hold a GitHub Actions trusted publisher for the `tupton/opencode-github-pr-status` repository and the `publish.yml` workflow file. It must allow `npm stage publish`; allowing `npm publish` as well would let CI skip the approval. Renaming the workflow file or the repository breaks the match until the trusted publisher is updated.

Trusted publishing also needs a GitHub-hosted runner and the `id-token: write` permission already declared in `publish.yml`. Never publish from a local checkout or put an npm token in this repository or in GitHub secrets.
