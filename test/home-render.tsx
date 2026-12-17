/** @jsxImportSource @opentui/solid */

// Renders the built plugin on the home route: no session, only the TUI's location.
// Usage: bun --preload @opentui/solid/preload test/home-render.tsx <dist/tui.js> <directory>

import { testRender } from "@opentui/solid";
import { RGBA } from "@opentui/core";
import { ensureRuntimePluginSupport } from "@opentui/solid/runtime-plugin-support/configure";
import * as tui from "@opencode/plugin/tui";

ensureRuntimePluginSupport({ additional: { "@opencode/plugin/tui": tui } });

const [entry, directory] = process.argv.slice(2);
const { default: plugin } = await import(entry);

type Slot = { append?: string; render: (input: any) => any };
type Command = { id: string; run: () => unknown };
const slots: Slot[] = [];
const layers: Array<() => { commands: Command[] }> = [];
const toasts: Array<{ variant?: string; message: string }> = [];
const color = RGBA.fromInts(200, 200, 200);
const tone = { base: color };

const cleanup = plugin.setup({
  location: { directory },
  ui: {
    slot: (slot: Slot) => {
      slots.push(slot);
      return () => {};
    },
    router: { current: () => ({ type: "home" }) },
    toast: { show: (toast: (typeof toasts)[number]) => toasts.push(toast) },
  },
  keymap: { layer: (factory: (typeof layers)[number]) => layers.push(factory) },
  data: {
    on: () => () => {},
    session: { get: () => undefined },
    location: { default: () => ({ directory }) },
  },
  theme: {
    text: {
      base: color,
      muted: color,
      faint: color,
      action: { primary: tone },
      feedback: { success: tone, error: tone, warning: tone },
    },
    hue: { accent: { 400: color } },
  },
});

const fail = (message: string): never => {
  throw new Error(message);
};
const footer = slots.find((slot) => slot.append === "prompt.footer.status") ?? fail("No prompt footer slot");
const app = slots.find((slot) => slot.append === "app") ?? fail("No app slot");

const view = await testRender(() => (
  <box width="100%" flexDirection="row">
    <text>footer </text>
    {footer.render({ sessionID: undefined, mode: "normal", showDetails: true })}
    {app.render({})}
  </box>
), { width: 40, height: 1 });

try {
  let frame = "";
  for (let attempt = 0; attempt < 40 && !frame.includes("PR #42"); attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    await view.renderOnce();
    frame = view.captureCharFrame();
  }
  if (!frame.includes("PR #42")) fail(`Home footer did not show the PR: ${JSON.stringify(frame.trim())}`);

  const refresh = layers.flatMap((layer) => layer().commands).find((command) => command.id === "github-pr.refresh")
    ?? fail("No refresh command");
  await refresh.run();
  const toast = toasts.at(-1);
  if (toast?.variant !== "success" || toast.message !== "Refreshed PR #42") {
    fail(`Refresh on home did not refresh the PR: ${JSON.stringify(toasts)}`);
  }
} finally {
  view.renderer.destroy();
  cleanup();
}
