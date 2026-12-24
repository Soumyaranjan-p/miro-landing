/**
 * Release download totals from the public GitHub API, so the download
 * counter on the landing page shows a real number instead of a fixed one.
 * The API call is made from the browser; no token is needed for public
 * repositories. The summing helper is pure, so it can be tested.
 */

export const RELEASES_API_URL =
  "https://api.github.com/repos/Soumyaranjan-p/Miro2/releases?per_page=100";

/** Sum `asset.download_count` across a releases payload. */
export function totalAssetDownloads(releases: unknown): number {
  if (!Array.isArray(releases)) return 0;
  let total = 0;
  for (const release of releases) {
    if (!release || typeof release !== "object") continue;
    const assets = (release as { assets?: unknown }).assets;
    if (!Array.isArray(assets)) continue;
    for (const asset of assets) {
      if (!asset || typeof asset !== "object") continue;
      const count = (asset as { download_count?: unknown }).download_count;
      if (typeof count === "number" && Number.isFinite(count) && count > 0) {
        total += count;
      }
    }
  }
  return total;
}

export async function fetchReleaseDownloads(
  signal?: AbortSignal,
): Promise<number> {
  const response = await fetch(RELEASES_API_URL, {
    headers: { Accept: "application/vnd.github+json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`GitHub releases request failed: ${response.status}`);
  }
  return totalAssetDownloads(await response.json());
}
