// Yeni oyun başlatır. İstemciye yalnızca fotoğraf adresi ve kırpma oranı verilir;
// konum, ad ve açıklama tahminden sonra /api/guess ile gelir.
import { ROUNDS, ALL, json, ipHashOf, shuffle } from "../_lib/game.js";

const MAX_GAMES_PER_HOUR = 12;

export async function onRequestPost({ request, env }) {
  const ipHash = await ipHashOf(request);
  const now = Math.floor(Date.now() / 1000);
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM games WHERE ip_hash = ?1 AND created_at >= ?2"
  ).bind(ipHash, now - 3600).first();
  if (recent && recent.n >= MAX_GAMES_PER_HOUR) {
    return json({ error: "Bu saat için çok oyun başlattın. Biraz sonra tekrar dene." }, 429);
  }
  const picked = shuffle(ALL).slice(0, ROUNDS);
  const gameId = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(
    "INSERT INTO games (id, ids, guesses, created_at, ip_hash) VALUES (?1, ?2, '[]', ?3, ?4)"
  ).bind(gameId, JSON.stringify(picked.map((p) => p.id)), now, ipHash).run();
  return json({
    game: gameId,
    rounds: ROUNDS,
    photos: picked.map((p) => ({ img: p.img, crop: typeof p.crop === "number" ? p.crop : null }))
  });
}
export async function onRequest() { return json({ error: "Desteklenmeyen yöntem." }, 405); }
