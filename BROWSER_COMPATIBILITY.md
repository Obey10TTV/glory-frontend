# Glory browser compatibility

## Production build

The compatibility targets are iOS and desktop Safari 15, Chrome and Edge 90, and Firefox 90. Android WebView and Samsung Internet 15 need separate device checks. Targets describe the build settings, not certification of those versions.

The old production minifier emitted range conditions such as `(width <= 700px)`. Older Safari dropped the entire condition and kept desktop layouts on narrow screens. This squeezed the editorial cards, trust strip and footer links. The original main bundle contained 77 range conditions and nine other sheets contained 27 more. Vite now targets older engines for both JavaScript and CSS. Its build check recursively reads every output stylesheet, including split route assets, and fails on range syntax. Minification may combine queries, so the check counts remaining incompatible syntax rather than comparing rule totals.

The production audit found 125 media blocks across 17 stylesheets with zero range conditions. The 48 JavaScript bundles had no direct calls to Object.hasOwn, Array.at, Array.toSorted or Promise.withResolvers. The app now uses own-property checks, serialised URL parameters and a secure random checkout key fallback. Both checkout providers accept the fallback format.

## Layout and interaction

The existing mobile breakpoints remain in place. Viewport heights fall back to vh, including the drawer, sign-in and chat. Storefronts fall back to ordinary media queries when container sizing is unavailable. Navigation, document contents, storefront media and sticky purchase controls use explicit component state. Focus outlines have a fallback. Older engines may omit some checked-state outlines, hover styles and floating widget offsets that depend on :has(). Native input indicators remain available. Storefront scroll animations are optional.

## Verification

Run `npm run build` and then run `npx playwright test tests/responsive.spec.js` with PLAYWRIGHT_PRODUCTION=1 and PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173. Install Playwright Chromium, Firefox and WebKit first. The suite uses mocked APIs and checks document overflow, element bounds and compact home layouts. Its widths in CSS pixels are 320, 360, 375, 390, 393, 412, 414, 428, 430, 480, 600, 768, 820, 1024, 1280, 1440 and 1920. The UK home page also runs in the opposite orientation.

Playwright engines used on Windows were Chromium 151.0.7922.34, Firefox 153.0 and WebKit 26.5 with an iPhone 6 Plus viewport. These tests cannot reproduce the iOS 15 engine, device browser chrome or hardware. Physical iOS 15 devices, Android WebView, Samsung Internet, Edge and older desktop browsers require separate testing. Production payments, email delivery and live account permissions are outside the mocked checks.
