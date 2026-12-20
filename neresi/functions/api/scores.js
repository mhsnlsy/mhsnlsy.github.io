// Burası Neresi? skor API'si (Cloudflare Pages Function + D1).
// Puan tamamen sunucuda tutulur: oyun /api/start ile açılır, her tahmin /api/guess ile işlenir.
import { ROUNDS, MAX_PER_ROUND, json, ipHashOf } from "../_lib/game.js";

const NAME_RE = /^[\p{L}\p{N} ._-]{2,20}$/u;

function startOfTodayTR(nowSec) {
  // Türkiye saati (UTC+3) gün başlangıcı, epoch saniye olarak.
  const off = 3 * 3600;
  return Math.floor((nowSec + off) / 86400) * 86400 - off;
}

function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  return NAME_RE.test(name) ? name : null;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const period = url.searchParams.get("period") === "today" ? "today" : "all";
  const nowSec = Math.floor(Date.now() / 1000);
  let stmt;
  if (period === "today") {
    stmt = env.DB.prepare(
      "SELECT id, name, score, created_at FROM scores WHERE created_at >= ?1 ORDER BY score DESC, created_at ASC LIMIT 20"
    ).bind(startOfTodayTR(nowSec));
  } else {
    stmt = env.DB.prepare(
      "SELECT id, name, score, created_at FROM scores ORDER BY score DESC, created_at ASC LIMIT 20"
    );
  }
  const { results } = await stmt.all();
  return json({ period, max: ROUNDS * MAX_PER_ROUND, scores: results });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Geçersiz istek." }, 400);
  }

  const name = cleanName(body && body.name);
  if (!name) {
    return json({ error: "İsim 2-20 karakter olmalı; harf, rakam, boşluk, nokta, tire ve alt çizgi kullanılabilir." }, 400);
  }
  const gameId = body && body.game;
  if (typeof gameId !== "string" || !/^[0-9a-f]{32}$/.test(gameId)) return json({ error: "Geçersiz oyun." }, 400);

  const row = await env.DB.prepare("SELECT ids, guesses, submitted FROM games WHERE id = ?1").bind(gameId).first();
  if (!row) return json({ error: "Oyun bulunamadı." }, 404);
  const guesses = JSON.parse(row.guesses);
  if (guesses.length !== ROUNDS || JSON.parse(row.ids).length !== ROUNDS) return json({ error: "Oyun henüz bitmedi." }, 409);
  if (row.submitted) return json({ error: "Bu oyunun skoru zaten kaydedildi." }, 409);
  const total = guesses.reduce((s, g) => s + g.points, 0);

  const ipHash = await ipHashOf(request);
  const nowSec = Math.floor(Date.now() / 1000);
  // Önce oyunu "gönderildi" işaretle (çift kayıt engeli), sonra skoru yaz.
  const mark = await env.DB.prepare("UPDATE games SET submitted = 1 WHERE id = ?1 AND submitted = 0").bind(gameId).run();
  if (!mark.meta || mark.meta.changes !== 1) return json({ error: "Bu oyunun skoru zaten kaydedildi." }, 409);
  const res = await env.DB.prepare(
    "INSERT INTO scores (name, score, rounds, created_at, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5)"
  ).bind(name, total, ROUNDS, nowSec, ipHash).run();
  return json({ ok: true, id: res.meta.last_row_id, name, score: total }, 201);
}

export async function onRequest() {
  return json({ error: "Desteklenmeyen yöntem." }, 405);
}
