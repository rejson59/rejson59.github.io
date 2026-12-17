# RejShare

RejShare pairs two current browsers without an account, using a short-lived four-digit code. The joining device requests access; the device showing the code must approve it. A generated QR opens the join page with the code prefilled, and the fragment is removed from the address bar immediately.

## Data flow and security

- The `/api/rejshare` Vercel route is the only public gateway. It enforces same-origin HTTPS requests and IP-based rate limits; it calls private Supabase RPCs with the server-side `SUPABASE_SERVICE_ROLE_KEY`. RPC execute permissions and table reads are denied to `anon` and `authenticated`.
- Supabase stores a one-use code, hashes of random host/guest capabilities, and WebRTC offer/answer SDP. A cron job removes expired rendezvous rows every minute; the session itself expires after two minutes. Rate-limit IP identifiers are HMACs and are cleaned after a few minutes.
- After signaling, text and files travel through a WebRTC data channel. The application does not upload file or text contents. A 6-digit ECDH-derived safety number is shown at each end; users should compare it independently and confirm on both devices before sending.
- The four-digit code is intentionally only a pairing convenience, not a password. Host approval, capability hashes, request limits, and the cross-device safety number are additional controls; never send confidential material. Device names are generic browser/platform labels, not raw user-agent strings.
- WebRTC/STUN can expose network-address metadata to the peer and STUN service. This version uses a public STUN server and has no TURN relay, so some restrictive or symmetric NAT networks will fail to connect. No fallback upload is performed.
- Text limit: 10 KiB. File limit: 50 MiB. Received content remains in the active tab until the user downloads it; nothing is retained after closing the page.

## Verification

`node scripts/jsdom/rejshare.test.js` covers the page, QR prefill, API method/origin/size/rate checks, and SQL permission/expiry invariants. The Supabase migration also has a rollback-only RPC flow test for create → request → approve → answer → close and rate-limit behavior. A real two-device browser transfer should still be smoke-tested after each preview/production deployment, especially across different networks; this repository's current browser runner does not include an installed Chromium binary.
