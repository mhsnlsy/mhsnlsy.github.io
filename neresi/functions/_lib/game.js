import PHOTOS from "../_data/photos.json";

export const ROUNDS = 8;
export const MAX_PER_ROUND = 1000;
export const BY_ID = Object.fromEntries(PHOTOS.map((p) => [p.id, p]));
export const ALL = PHOTOS;
export const BOUNDS = { latMin: 40.5, latMax: 41.6, lngMin: 28.2, lngMax: 29.8 };

export const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};
export function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export function haversineKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function roundScore(distKm) {
  return Math.round(MAX_PER_ROUND * Math.exp(-distKm / 1.5));
}
export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function ipHashOf(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return (await sha256Hex("neresi:" + ip)).slice(0, 32);
}
export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
