import { describe, expect, it } from 'vitest';
import {
  PlatformContractError,
  buildAuthorizeUrl,
  createPlatformClient,
  exchangeAuthorizationCode,
  loginUrl,
  refreshOAuthToken,
  revokeOAuthToken,
  signupUrl,
} from './index';

describe('SingSeq Platform SDK fail-fast guardrails', () => {
  it('rejects direct Casdoor baseUrl (id.singseq.com) across client and OAuth helpers', () => {
    expect(() =>
      createPlatformClient({
        baseUrl: 'https://id.singseq.com',
        auth: { type: 'bearer', token: () => 'tok' },
      }),
    ).toThrow(PlatformContractError);

    expect(() =>
      buildAuthorizeUrl({
        baseUrl: 'https://id.singseq.com',
        clientId: 'dddae92ddcc046e3a2bbace2cd511af4',
        redirectUri: 'https://quant.singseq.com/auth/callback',
        scope: ['account.read'],
        state: 's',
        codeChallenge: 'c',
      }),
    ).toThrow(/never directly against Casdoor/i);

    expect(() => loginUrl('https://id.singseq.com')).toThrow(PlatformContractError);
    expect(() => signupUrl('https://id.singseq.com')).toThrow(PlatformContractError);
    expect(() =>
      revokeOAuthToken({
        baseUrl: 'https://id.singseq.com',
        clientId: 'dddae92ddcc046e3a2bbace2cd511af4',
        token: 'tok',
      }),
    ).toThrow(PlatformContractError);
  });

  it('rejects retired app.singseq.com and Casdoor direct client_ids (quant-arena, singseq-platform, app-built-in)', () => {
    expect(() =>
      createPlatformClient({
        baseUrl: 'https://app.singseq.com',
        auth: { type: 'bearer', token: () => 'tok' },
      }),
    ).toThrow(/retired/i);

    for (const badId of ['quant-arena', 'singseq-platform', 'app-built-in', 'singseq-website']) {
      expect(() =>
        buildAuthorizeUrl({
          baseUrl: 'https://platform.singseq.com',
          clientId: badId,
          redirectUri: 'https://quant.singseq.com/auth/callback',
          scope: ['account.read'],
          state: 's',
          codeChallenge: 'c',
        }),
      ).toThrow(/Casdoor application ID/i);

      expect(() =>
        exchangeAuthorizationCode({
          baseUrl: 'https://platform.singseq.com',
          clientId: badId,
          code: 'code',
          redirectUri: 'https://quant.singseq.com/auth/callback',
          verifier: 'verifier',
        }),
      ).toThrow(/Casdoor application ID/i);

      expect(() =>
        refreshOAuthToken({
          baseUrl: 'https://platform.singseq.com',
          clientId: badId,
          refreshToken: 'rt',
        }),
      ).toThrow(/Casdoor application ID/i);
    }
  });

  it('allows https://platform.singseq.com and local loopback dev servers and generates signupUrl', () => {
    expect(signupUrl('https://platform.singseq.com', '/billing')).toBe(
      'https://platform.singseq.com/api/v1/auth/signup?return_path=%2Fbilling',
    );
    expect(() =>
      createPlatformClient({
        baseUrl: 'http://127.0.0.1:8000',
        auth: { type: 'bearer', token: () => 'tok' },
      }),
    ).not.toThrow();
  });
});
