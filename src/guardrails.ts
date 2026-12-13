export const PLATFORM_CANONICAL_BASE_URL = 'https://platform.singseq.com';

const FORBIDDEN_DIRECT_IDP_HOSTS = new Set(['id.singseq.com']);
const RETIRED_LEGACY_HOSTS = new Set(['app.singseq.com']);
const FORBIDDEN_CASDOOR_CLIENT_IDS = new Set([
  'quant-arena',
  'singseq-platform',
  'app-built-in',
  'singseq-website',
]);

export class PlatformContractError extends Error {
  readonly code:
    | 'invalid_platform_base_url'
    | 'forbidden_direct_idp_base_url'
    | 'retired_legacy_base_url'
    | 'forbidden_casdoor_client_id';

  constructor(
    code: PlatformContractError['code'],
    message: string,
  ) {
    super(message);
    this.name = 'PlatformContractError';
    this.code = code;
  }
}

/**
 * Enforces the SingSeq Platform API boundary at runtime so products and coding
 * agents cannot accidentally point the SDK directly at Casdoor (id.singseq.com)
 * or retired origins (app.singseq.com).
 */
export function assertPlatformBaseUrl(baseUrl: string): URL {
  const trimmed = baseUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new PlatformContractError(
      'invalid_platform_base_url',
      `Invalid SingSeq platform baseUrl "${baseUrl}". Pass the SingSeq Platform API origin (e.g. ${PLATFORM_CANONICAL_BASE_URL}).`,
    );
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  const path = parsed.pathname.toLowerCase();

  if (
    FORBIDDEN_DIRECT_IDP_HOSTS.has(host) ||
    path.includes('/login/oauth/authorize') ||
    path.includes('/signup/oauth/authorize')
  ) {
    throw new PlatformContractError(
      'forbidden_direct_idp_base_url',
      `Forbidden baseUrl "${baseUrl}": products must authenticate via the SingSeq Platform API (${PLATFORM_CANONICAL_BASE_URL}), never directly against Casdoor (id.singseq.com).`,
    );
  }

  if (RETIRED_LEGACY_HOSTS.has(host)) {
    throw new PlatformContractError(
      'retired_legacy_base_url',
      `Retired baseUrl "${baseUrl}": app.singseq.com is retired; use ${PLATFORM_CANONICAL_BASE_URL}.`,
    );
  }

  return parsed;
}

/**
 * Rejects well-known Casdoor application IDs that are not registered SingSeq
 * Platform product OAuth client_ids.
 */
export function assertProductOAuthClientId(clientId: string): string {
  const trimmed = clientId.trim();
  if (FORBIDDEN_CASDOOR_CLIENT_IDS.has(trimmed.toLowerCase())) {
    throw new PlatformContractError(
      'forbidden_casdoor_client_id',
      `Forbidden product OAuth clientId "${clientId}": that is a Casdoor application ID, not a SingSeq Platform product client_id. Use the product client_id registered on ${PLATFORM_CANONICAL_BASE_URL}.`,
    );
  }
  return trimmed;
}
