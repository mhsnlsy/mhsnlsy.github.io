// Burası Neresi? skor API'si (Cloudflare Pages Function + D1).
// Puan sunucuda hesaplanır: istemci yalnızca tahminlerini gönderir.

const ROUNDS = 8;
const MAX_PER_ROUND = 1000;
const NAME_RE = /^[\p{L}\p{N} ._-]{2,20}$/u;
const BOUNDS = { latMin: 40.5, latMax: 41.6, lngMin: 28.2, lngMax: 29.8 };

// Fotoğrafların gerçek konumları. İstemcideki listeyle aynı id'leri kullanır.
const TRUTH = {
  ayasofya:   { lat: 41.0086, lng: 28.9800 },
  sultanahmet:{ lat: 41.0054, lng: 28.9768 },
  hipodrom:   { lat: 41.0057, lng: 28.9754 },
  babiali:    { lat: 41.0125, lng: 28.9735 },
  eyup:       { lat: 41.0465, lng: 28.9345 },
  yemis:      { lat: 41.0172, lng: 28.9715 },
  galata:     { lat: 41.0212, lng: 28.9737 },
  zeyrek:     { lat: 41.0197, lng: 28.9575 },
  uskudar:    { lat: 41.0060, lng: 29.0170 },
  hamidiye:   { lat: 41.0493, lng: 29.0112 }
};

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function haversineKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function roundScore(distKm) {
  return Math.round(MAX_PER_ROUND * Math.exp(-distKm / 1.5));
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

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

  const guesses = body && body.guesses;
  if (!Array.isArray(guesses) || guesses.length !== ROUNDS) {
    return json({ error: "Tahmin listesi geçersiz." }, 400);
  }

  const seen = new Set();
  let total = 0;
  for (const g of guesses) {
    if (!g || typeof g.id !== "string" || !Object.hasOwn(TRUTH, g.id) || seen.has(g.id)) {
      return json({ error: "Tahmin listesi geçersiz." }, 400);
    }
    seen.add(g.id);
    const lat = Number(g.lat), lng = Number(g.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        lat < BOUNDS.latMin || lat > BOUNDS.latMax ||
        lng < BOUNDS.lngMin || lng > BOUNDS.lngMax) {
      return json({ error: "Tahmin listesi geçersiz." }, 400);
    }
    total += roundScore(haversineKm({ lat, lng }, TRUTH[g.id]));
  }

  // Hız sınırı: aynı IP'den dakikada en fazla 5 kayıt.
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = (await sha256Hex("neresi:" + ip)).slice(0, 32);
  const nowSec = Math.floor(Date.now() / 1000);
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM scores WHERE ip_hash = ?1 AND created_at >= ?2"
  ).bind(ipHash, nowSec - 60).first();
  if (recent && recent.n >= 5) {
    return json({ error: "Çok hızlı. Biraz bekleyip tekrar dene." }, 429);
  }

  const res = await env.DB.prepare(
    "INSERT INTO scores (name, score, rounds, created_at, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5)"
  ).bind(name, total, ROUNDS, nowSec, ipHash).run();

  return json({ ok: true, id: res.meta.last_row_id, name, score: total }, 201);
}

export async function onRequest({ request }) {
  return json({ error: "Desteklenmeyen yöntem." }, 405);
}
