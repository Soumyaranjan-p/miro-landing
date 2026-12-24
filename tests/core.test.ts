import assert from "node:assert/strict";
import { test } from "node:test";

import { averageOf, localDayString } from "../app/miro/app/calc.ts";
import {
  formatBytes,
  formatCount,
  formatDuration,
  formatDue,
  formatFocusMs,
  formatLiters,
  formatTokenCount,
  formatTokens,
  formatWaterMl,
} from "../app/miro/app/format.ts";
import { tileWindows, type SimWindow } from "../app/miro/desktop/simwindows.ts";
import {
  RELEASES_API_URL,
  fetchReleaseDownloads,
  totalAssetDownloads,
} from "../app/lib/download-stats.ts";

test("formatDuration renders minutes or hours:minutes:seconds", () => {
  assert.equal(formatDuration(0), "0:00");
  assert.equal(formatDuration(65_000), "1:05");
  assert.equal(formatDuration(3_661_000), "1:01:01");
  assert.equal(formatDuration(-5), "0:00");
});

test("formatBytes handles folders and binary units", () => {
  assert.equal(formatBytes(null), "Folder");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2.0 KB");
  assert.equal(formatBytes(10 * 1024 * 1024), "10 MB");
  assert.equal(formatBytes(1.5 * 1024 * 1024 * 1024), "1.5 GB");
});

test("formatLiters, formatFocusMs and formatWaterMl", () => {
  assert.equal(formatLiters(1500), "1.5");
  assert.equal(formatFocusMs(3_900_000), "1h 05m");
  assert.equal(formatFocusMs(270_000), "5m");
  assert.equal(formatWaterMl(750), "750 ml");
  assert.equal(formatWaterMl(1000), "1 L");
  assert.equal(formatWaterMl(1250), "1.3 L");
});

test("token and count formatting keeps precision only when useful", () => {
  assert.equal(formatTokenCount(999), "999");
  assert.equal(formatTokenCount(2500), "3K");
  assert.equal(formatTokens(500), "1K");
  assert.equal(formatTokens(1_500_000), "1.5M");
  assert.equal(formatTokens(2_000_000), "2M");
  assert.equal(formatTokens(120_000_000), "120M");
  assert.equal(formatCount(4.04), "4");
  assert.equal(formatCount(4.25), "4.3");
});

test("formatDue is empty for null and a clock time otherwise", () => {
  assert.equal(formatDue(null), "");
  assert.match(formatDue(Date.UTC(2026, 0, 5, 12, 0)), /^\d{2}:\d{2}$/);
});

test("averageOf uses the first seven known values and needs three", () => {
  assert.equal(averageOf([1, 2, 3, 4, 5, 6, 7, 8]), 4);
  assert.equal(averageOf([1, 2, null]), null);
  assert.equal(averageOf([1, 2, 3, null]), 2);
  assert.equal(averageOf([]), null);
});

test("localDayString pads month and day", () => {
  assert.equal(localDayString(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(localDayString(new Date(2026, 11, 31, 0, 0)), "2026-12-31");
});

test("totalAssetDownloads sums numeric asset counts safely", () => {
  const payload = [
    {
      assets: [
        { download_count: 10 },
        { download_count: 5 },
        { download_count: -3 },
        { download_count: "7" },
        null,
      ],
    },
    { assets: [{ download_count: 2 }] },
    { assets: "bad" },
    null,
  ];
  assert.equal(totalAssetDownloads(payload), 17);
  assert.equal(totalAssetDownloads(null), 0);
  assert.equal(totalAssetDownloads({}), 0);
  assert.equal(totalAssetDownloads([]), 0);
});

test("fetchReleaseDownloads returns the sum or throws on HTTP error", async () => {
  const original = globalThis.fetch;
  try {
    let requested = "";
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      requested = String(input);
      return new Response(
        JSON.stringify([{ assets: [{ download_count: 4 }] }]),
        { status: 200 },
      );
    }) as typeof fetch;
    assert.equal(await fetchReleaseDownloads(), 4);
    assert.equal(requested, RELEASES_API_URL);

    globalThis.fetch = (async () =>
      new Response("rate limited", { status: 403 })) as typeof fetch;
    await assert.rejects(fetchReleaseDownloads(), /403/);
  } finally {
    globalThis.fetch = original;
  }
});

const win = (overrides: Partial<SimWindow>): SimWindow => ({
  id: "w",
  app: "edge",
  process: "msedge.exe",
  title: "Window",
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  z: 1,
  minimized: false,
  closed: false,
  minW: 300,
  minH: 200,
  ...overrides,
});

test("tileWindows places open windows into panes and skips closed ones", () => {
  const windows = [
    win({ id: "a" }),
    win({ id: "b", closed: true }),
    win({ id: "c", minW: 1200, minH: 800 }),
  ];
  const result = tileWindows(
    windows,
    [
      { x: 0, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 1 },
    ],
    8,
  );
  assert.equal(result.moved, 1);
  assert.deepEqual(result.tiledIds, ["a"]);
  assert.deepEqual(result.unfit, ["msedge"]);
  const a = result.windows.find((item) => item.id === "a")!;
  assert.equal(a.x, 0);
  assert.equal(a.y, 0);
  assert.equal(a.w, 636);
  assert.equal(a.h, 752);
  const closed = result.windows.find((item) => item.id === "b")!;
  assert.equal(closed.closed, true);
});
