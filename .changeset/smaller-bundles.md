---
"@better-captcha/core": minor
"@better-captcha/react": minor
"@better-captcha/preact": minor
"@better-captcha/vue": minor
"@better-captcha/svelte": minor
"@better-captcha/solidjs": minor
"@better-captcha/lit": minor
---

Smaller bundles: importing one provider no longer pulls in the other eleven or the provider registry, and `BetterCaptcha` no longer ships build-time metadata. `loadProviderClass` now rejects for unknown providers instead of throwing synchronously.
