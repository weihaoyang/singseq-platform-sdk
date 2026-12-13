# SingSeq Platform SDK — Agent Integration Contract

Read this before wiring any SingSeq product to `@singseq/platform-sdk`.

## Non-Negotiable Rules (Enforced at Runtime by `PlatformContractError`)
1. **Single OAuth Authority**: Always set `baseUrl` to `https://platform.singseq.com` (never `https://id.singseq.com` and never retired `https://app.singseq.com`).
2. **Product OAuth Client IDs Only**: Always use the product's registered OAuth `client_id` from `platform.singseq.com` with PKCE (`createPkcePair` + `buildAuthorizeUrl` + `exchangeAuthorizationCode`). Never pass Casdoor application names (`quant-arena`, `singseq-platform`, `app-built-in`, `singseq-website`).
3. **Identity Endpoint**: Always read the authenticated subject via `GET /api/v1/account/me` (scope `account.read`). Do NOT invent or call `/api/v1/auth/me`.
4. **Metered Usage**: Always reserve/consume/release metered operations server-side via `/api/v1/usage/reservations` (scope `usage.write`) with a stable `idempotency_key`. Never trust browser-supplied reservation IDs or balances.
5. **No Parallel Legacy Auth**: Delete any direct Casdoor OIDC client or legacy `/api/v1/commerce` / `/api/v1/entitlement` shims when migrating a product.
