/*
  Admin desk password. The password stays in ADMIN_PASSWORD on the server.
  A matching password sets an HttpOnly cookie. The browser never stores the password.
*/

const crypto = require("crypto");

function same(a, b) {
  const left = crypto.createHash("sha256").update(String(a), "utf8").digest();
  const right = crypto.createHash("sha256").update(String(b), "utf8").digest();
  return crypto.timingSafeEqual(left, right);
}

function expectedPassword() {
  return String(process.env.ADMIN_PASSWORD || "").trim();
}

function sessionValue(password) {
  return crypto.createHmac("sha256", password).update("tk-admin-v1").digest("hex");
}

function readCookie(req) {
  const raw = String(req.headers.cookie || "");
  const match = raw.match(/(?:^|;\s*)tk_admin=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

function send(res, code, body, cookie) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (cookie) res.setHeader("Set-Cookie", cookie);
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let payload = req.body;
  if (payload == null) {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
      if (Buffer.concat(chunks).length > 2000) return null;
    }
    payload = Buffer.concat(chunks).toString("utf8");
  }
  if (Buffer.isBuffer(payload)) payload = payload.toString("utf8");
  if (typeof payload === "string") {
    try { payload = JSON.parse(payload || "null"); } catch (e) { return null; }
  }
  return payload && typeof payload === "object" ? payload : null;
}

async function handler(req, res) {
  const password = expectedPassword();
  if (!password) {
    send(res, 503, { ok: false, error: "unset" });
    return;
  }
  const secure = String(req.headers["x-forwarded-proto"] || "").includes("https");
  const token = sessionValue(password);
  if (req.method === "GET") {
    const ok = same(readCookie(req), token);
    send(res, ok ? 200 : 401, { ok });
    return;
  }
  if (req.method === "DELETE") {
    send(res, 200, { ok: true }, "tk_admin=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    return;
  }
  if (req.method !== "POST") {
    send(res, 405, { ok: false });
    return;
  }
  const payload = await readJson(req);
  const given = payload && typeof payload.password === "string" ? payload.password.trim() : "";
  if (!given || given.length > 200 || !same(given, password)) {
    send(res, 401, { ok: false });
    return;
  }
  const flags = `Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${secure ? "; Secure" : ""}`;
  send(res, 200, { ok: true }, `tk_admin=${token}; ${flags}`);
}

module.exports = handler;
