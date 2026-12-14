import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Host } from "@opencode/plugin/host";

const directory = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("exports only a terminal plugin", () => {
  assert.equal(manifest.exports["./tui"], "./dist/tui.js");
  assert.equal(manifest.exports["."], undefined);
  assert.equal(manifest.exports["./server"], undefined);

  const entrypoints = Host.resolve({ directory, name: manifest.name });
  assert.equal(entrypoints.server, undefined);
  assert.match(entrypoints.tui ?? "", /dist\/tui\.js$/);

  const result = spawnSync("bun", ["-e", `
    import { Host } from "@opencode/plugin/host";
    const { server, tui } = Host.resolve({ directory: process.cwd(), name: "opencode-github-pr-status" });
    if (server || !tui) throw new Error("Not a CLI-only plugin");
    const module = await Host.load(tui);
    if (module.default?.id !== "github-pr-status") throw new Error("Unexpected plugin ID");
  `], {
    cwd: directory,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
});

test("declares and tests the OpenTUI versions of the pinned OpenCode SDK", () => {
  const installed = (name: string) =>
    JSON.parse(readFileSync(join(directory, "node_modules", name, "package.json"), "utf8"));
  const sdk = installed("@opencode/plugin");
  assert.equal(sdk.version, manifest.dependencies["@opencode/plugin"]);
  assert.equal(manifest.devDependencies["@opencode/theme"], sdk.peerDependencies["@opencode/theme"]);

  for (const name of ["@opentui/core", "@opentui/solid"]) {
    // The supported range is a release decision. Change it deliberately, with the README.
    const range: string = manifest.peerDependencies[name];
    assert.equal(range, sdk.peerDependencies[name]);

    const floor = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(range)?.slice(1).map(Number);
    assert.ok(floor, `${name} peer range ${range} is not a plain lower bound`);
    const version: number[] = installed(name).version.split(".").map(Number);
    const difference = version.map((part, index) => part - floor[index]).find((part) => part !== 0) ?? 0;
    assert.ok(difference >= 0, `${name} ${version.join(".")} is outside the peer range ${range}`);
  }
});

test("ships compiled plugin code instead of source files", () => {
  const result = spawnSync("npm", ["pack", "--dry-run", "--json"], {
    cwd: directory,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  const files: { path: string }[] = JSON.parse(result.stdout)[0].files;
  const paths = files.map(({ path }) => path);
  assert.ok(paths.includes("dist/tui.js"));
  assert.ok(!paths.some((path) => path.startsWith("src/")));
  assert.ok(!paths.some((path) => path.startsWith("test/")));
});

test("renders the built TUI from an isolated node_modules directory", () => {
  const fixture = mkdtempSync(join(directory, "node_modules", ".package-render-"));
  try {
    const installed = join(fixture, "node_modules", manifest.name);
    mkdirSync(join(installed, "dist"), { recursive: true });
    writeFileSync(join(installed, "package.json"), JSON.stringify({ type: "module" }));
    cpSync(join(directory, "dist", "tui.js"), join(installed, "dist", "tui.js"));

    // Reproduce npm's separate OpenTUI copy alongside the package's peers.
    const peer = join(fixture, "node_modules", "@opentui", "solid");
    mkdirSync(join(fixture, "node_modules", "@opentui"), { recursive: true });
    cpSync(realpathSync(join(directory, "node_modules", "@opentui", "solid")), peer, { recursive: true });

    const result = spawnSync("bun", [
      "--preload", "@opentui/solid/preload",
      "test/packaged-render.tsx", join(installed, "dist", "tui.js"),
    ], { cwd: directory, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
