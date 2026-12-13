export { createPlatformClient, loginUrl, signupUrl, type PlatformClientOptions } from './client';
export {
  PLATFORM_CANONICAL_BASE_URL,
  PlatformContractError,
  assertPlatformBaseUrl,
  assertProductOAuthClientId,
} from './guardrails';
export {
  buildAuthorizeUrl,
  createPkcePair,
  exchangeAuthorizationCode,
  randomOAuthState,
  refreshOAuthToken,
  revokeOAuthToken,
  type OAuthToken,
  type PkcePair,
} from './oauth';
export type { paths, components, operations } from './schema';
