# @better-captcha/solidjs

## 0.9.0

### Minor Changes

- [`3b0254c`](https://github.com/LuggaPugga/better-captcha/commit/3b0254c1bb96c70878fae16dba8049a224139a7a) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - Smaller bundles: importing one provider no longer pulls in the other eleven or the provider registry, and `BetterCaptcha` no longer ships build-time metadata. `loadProviderClass` now rejects for unknown providers instead of throwing synchronously.

- [`664f1b7`](https://github.com/LuggaPugga/better-captcha/commit/664f1b7da31ff766ff7ae5bc6db10f8341d6d27f) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - **Breaking:** Requires Solid 2. Install `solid-js@^2` and `@solidjs/web@^2`; Solid 1.x is no longer supported.

### Patch Changes

- Updated dependencies [[`f8c5135`](https://github.com/LuggaPugga/better-captcha/commit/f8c5135064120ee5df5b136ef4fa74be2500d8bd), [`c9c07e9`](https://github.com/LuggaPugga/better-captcha/commit/c9c07e925251c20b87c3d5552b52b26f2ae5d43a), [`4480b0e`](https://github.com/LuggaPugga/better-captcha/commit/4480b0e15047cc4295209f8061949d73beef43d3), [`ec33984`](https://github.com/LuggaPugga/better-captcha/commit/ec33984c0c8eb4f400a25bac712c008abb150966), [`6d27cc8`](https://github.com/LuggaPugga/better-captcha/commit/6d27cc88af44b666acc29887f50ecde8a772f62e), [`472f263`](https://github.com/LuggaPugga/better-captcha/commit/472f263052e69e5bfcb58d58a2db84d1c489907c), [`3b0254c`](https://github.com/LuggaPugga/better-captcha/commit/3b0254c1bb96c70878fae16dba8049a224139a7a), [`2756771`](https://github.com/LuggaPugga/better-captcha/commit/2756771b67ad2f863e73eae39332931b8c975c4e)]:
  - @better-captcha/core@0.9.0

## 0.8.0

### Minor Changes

- fd9ecdd: Add lazy-loaded runtime provider selection through the new `BetterCaptcha` component in every supported framework.

### Patch Changes

- Updated dependencies [fd9ecdd]
- Updated dependencies [e086e52]
  - @better-captcha/core@0.8.0

## 0.7.0

### Patch Changes

- Updated dependencies [e1ef625]
  - @better-captcha/core@0.7.0

## 0.6.0

### Minor Changes

- 3e956fd: feat: add Geetest provider

### Patch Changes

- Updated dependencies [3e956fd]
  - @better-captcha/core@0.6.0

## 0.5.6

### Patch Changes

- @better-captcha/core@0.5.6

## 0.5.5

### Patch Changes

- Updated dependencies [1459fba]
  - @better-captcha/core@0.5.5

## 0.5.4

### Patch Changes

- Updated dependencies [cd98bf4]
  - @better-captcha/core@0.5.4

## 0.5.3

### Patch Changes

- [`cb232bf`](https://github.com/LuggaPugga/better-captcha/commit/cb232bffe9c54d8f4351623dea9ac130000586c8) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - fix: resolve @better-captcha/core workspace dependency to real version in published packages

## 0.5.2

### Patch Changes

- [`be70ce7`](https://github.com/LuggaPugga/better-captcha/commit/be70ce78224adb20db90c21cabcbe8ee43951a78) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - fix: add correct building with changesets

## 0.5.1

### Patch Changes

- [#223](https://github.com/LuggaPugga/better-captcha/pull/223) [`8a4d69f`](https://github.com/LuggaPugga/better-captcha/commit/8a4d69fec9bc12224039f984a2dd86a6cac6d420) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - refactor: optimize base captchas
