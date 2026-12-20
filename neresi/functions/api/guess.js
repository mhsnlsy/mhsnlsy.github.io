// Bir turun tahminini kaydeder; puanı ve gerçek konumu sunucu hesaplayıp döndürür.
import { ROUNDS, BY_ID, BOUNDS, json, haversineKm, roundScore } from "../_lib/game.js";

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Geçersiz istek." }, 400); }
  const gameId = body && body.game;
  const lat = Number(body && body.lat), lng = Number(body && body.lng);
  if (typeof gameId !== "string" || !/^[0-9a-f]{32}$/.test(gameId)) return json({ error: "Geçersiz oyun." }, 400);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < BOUNDS.latMin || lat > BOUNDS.latMax || lng < BOUNDS.lngMin || lng > BOUNDS.lngMax) {
    return json({ error: "Geçersiz tahmin." }, 400);
  }
  const row = await env.DB.prepare("SELECT ids, guesses FROM games WHERE id = ?1").bind(gameId).first();
  if (!row) return json({ error: "Oyun bulunamadı." }, 404);
  const ids = JSON.parse(row.ids);
  const guesses = JSON.parse(row.guesses);
  if (guesses.length >= ids.length) return json({ error: "Oyun bitti." }, 409);
  const round = guesses.length;
  // Sıra uyumsuzluğunu (çift tıklama vb.) ele: istemci hangi turu sandığını söylerse doğrula.
  if (body.round !== undefined && body.round !== round) return json({ error: "Tur uyuşmuyor." }, 409);
  const p = BY_ID[ids[round]];
  const km = haversineKm({ lat, lng }, p);
  const points = roundScore(km);
  guesses.push({ lat, lng, points });
  // Koşullu güncelleme: aynı tur iki kez kaydedilemez.
  const upd = await env.DB.prepare(
    "UPDATE games SET guesses = ?1 WHERE id = ?2 AND guesses = ?3"
  ).bind(JSON.stringify(guesses), gameId, row.guesses).run();
  if (!upd.meta || upd.meta.changes !== 1) return json({ error: "Tur zaten kaydedildi." }, 409);
  const total = guesses.reduce((s, g) => s + g.points, 0);
  return json({
    round, points, km, total,
    done: guesses.length >= ids.length,
    truth: { lat: p.lat, lng: p.lng },
    name: p.name, year: p.year, story: p.story, src: p.src, credit: p.credit
  });
}
export async function onRequest() { return json({ error: "Desteklenmeyen yöntem." }, 405); }
