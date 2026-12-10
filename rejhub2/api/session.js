/**
 * RejHub 2.0 — logowanie administratora.
 *
 * 1. Weryfikuje e-mail i hasło w Supabase Auth (istniejące konto admina).
 * 2. Sprawdza uprawnienia przez RPC `is_widget_admin` — po stronie bazy.
 * 3. Dopiero wtedy wystawia podpisane, HttpOnly ciasteczko sesji.
 *
 * Hasło nigdy nie jest zapisywane; do przeglądarki wraca wyłącznie
 * podpisany token sesji bez danych uwierzytelniających.
 */

import crypto from "node:crypto";

const COOKIE_NAME = "rejhub_admin";
/* Ochrona przed zgadywaniem hasła: 10 nieudanych prób z jednego adresu IP
   w ciągu 10 minut blokuje kolejne próby na 10 minut. Licznik jest w pamięci
   instancji funkcji — wystarcza, żeby odciąć proste boty, ale NIE jest
   pełnym limitem: inne instancje mają własne liczniki, a deploy je zeruje.
   Twardy limit (na całą bazę) trzymają funkcje RPC `community_auth_*`
   dla kont RejChata; dla panelu administracyjnego plan jest opisany
   w `docs/wdrozenie.md` („Co jeszcze warto domknąć”). */
const LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;
const attempts = new Map();

/* Klucz w mapie to SKRÓT adresu (SHA-256), nie sam adres — licznik nie jest
   miejscem, w którym trzymamy pełne IP klientów. */
function ipHash(ip) {
  return crypto.createHash("sha256").update(String(ip || "unknown"), "utf8").digest("hex").slice(0, 32);
}

function headerValue(request, name) {
  const headers = (request && request.headers) || {};
  const value = headers[name] !== undefined ? headers[name] : headers[name.toLowerCase()];
  const text = String(value === undefined || value === null ? "" : value).trim();
  return text;
}

function clientIp(request) {
  /* Ta sama kolejność co w bazie (`community_request_ip`, migracja
     2026-12-01): `x-real-ip` → `cf-connecting-ip` → OSTATNI człon
     `x-forwarded-for`.
     Dlaczego ostatni, a nie pierwszy: pierwszy człon XFF wpisuje klient,
     więc `X-Forwarded-For: 1.2.3.4` dawało nowy „adres” przy każdym
     żądaniu i limit prób nie działał wcale. Prawdziwy adres dokłada
     dopiero brama (Vercel/Kong) — na końcu listy. Wcześniej ten plik
     brał pierwszy człon, a SQL ostatni, czyli oba systemy liczyły coś
     innego. */
  const gateway = headerValue(request, "x-real-ip") || headerValue(request, "cf-connecting-ip");
  if (gateway) return gateway;
  const forwarded = headerValue(request, "x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map(function (part) { return part.trim(); }).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return (request && request.socket && request.socket.remoteAddress) || "unknown";
}

/* ---------- Trwały licznik prób (Supabase) ----------
   Licznik w pamięci instancji nie wystarcza: każda nowa instancja funkcji ma
   własną mapę, a deploy ją zeruje — przy rozproszonym zgadywaniu hasła limit
   praktycznie znika. Funkcja `admin_login_gate` w bazie trzyma licznik
   wspólny dla wszystkich instancji (migracja
   2026-12-10_admin_login_throttle.sql).

   Wywołanie jest BEST-EFFORT: brak klucza serwera, brak migracji albo awaria
   bazy oznacza `null` i zostaje licznik w pamięci. Dzięki temu wdrożenie
   kodu nie wymaga natychmiastowego zastosowania migracji (i odwrotnie). */
const THROTTLE_TIMEOUT_MS = 1200;

async function throttle(ipHashValue, action) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  try {
    const reply = await fetch(url + "/rest/v1/rpc/admin_login_gate", {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: "Bearer " + serviceKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_ip_hash: ipHashValue, p_action: action }),
      /* Starsze środowiska nie mają `AbortSignal.timeout` — wtedy po prostu
         nie narzucamy limitu czasu (żądanie i tak ma timeout platformy). */
      signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(THROTTLE_TIMEOUT_MS)
        : undefined
    });
    if (!reply.ok) return null;
    const data = await reply.json();
    if (!data || typeof data !== "object") return null;
    return {
      blocked: data.blocked === true,
      retry: Math.max(0, Number(data.retry_after) || 0)
    };
  } catch (error) {
    return null;
  }
}

function remaining(request) {
  const key = ipHash(clientIp(request));
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset <= now) return { key, count: 0, retry: 0 };
  return { key, count: entry.count, retry: Math.ceil((entry.reset - now) / 1000) };
}

function noteFailure(request) {
  const key = ipHash(clientIp(request));
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset <= now) attempts.set(key, { count: 1, reset: now + WINDOW_MS });
  else entry.count += 1;
  /* Czyszczenie przedrostków: bez tego mapa rośnie przez cały czas życia
     instancji (każdy bot to nowy wpis, a wpisy wygasają dopiero po 10 min). */
  if (attempts.size > 200) {
    for (const [ip, value] of attempts) {
      if (value.reset <= now) attempts.delete(ip);
    }
  }
}

function clearFailures(request) {
  attempts.delete(ipHash(clientIp(request)));
}

/* Żądanie z przeglądarki ma nagłówek Origin. Jeśli podano go jawnie i nie
   zgadza się z hostem, to nie jest to formularz z naszej strony — odrzucamy
   bez dotykania Supabase (ochrona przed CSRF). */
function sameOrigin(request) {
  const origin = request.headers && request.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.host;
  } catch (error) {
    return false;
  }
}
/* Czytelna dla skryptów „podpowiedź”, że w tej przeglądarce jest sesja
   administratora. Nie chroni niczego — od tego jest podpisane, HttpOnly
   ciasteczko wyżej i brama w `middleware.js`. Służy tylko do tego, żeby
   topbar pokazywał link „Szklane studio” wyłącznie administratorowi. */
const HINT_COOKIE_NAME = "rejhub_admin_hint";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function base64Url(buffer) {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function signSession(uid, secret) {
  const payload = base64Url(
    Buffer.from(JSON.stringify({ uid, exp: Date.now() + MAX_AGE_SECONDS * 1000 }), "utf8")
  );
  const signature = base64Url(crypto.createHmac("sha256", secret).update(payload).digest());
  return payload + "." + signature;
}

function hintCookie(maxAge) {
  return [
    HINT_COOKIE_NAME + "=" + (maxAge > 0 ? "1" : ""),
    "Path=/",
    "SameSite=Lax",
    "Max-Age=" + maxAge
  ].join("; ");
}

function sessionCookie(value, maxAge) {
  return [
    COOKIE_NAME + "=" + encodeURIComponent(value),
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Max-Age=" + maxAge
  ].join("; ");
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  /* Wylogowanie też musi pochodzić z naszej strony — inaczej dowolna witryna
     może wylogować administratora w tle (CSRF na sesji). Samo czyszczenie
     ciasteczka nie wystarcza: bez tego sprawdzenia `<img src="/api/session">`
     z obcej domeny kończył sesję. */
  if (request.method === "DELETE") {
    if (!sameOrigin(request)) {
      return response.status(403).json({ error: "forbidden_origin" });
    }
    response.setHeader("Set-Cookie", [sessionCookie("", 0), hintCookie(0)]);
    return response.status(200).json({ ok: true });
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST, DELETE");
    return response.status(405).json({ error: "method_not_allowed" });
  }

  if (!sameOrigin(request)) {
    return response.status(403).json({ error: "forbidden_origin" });
  }

  const state = remaining(request);
  if (state.count >= LIMIT) {
    response.setHeader("Retry-After", String(Math.max(1, state.retry)));
    return response.status(429).json({ error: "too_many_attempts", retry_after: Math.max(1, state.retry) });
  }

  const key = ipHash(clientIp(request));
  const gate = await throttle(key, "check");
  if (gate && gate.blocked) {
    response.setHeader("Retry-After", String(Math.max(1, gate.retry)));
    return response.status(429).json({ error: "too_many_attempts", retry_after: Math.max(1, gate.retry) });
  }
  function noteBlockedFailure() {
    noteFailure(request);
    /* Bez `await`: licznik w bazie nie może opóźniać odpowiedzi o błędnym
       haśle ani zamienić 401 w 500, gdy baza chwilowo nie odpowiada. */
    throttle(key, "fail").catch(function () {});
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const secret = process.env.REJHUB_SESSION_SECRET;

  if (!supabaseUrl || !anonKey || !secret) {
    return response.status(503).json({ error: "not_configured" });
  }

  let body = request.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (error) {
      body = {};
    }
  }
  const email = String((body && body.email) || "").trim().toLowerCase();
  const password = String((body && body.password) || "");

  if (!email || !password) {
    return response.status(400).json({ error: "missing_credentials" });
  }
  if (email.length > 254 || password.length > 200) {
    noteBlockedFailure();
    return response.status(400).json({ error: "invalid_credentials" });
  }

  try {
    const tokenResponse = await fetch(supabaseUrl + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    if (!tokenResponse.ok) {
      noteBlockedFailure();
      return response.status(401).json({ error: "invalid_credentials" });
    }

    const session = await tokenResponse.json();
    const accessToken = session && session.access_token;
    const uid = session && session.user && session.user.id;
    if (!accessToken || !uid) {
      return response.status(401).json({ error: "invalid_credentials" });
    }

    const adminResponse = await fetch(supabaseUrl + "/rest/v1/rpc/is_widget_admin", {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json"
      },
      body: "{}"
    });

    if (!adminResponse.ok) {
      return response.status(403).json({ error: "forbidden" });
    }

    const isAdmin = await adminResponse.json();
    if (isAdmin !== true) {
      noteBlockedFailure();
      return response.status(403).json({ error: "forbidden" });
    }
    clearFailures(request);
    throttle(key, "ok").catch(function () {});

    response.setHeader("Set-Cookie", [
      sessionCookie(signSession(uid, secret), MAX_AGE_SECONDS),
      hintCookie(MAX_AGE_SECONDS)
    ]);
    /* Zwracamy też tokeny Supabase — panel (`rejson-widgets/js/admin.js`)
       trzyma własną kopię sesji w localStorage. Dzięki temu jeden formularz
       logowania otwiera i bramę brzegową (ciasteczko wyżej), i panel —
       do tej pory administratora proszono o hasło dwa razy. Tokeny nigdy
       nie opuszczają własnej domeny (Origin sprawdza `sameOrigin`). */
    return response.status(200).json({
      ok: true,
      session: {
        access_token: session.access_token,
        refresh_token: session.refresh_token || null,
        expires_in: session.expires_in || 3600,
        expires_at: session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600),
        user: session.user || null
      }
    });
  } catch (error) {
    return response.status(502).json({ error: "upstream_unavailable" });
  }
}
