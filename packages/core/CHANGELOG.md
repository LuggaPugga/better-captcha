# @better-captcha/core

## 0.9.0

### Minor Changes

- [`f8c5135`](https://github.com/LuggaPugga/better-captcha/commit/f8c5135064120ee5df5b136ef4fa74be2500d8bd) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - Replace the `generateProviderAggregateModule` and `generateProviderAssets` helpers in `utils/build-plugin-utils` with `providerComponentsPlugin`. `generateProviderModuleDts` now returns the declaration as a string.

- [#395](https://github.com/LuggaPugga/better-captcha/pull/395) [`ec33984`](https://github.com/LuggaPugga/better-captcha/commit/ec33984c0c8eb4f400a25bac712c008abb150966) Thanks [@forgetso](https://github.com/forgetso)! - Add Prosopo's `palette`, `shape`, `font`, `placement` and `region` options to its render parameters, export the `Palette` type, and mark `captchaType` as deprecated because Procaptcha now takes the CAPTCHA type from the site key's settings.

- [`3b0254c`](https://github.com/LuggaPugga/better-captcha/commit/3b0254c1bb96c70878fae16dba8049a224139a7a) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - Smaller bundles: importing one provider no longer pulls in the other eleven or the provider registry, and `BetterCaptcha` no longer ships build-time metadata. `loadProviderClass` now rejects for unknown providers instead of throwing synchronously.

### Patch Changes

- [`c9c07e9`](https://github.com/LuggaPugga/better-captcha/commit/c9c07e925251c20b87c3d5552b52b26f2ae5d43a) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - `overrideScriptUrl` no longer hangs for Turnstile, hCaptcha and reCAPTCHA when the URL has no `onload` parameter.

- [`4480b0e`](https://github.com/LuggaPugga/better-captcha/commit/4480b0e15047cc4295209f8061949d73beef43d3) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - Several Private Captcha widgets on one page no longer overwrite each other's callbacks.

- [#397](https://github.com/LuggaPugga/better-captcha/pull/397) [`6d27cc8`](https://github.com/LuggaPugga/better-captcha/commit/6d27cc88af44b666acc29887f50ecde8a772f62e) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - Destroying a Prosopo widget now removes it, resetting it clears its response, and neither affects other widgets on the page.

- [`472f263`](https://github.com/LuggaPugga/better-captcha/commit/472f263052e69e5bfcb58d58a2db84d1c489907c) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - reCAPTCHA v3 no longer reports the same error twice.

- [`2756771`](https://github.com/LuggaPugga/better-captcha/commit/2756771b67ad2f863e73eae39332931b8c975c4e) Thanks [@LuggaPugga](https://github.com/LuggaPugga)! - T-Sec reports initialization errors through `onError` instead of appearing ready.

## 0.8.0

### Minor Changes

- fd9ecdd: Add lazy-loaded runtime provider selection through the new `BetterCaptcha` component in every supported framework.
- e086e52: feat: allow more flexible ScriptOptions for CSP

## 0.7.0

### Minor Changes

- e1ef625: feat: add Tencent Cloud T-Sec Captcha Provider

## 0.6.0

### Minor Changes

- 3e956fd: feat: add Geetest provider

## 0.5.6

## 0.5.5

### Patch Changes

- 1459fba: Added missing dark/auto theme functionality for cap

## 0.5.4

### Patch Changes

- cd98bf4: refactor: clean up the script loading
