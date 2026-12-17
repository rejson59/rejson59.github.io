/* RejShare signaling gateway. Keys and ephemeral SDP stay out of URLs/logs. */
import crypto from "node:crypto";

const ACTIONS = {
  create: { rpc: "rejshare_create", bucket: "create", limit: 4, args: ["p_code", "p_host_secret_hash", "p_offer"] },
  request: { rpc: "rejshare_request", bucket: "request", limit: 8, args: ["p_code", "p_guest_secret_hash", "p_device_name"] },
  host_status: { rpc: "rejshare_host_status", bucket: "poll", limit: 120, args: ["p_code", "p_host_secret_hash"] },
  guest_status: { rpc: "rejshare_guest_status", bucket: "poll", limit: 120, args: ["p_code", "p_guest_secret_hash"] },
  decide: { rpc: "rejshare_decide", bucket: "decide", limit: 12, args: ["p_code", "p_host_secret_hash", "p_allow"] },
  answer: { rpc: "rejshare_answer", bucket: "answer", limit: 8, args: ["p_code", "p_guest_secret_hash", "p_answer"] },
  close: { rpc: "rejshare_close", bucket: "close", limit: 12, args: ["p_code", "p_host_secret_hash"] },
  cancel: { rpc: "rejshare_cancel", bucket: "close", limit: 12, args: ["p_code", "p_guest_secret_hash"] }
};

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.end(JSON.stringify(payload));
}

function clientAddress(req) {
  const real = req.headers && (req.headers["x-real-ip"] || req.headers["X-Real-IP"]);
  const forwarded = req.headers && (req.headers["x-forwarded-for"] || req.headers["X-Forwarded-For"]);
  return String(real || String(forwarded || "").split(",")[0] || req.socket?.remoteAddress || "unknown").trim().slice(0, 120);
}

function sameOrigin(req) {
  const origin = req.headers && req.headers.origin;
  const host = req.headers && req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.host.toLowerCase() === String(host).toLowerCase();
  } catch (_) { return false; }
}

function validBody(action, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  if (action === "create") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_host_secret_hash || "") && typeof body.p_offer === "string" && body.p_offer.length > 0 && Buffer.byteLength(body.p_offer) <= 65536;
  if (action === "request") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_guest_secret_hash || "") && typeof body.p_device_name === "string" && body.p_device_name.length <= 40;
  if (action === "host_status" || action === "close") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_host_secret_hash || "");
  if (action === "guest_status" || action === "cancel") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_guest_secret_hash || "");
  if (action === "decide") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_host_secret_hash || "") && typeof body.p_allow === "boolean";
  if (action === "answer") return /^\d{4}$/.test(body.p_code || "") && /^[0-9a-f]{64}$/.test(body.p_guest_secret_hash || "") && typeof body.p_answer === "string" && body.p_answer.length > 0 && Buffer.byteLength(body.p_answer) <= 65536;
  return false;
}

async function supabaseRpc(base, key, name, body) {
  const response = await fetch(base.replace(/\/+$/, "") + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000)
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result && result.message || "Supabase request failed");
    error.code = result && result.code;
    throw error;
  }
  return result;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return send(res, 403, { error: "forbidden_origin" });
  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch (_) { return null; } })() : req.body;
  if (body && Buffer.byteLength(JSON.stringify(body)) > 140000) return send(res, 413, { error: "request_too_large" });
  const action = body && body.action;
  const config = ACTIONS[action];
  if (!config || !validBody(action, body)) return send(res, 400, { error: "invalid_request" });

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const hmacSecret = process.env.REJHUB_SESSION_SECRET;
  if (!url || !serviceKey || !hmacSecret) return send(res, 503, { error: "not_configured" });

  try {
    const addressHash = crypto.createHmac("sha256", hmacSecret).update(clientAddress(req)).digest("hex");
    const gate = await supabaseRpc(url, serviceKey, "rejshare_rate_limit", {
      p_ip_hash: addressHash, p_action: config.bucket, p_limit: config.limit
    });
    if (!gate || gate.allowed !== true) {
      res.setHeader("Retry-After", String(Math.max(1, Number(gate && gate.retry_after) || 60)));
      return send(res, 429, { error: "rate_limited", retry_after: Math.max(1, Number(gate && gate.retry_after) || 60) });
    }
    const args = {};
    for (const name of config.args) args[name] = body[name];
    const result = await supabaseRpc(url, serviceKey, config.rpc, args);
    return send(res, 200, result);
  } catch (error) {
    if (error && error.code === "23505" && action === "create") return send(res, 409, { error: "code_busy" });
    const message = String(error && error.message || "");
    if (/Nieprawidłowy kod|wygasła sesja|Sesja RejShare wygasła/i.test(message)) return send(res, 404, { error: "pairing_unavailable" });
    if (/oczekujące urządzenie|Nie ma oczekującego|nie zostało zaakceptowane/i.test(message)) return send(res, 409, { error: "pairing_conflict" });
    return send(res, 502, { error: "signaling_unavailable" });
  }
}
