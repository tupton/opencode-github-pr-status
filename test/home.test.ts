import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const directory = fileURLToPath(new URL("..", import.meta.url));

test("shows the pull request indicator for the TUI location before a session exists", { timeout: 15_000 }, () => {
  const fixture = mkdtempSync(join(tmpdir(), "github-pr-status-home-"));
  try {
    const project = join(fixture, "project");
    mkdirSync(project);
    const init = spawnSync("git", ["init", "--quiet", "--initial-branch", "feature-home"], { cwd: project, encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);

    // A stand-in GitHub CLI so the test needs no network or credentials.
    const bin = join(fixture, "bin");
    mkdirSync(bin);
    const pullRequest = JSON.stringify({
      number: 42,
      url: "https://github.com/example/project/pull/42",
      isDraft: false,
      state: "OPEN",
      mergeable: "MERGEABLE",
      reviewDecision: "",
      reviewRequests: [],
      statusCheckRollup: [],
    });
    writeFileSync(join(bin, "gh"), `#!/bin/sh\n[ "$1 $2 $3" = "pr view --json" ] || exit 1\necho '${pullRequest}'\n`);
    chmodSync(join(bin, "gh"), 0o755);

    const result = spawnSync("bun", [
      "--preload", "@opentui/solid/preload",
      "test/home-render.tsx", join(directory, "dist", "tui.js"), project,
    ], {
      cwd: directory,
      encoding: "utf8",
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
    });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
