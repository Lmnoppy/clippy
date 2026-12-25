/** Tells the server about a download or share without holding anything up. */
export function countEvent(slug: string, kind: "download" | "share") {
  navigator.sendBeacon(`/api/clips/${slug}/events?kind=${kind}`);
}
