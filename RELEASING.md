# Release a version

1. Run `pnpm version <version> --no-git-tag-version`, then `pnpm install --lockfile-only` to keep the lockfile in sync.
2. Update the version in the `README.md` install command. If the supported OpenCode range changed, also update the tested OpenCode version and the fallback plugin version in the requirements.
3. Commit `package.json`, `README.md`, and any changes to `pnpm-lock.yaml`.
4. Run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm typecheck`. Merge the version change into the default branch.
5. Tag that commit `v<version>` and push the tag. The `publish.yml` workflow checks that the tag matches `package.json`, then publishes through npm trusted publishing. It skips a version that already exists on npm.

The trusted publisher needs a GitHub-hosted runner and the `id-token: write` permission already declared in `publish.yml`. Never publish from a local checkout or put an npm token in this repository or in GitHub secrets.
