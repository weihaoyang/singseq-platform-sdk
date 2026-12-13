# @singseq/platform-sdk

唯一的新平台 TypeScript 客户端。HTTP 请求、空响应和序列化使用 MIT 开源的 `openapi-fetch`；请求及核心响应类型由 `openapi-typescript` 从后端 OpenAPI 生成。没有单例、自动跳转、自动重试付款或独立商务状态机。

> **⚠️ 产品接入红线（SDK 运行时会强制校验，违反即抛 `PlatformContractError`）：**
> 1. **严禁直连 Casdoor（`https://id.singseq.com`）或已退役域名（`https://app.singseq.com`）**。所有产品 OAuth 与 API 的唯一 `baseUrl` 只能是 **`https://platform.singseq.com`**（由平台统一代理到 Casdoor `singseq-platform`，保证全产品共用同一套登录与注册页）。
> 2. **严禁使用 Casdoor 应用名作为 `clientId`**（如 `quant-arena`、`singseq-platform`、`app-built-in`、`singseq-website`）。必须使用在 `platform.singseq.com` 登记的本产品专属 OAuth `client_id`。
> 3. **严禁手写 `/api/v1/auth/me`、旧 checkout 或自建身份/计费层**。读取当前用户身份一律调用 **`GET /api/v1/account/me`**（scope: `account.read`）；计费/额度操作一律在服务端通过 **`POST /api/v1/usage/reservations`** 原子预留（scope: `usage.write`）。

## 标准产品接入模板（直接照抄）

```ts
import {
  buildAuthorizeUrl,
  createPkcePair,
  createPlatformClient,
  exchangeAuthorizationCode,
  PLATFORM_CANONICAL_BASE_URL,
  randomOAuthState,
} from '@singseq/platform-sdk';

const baseUrl = PLATFORM_CANONICAL_BASE_URL; // 'https://platform.singseq.com'

// 1. 发起登录（自动经过平台统一授权页，自带登录 + 注册入口）
const { verifier, challenge } = await createPkcePair();
const state = randomOAuthState();
// 将 verifier 与 state 存入 sessionStorage / HttpOnly Cookie 后跳转：
const authorizeUrl = buildAuthorizeUrl({
  baseUrl,
  clientId: process.env.NEXT_PUBLIC_PLATFORM_OAUTH_CLIENT_ID!,
  redirectUri: 'https://your-product.singseq.com/auth/callback',
  scope: ['account.read', 'usage.write'],
  state,
  codeChallenge: challenge,
});

// 2. 回调换取平台 OAuth Bearer Token
const token = await exchangeAuthorizationCode({
  baseUrl,
  clientId: process.env.NEXT_PUBLIC_PLATFORM_OAUTH_CLIENT_ID!,
  code,
  redirectUri: 'https://your-product.singseq.com/auth/callback',
  verifier,
});

// 3. 读取真实平台主体（永远用 /api/v1/account/me，不要用 /api/v1/auth/me）
const api = createPlatformClient({
  baseUrl,
  auth: { type: 'bearer', token: () => token.access_token },
});
const { data: me } = await api.GET('/api/v1/account/me');

// 4. 服务端原子预留用量（按业务幂等键）
const { data: reservation } = await api.POST('/api/v1/usage/reservations', {
  body: {
    product_code: 'your-product',
    metric: 'runs',
    quantity: 1,
    idempotency_key: crypto.randomUUID(),
  },
});
```

## 平台前端 vs 产品接入边界

- **各产品前端/后端**：使用平台 OAuth 签发的 Bearer 凭据（`auth: { type: 'bearer', token: () => accessToken }`），`credentials: 'omit'`。SDK 不在 `localStorage` 存储令牌。
- **平台自身同源前端（`platform.singseq.com`）**：使用 `auth: { type: 'session', csrf: () => csrfToken }`。先调用 `/api/v1/auth/session` 取得 CSRF token；写操作自动填入 `X-CSRF-Token`。
- **用户中心分工**：产品内展示本产品额度、有效期与公开方案；个人资料/密码/MFA 跳转 Casdoor 原生账户；购买/续费/账单跳转 `https://platform.singseq.com`。

## Schema 更新与构建

`openapi.json` 是后端合同的发布快照，`src/schema.d.ts` 是生成文件。更新流程：

```powershell
# 在 Consumer Platform API 仓根目录导出，无需连接数据库或提供生产凭据
python -m singseq.cli export-openapi --output D:/singseq-platform-sdk/openapi.json
# 在 SDK 仓根目录运行
npm run generate
npm run build
npm run test
```

`dist/index.js` / `index.cjs` 和声明文件由 tsup 构建。旧 `SingSeq.init()` / 手写 Auth、Commerce、HttpClient 已删除，不提供并行兼容实现。
