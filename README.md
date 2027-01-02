# Bárbara Bernhard — Professional portfolio

[Visit the portfolio](https://barbara-bernhard.netlify.app/) · [LinkedIn](https://www.linkedin.com/in/barbara-bernhard/) · [GitHub](https://github.com/Barbyland)

## Project overview

This bilingual portfolio connects 15 years in B2B travel operations with work in TravelTech, quality assurance and business analysis. Recruiters can follow a skill to a project, inspect supporting evidence and download a CV for the role they are hiring for.

**En español** — El portfolio reúne mi trayectoria profesional, formación y proyectos. Cada perfil tiene un CV en español y otro en inglés, con acceso a las evidencias de mi trabajo.

## Features

- Separate Spanish (Argentina) and US English pages with a language switcher that preserves the current section when possible.
- TravelTech, QA & Test Automation and Business Analysis profiles. Each language offers three matching PDFs from the header, profile cards and contact section.
- Expandable responsibilities at Essential Travel, professional event photos and project galleries including FARO and Vialid.
- Keyboard navigation, visible focus, a skip link, accessible image dialogs and support for reduced motion.
- Responsive layouts and direct links to CVs, projects and full-size images even when JavaScript is unavailable.
- Optional analytics with bilingual privacy controls and a persistent way to change the decision in the footer.

## Tech stack

The site uses semantic HTML, CSS Grid and Flexbox, system fonts and vanilla JavaScript. A small Node.js build combines templates, translations and local SVGs into static pages. There is no client framework, production npm dependency or server-side application.

Tools listed in the professional experience and technology sections describe Bárbara’s work and education. Development checks for this repository use the Node.js test runner, html-validate and Pa11y with HTML_CodeSniffer and axe.

## Project structure

```text
.
├── .github/workflows/quality.yml   GitHub Actions checks
├── .htmlvalidate.json             HTML rules
├── .pa11yci                       Local URLs and accessibility settings
├── _redirects                     Previous Spanish CV routes on Netlify
├── assets/                        Images, project evidence and CVs
│   └── stack/                     Local SVGs and third-party notices
├── i18n/
│   ├── portfolio.html.in          Page layout and navigation
│   ├── partials/                  Experience, projects, stack, education and social links
│   ├── es.json / en.json          Paired translation catalogs
│   ├── build.mjs                  Rendering and translation checks
│   └── publish.mjs                Production file selection and sitemap
├── scripts/                       Local preview, accessibility and offline analytics checks
├── analytics.js                   Consent UI and direct Google tag integration
├── tests/site.test.mjs            Tests against the production output
├── index.html / en/index.html     Generated pages tracked in Git
├── script.js / styles.css         Browser behavior and presentation
├── package.json / package-lock.json
├── netlify.toml                   Build, publish directory and headers
└── dist/                          Generated public site, ignored by Git
```

## Getting started

Use Git, Node.js 24.8+ in the 24.x line and npm. Run these commands from a terminal.

```sh
git clone https://github.com/Barbyland/barbara-bernhard-landing.git
cd barbara-bernhard-landing
npm ci
npm run build
npm start
```

Open [Spanish](http://127.0.0.1:4174/?lang=es) or [English](http://127.0.0.1:4174/en/). Rebuild after editing a source file. Restart the server when adding or renaming assets. It serves only `dist/` and supplies consistent MIME types for WebP images and PDF downloads.

### Quality checks

Run these from a second terminal in the repository. Only the accessibility check needs the local server above. Puppeteer normally downloads a compatible browser during installation. For an existing Chrome installation, set `PUPPETEER_EXECUTABLE_PATH` to its executable before running the browser checks.

```sh
npm run check
npm test
npm run lint
npm run test:analytics
npm run test:a11y
npm audit
```

- `check` compares both tracked pages with their sources without rewriting the files.
- `test` checks the built routes, metadata, fragments, image attributes, published file list and localized PDFs.
- `lint` checks JavaScript syntax and validates both HTML pages.
- `test:analytics` serves the build through Chrome request interception. It simulates the production origin, replaces the Google script with an inert response and checks the commands the site would send. No test hits reach Google. Set `GA_SCREENSHOTS` to an output directory outside the repository for optional previews.
- `test:a11y` checks both languages at 375 and 1440 pixels. Inspect manual review findings, especially text over gradients. Automated results alone cannot establish WCAG conformance.

## Internationalization

Edit matching keys in [es.json](i18n/es.json) and [en.json](i18n/en.json). To introduce a label, add a key such as `project.summary` to both files and insert `{{project.summary}}` in the appropriate template. Keep HTML and links in the template. Translated values are escaped as text. The build checks for missing and unused translations.

Spanish is served at `/` and English at `/en/`. The switcher remembers the selected language when local storage is available. The explicit Spanish link uses `/?lang=es` to override a remembered English preference. Keep section IDs identical across locales.

## Analytics and privacy

The [production build](i18n/publish.mjs) supplies the web stream ID `G-TQ6G8LYER8` only with Netlify's `NETLIFY=true` and `CONTEXT=production`. [The local script](analytics.js) also requires the exact origin `https://barbara-bernhard.netlify.app` and explicit consent. The UI can be previewed locally. Preview deployments, localhost and other origins cannot load the tag, even with a saved preference. A domain change requires reviewing both gates, cookie scope and canonical URLs.

This is [basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode). Until acceptance the site does not initialize a Google queue, load a Google script or buffer interactions. The direct Google tag uses Google's `www.googletagmanager.com/gtag/js` endpoint without a Tag Manager container. Only analytics storage is granted. Ad storage, ad user data, personalization and Google Signals stay disabled.

The first-party preference `portfolio-analytics-v1` stores the choice and expiration for 180 days. With storage blocked, the choice only applies to the current document. The footer reopens the dialog. Withdrawal disables collection, clears the two first-party GA cookies and reloads the document if necessary. It cannot recall previous hits. The cookie lifetime is capped at 60 days without renewal. GA processes IP addresses and pseudonymous identifiers after consent. Review data transfers, retention and the bilingual notice before release.

### Web stream checklist before release

1. In **Admin → Data streams → Web**, verify the single portfolio stream and turn off [Enhanced measurement](https://support.google.com/analytics/answer/9216061?hl=en), including history changes, downloads and outbound clicks. Avoid additional tags or automatic events configured in the account. The site disables automatic [page views](https://developers.google.com/analytics/devguides/collection/ga4/views) and sends one per effective page after consent. GA manages sessions and other built-in events.
2. Review data sharing, ad links, Google Signals and user-provided data collection. Keep advertising and user-provided data collection off. Enable [data redaction](https://support.google.com/analytics/answer/13544947?hl=en) for email and sensitive parameters. Set [event data retention](https://support.google.com/analytics/answer/7667196?hl=en) to two months and review the reset setting separately from the cookie lifetime.
3. In **Admin → Data display → Custom definitions → Create custom dimension**, choose **Event** scope. Create one dimension for each of the seven exact parameter names below. Use a readable display name and save each one. [Custom dimensions guide](https://support.google.com/analytics/answer/14240153?hl=en).

| Event | Event-scoped parameters |
| --- | --- |
| All four events | `site_language` (es or en, based on the page) |
| `page_view` | Built-in page location and referrer only in addition to the shared language |
| `cv_download_click` | `cv_profile` (traveltech, qa, business_analysis), `cv_language` (es, en), `placement` (header, profiles, contact) |
| `project_interaction` | `project_id` (stable project ID), `action_type` (evidence, demo, repository, internal_link), `placement` |
| `contact_click` | `channel` (linkedin, github, email), `placement` (hero, contact) |

Register `placement` once. Review the allowlist when adding projects. Clicks show intent only. Direct PDF visits, menu expansion, zoom and personal photos are outside these events. No User-ID, click text, destination URLs or email addresses are included in custom parameters. Page location is restricted to the two canonical paths. Only recognized referrer origins and campaign values are forwarded. For example, use `?utm_source=linkedin&utm_medium=social&utm_campaign=portfolio` and check session source/medium in **Reports → Acquisition → Traffic acquisition**. Never put personal data in links.

### Verifying delivery after authorization

Use [DebugView](https://support.google.com/analytics/answer/7201382?hl=en) in **Admin → Data display**. Prefer a separately authorized test stream and isolated build for live integration tests. Regular preview builds intentionally stay offline. For an approved live check, review the [developer traffic filter](https://support.google.com/analytics/answer/13296662?hl=en) first and enable debugging for just the test browser with Tag Assistant. Do not ship `debug_mode` or a query-string bypass.

1. Start with a fresh browser profile and no debugging extension. Inspect Network and storage before a decision, after rejection and after reload. Expect no Google tag, collection requests or GA cookies.
2. In a separate debug session, accept, select the test device in DebugView and inspect one `page_view` per load. Check automatic `session_start` for a new session. Switch ES/EN, reload and follow anchors. Inspect the actual collection payloads for clean location and referrer, safe campaign values and absent personal data, including automatically added fields.
3. Check the six CVs from all three locations, evidence, demos, repositories, internal links and each contact channel. Match each click to a single event with the fields above. Check for duplicate automatic events before marking `cv_download_click` as a key event.
4. Disconnect the debugger. Withdraw permission from the footer. Verify the cookies disappear, the page reloads and no further tag or collection requests occur. Check again after switching languages. Investigate any unexpected transmissions before release.

## Quality assurance, testing and deployment — documented incident

A real production incident during the bilingual GA4 launch was diagnosed, fixed and verified in [Pull Request #4](https://github.com/Barbyland/barbara-bernhard-landing/pull/4) ([QA case study and validation notes](https://github.com/Barbyland/barbara-bernhard-landing/pull/4#issuecomment-7976309471)).

- **Problem and root cause:** the production Measurement ID differed from the intended GA4 data stream; a stale cookie identifier in the regression test caused consent-withdrawal assertions to fail after the ID correction.
- **Fix:** corrected the production configuration, bilingual privacy text and documentation; regenerated both pages; updated the automated cookie test to derive its name from the configured ID.
- **Regression:** 14 Node.js tests passed. An offline/intercepted browser test verified 39 analytics events per language (78 total), consent acceptance, rejection and withdrawal, cookie removal, language redirection and URL filtering.
- **Accessibility:** automated checks reported zero errors for tested ES/EN mobile and desktop viewports; the reported color-contrast cases still require manual review.
- **Delivery:** GitHub PR checks passed; the change was merged into `main` and published on Netlify. A GA4 Realtime smoke test confirmed receipt of `page_view`, `project_interaction` and `cv_download_click` in the intended property.

The 78 browser-test events were intercepted and **were not sent to Google**. The live smoke test confirms event reception, not a full custom-dimensions or historical-reporting audit. This case illustrates reproducible debugging, regression testing, privacy validation and a Git → PR → CI → Netlify production workflow.

## CV management

The [profile cards](i18n/portfolio.html.in) are the source for all six download links. The header and contact section reuse their URLs. Current filenames in [assets](assets/) follow this pattern.

```text
Barbara_Bernhard_CV_<profile>_<language>_2026_Actualizado.pdf
```

Use `TravelTech`, `QA` or `Business_Analyst` for the profile and `ES` or `EN` for the language. Replace the intended public PDF after checking the language, personal details and metadata. When filenames change, update the corresponding template references, [redirects](_redirects) and any affected tests. Build and open all six downloads.

The build excludes the older PDFs. Temporary redirects preserve their links as the CVs evolve. Both legacy QA links lead to the Spanish QA CV and the tourism link leads to the Spanish TravelTech CV. The former hybrid profile covered several roles, so its link opens the Spanish profile picker. Restart the preview server after changing these rules.

### 2027-01-01 — GA4 page view regression

- The Google tag prepared an automatic view before destination settings took effect. The site also queued a manual view. After consent, `analytics.js` now applies the existing privacy, URL, cookie and page view options through `set` before `js`, reuses them in `config` and retains the manual event with its language.
- The intercepted real tag produced two views per load before the fix and one afterwards in both languages. All nine CV clicks per language were preserved and the synthetic URL marker was filtered. No test hits reached Google. Analytics and Tag Manager settings were unchanged.
- Build, translation checks, lint, 20 Node tests, 42 queued events per language and accessibility checks passed. The [investigation and reproduction steps](docs/GA4-PAGE-VIEW.md) cover the CI assertions and the separate real-tag transport check.

- [PR #7](https://github.com/Barbyland/barbara-bernhard-landing/pull/7) merged `f321e0f` as [`5e045a3`](https://github.com/Barbyland/barbara-bernhard-landing/commit/5e045a31f5b3c9c5030ad9723d3452a8550c6ece) with an identical tree. [Main CI](https://github.com/Barbyland/barbara-bernhard-landing/actions/runs/53228719496) passed. Netlify served the approved scripts in [Spanish](https://barbara-bernhard.netlify.app/?lang=es) and [English](https://barbara-bernhard.netlify.app/en/).
- Replaying the published files with the real tag and blocked network access yielded one view per load, including a reload with saved consent, with the correct language and nine distinct CV click events per language. Revoking consent removed both GA cookies in each language. URL filtering, preview and localhost exclusions passed. All six live PDFs matched the [expected SHA-256 values](tests/cv-sha256.json).

### 2026-12-31 — Final CVs, education and Digital Match

The second set of six PDFs supersedes the earlier December exports. The originals include expanded language details and remove the junior label from both Business Analyst titles. The Spanish TravelTech source had a duplicate-download suffix. Public paths, redirects, SEO tags, analytics consent and deployment settings are unchanged. [Source SHA-256 values](tests/cv-sha256.json) are checked against the built downloads.

**Scope and provenance**

- Before this pass, the working tree already contained the first CV refresh, education dates, badge styling, translations, generated pages and README changes. The untracked automation PNG and FARO JPEG were left untouched and are outside the build.
- Updated both i18n dictionaries, education and project partials, generated HTML, styles and the image viewer. Separated course dates, issuance dates and the UM ceremony. The intermediate TECLAB document is a statement of pending issuance. C1.1 refers to a passed course. The secondary diploma is listed after the two higher education qualifications.
- Added 16 education WebPs and the supplied Digital Match screenshot. Only flattened derivatives may be included. Replace sensitive pixels before resizing and encoding, remove metadata and inspect full-size copies before release. Do not link to validation records or put unredacted source documents in the repository. Keep the rolled diploma photo. The older badge validation link was replaced with a local image.
- Added Digital Match to the analytics allowlist and updated the intercepted event checks. Project results are attributed to assisted reviews. The private project suite was not rerun. No internal records or private links are included.

**Local regression checks**

- Build, bilingual synchronization, lint and 20 Node tests passed, including six new cases in `tests/review.test.mjs`. A stale generated badge PNG was moved out of dist. Resolved badge alt text, heading hierarchy and the distinction between static download links and JS-generated menu entries.
- Chrome verified all 18 download entries, six browser downloads with matching SHA-256, all 16 education images and the Digital Match screenshot in each language. ES → EN → ES passed, with no console errors or horizontal page overflow at 320, 390, 768, 1024 and 1440 px.
- The 16 education files each contain a single VP8 image payload. Visual inspection covered redactions and the selected photo. Metadata checks cannot detect personal data printed in pixels. The owner approved the redacted copies and visual layout.
- The analytics suite checked 42 events per language, including nine CV clicks per language, consent changes, cookie removal and preview exclusions. Requests were intercepted. No production events were sent.
- Pa11y reported zero errors in ES and EN at 375 and 1440 px. The existing 13 mobile and 14 desktop contrast notices per language concern the hero and consent banner. CSS palette review against the darkest hero gradient stop gives at least 6.05:1 for regular text and 4.25:1 for the large teal heading. Navy on white in the notice is 13.97:1. These calculations do not establish full WCAG conformance.
- Ten external links returned HTTP 200, including the demo and Labs. Both LinkedIn variants returned HTTP 999. The July 2026 profile export lists QA in March–July 2025 and automation ending in June 2026. The portfolio follows the supplied August–December 2025 and March–July 2026 periods. The export also lists Web Development through June 2022. The site reports only the certificate date, May 17, 2022.
- Final pre-PR review matched all 16 WebPs to the approved copies and all six browser downloads to the supplied PDF hashes. The staged changes exclude source certificates, editable documents, unrelated images, temporary files and access credentials. Build, translation checks, lint, all 20 Node tests, analytics and accessibility checks were repeated locally.

**Production verification · 2026-12-31**

[PR #6](https://github.com/Barbyland/barbara-bernhard-landing/pull/6) merged the approved head `8b93ac5` into main as [20fb402](https://github.com/Barbyland/barbara-bernhard-landing/commit/20fb402b65d2fa8d40fa0d88fb609f2139f83fca). The [PR workflow](https://github.com/Barbyland/barbara-bernhard-landing/actions/runs/52966502639), Netlify Deploy Preview and [main workflow](https://github.com/Barbyland/barbara-bernhard-landing/actions/runs/52967390745) passed.

- Netlify served [Spanish](https://barbara-bernhard.netlify.app/?lang=es) and [English](https://barbara-bernhard.netlify.app/en/). Both matched the release HTML after accounting for the production measurement ID, comments and whitespace. CSS and scripts matched. All 49 checked paths returned HTTP 200 and all four legacy redirects returned the expected 302 destinations.
- Chrome verified ES → EN → ES, five widths from 320 to 1440 px, internal anchors and 18 localized download links. All six browser downloads matched the [source SHA-256 values](tests/cv-sha256.json). No browser console or page errors were observed.
- The 16 education WebPs, including the two badges, matched the approved redacted gallery byte for byte. All opened in both languages, as did the Digital Match screenshot. The demo and Labs links both returned HTTP 200.
- Consent checks passed for rejection, persistence, acceptance, withdrawal, cookie removal and expiry. The intercepted loader test verified 42 queued events per language. With the real Google tag, no loader or collection requests were observed before opt-in. Each tested profile download click produced one `cv_download_click` with the expected language and profile.
- **Analytics finding at release.** In fresh browser contexts, one initial consent grant generated one `page_view` command in the site queue but two outgoing `page_view` payloads per page, one without `site_language` and one with it. This reproduced in ES and EN without download clicks. Collection requests were intercepted before delivery, so historical reporting remains unverified. The [subsequent investigation](docs/GA4-PAGE-VIEW.md) identified the client-side cause and verified the fix. No analytics configuration was changed.

## Projects and assets

Add project markup to [projects.html.in](i18n/partials/projects.html.in) with a stable ID. Link to the evidence from the relevant skill. Add localized descriptions, captions and alternative text. Store optimized JPG, PNG or WebP files directly under `assets/` with case-sensitive filenames, intrinsic dimensions and lazy loading for noncritical images. Use `{{root}}assets/filename.webp` so both pages resolve the same file.

For a technology logo, review the SVG, source and usage terms, record the attribution in [the asset notices](assets/stack/LICENSE.txt) and add a `{{logo.name}}` placeholder next to the visible name in [stack.html.in](i18n/partials/stack.html.in). The build embeds each decorative logo once.

## Maintenance

1. Update experience, education and technology categories in [the section templates](i18n/partials/). Edit the main layout for competencies, profile cards, personal interests and contact information.
2. Update both languages. Run the build and checks, then review the generated HTML changes alongside their sources.
3. Test keyboard navigation, language switching, mobile menus, PDF downloads and gallery controls. Keep drafts, local reports and private documents out of Git.
4. If a build reports an unexpected file in `dist/`, inspect it and move any obsolete output outside that directory before rebuilding. The build does not delete local files.

## Deployment

Keep `netlify.toml` at the repository root. If Netlify supplies a regular `dist/netlify.toml` before rendering, the build moves it to a unique ignored backup outside the publish directory. Local builds reject it. The public file list stays strict in both environments, including checks for unexpected files and links.

Both languages use the same 1200 × 630 JPEG in their static Open Graph and Twitter tags. The previous v4 URL remains available for cached cards. Use a new filename for each revision. Preview metadata intentionally points to production, so test the same asset path on the preview host and recheck social crawlers after release.

[Netlify configuration](netlify.toml) runs `node i18n/build.mjs && node --test` and publishes only `dist/`. The build includes referenced assets, the six current PDFs, third-party notices, `robots.txt` and a two-page sitemap. The English route uses its own index file. PDF responses request download and cache revalidation.

The [quality workflow](.github/workflows/quality.yml) checks pull requests, pushes to `main` and manual runs. It does not deploy. Confirm the connected Netlify site and production branch before an approved release. Check both public routes, the sitemap, share image and downloaded PDFs after release.

## Author

**Bárbara Bernhard** · [LinkedIn](https://www.linkedin.com/in/barbara-bernhard/) · [GitHub](https://github.com/Barbyland) · [Portfolio](https://barbara-bernhard.netlify.app/)

## License

No reuse license has been declared for this project’s original code or content. Photographs, CVs and project materials remain subject to their owners’ rights. Third-party logos and trademarks belong to their respective owners. See the [SVG sources and licenses](assets/stack/LICENSE.txt).
