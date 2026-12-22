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
├── scripts/                       Local preview and accessibility checks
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

Run these from a second terminal in the repository. The browser check needs the local server above. Puppeteer normally downloads a compatible browser during installation. For an existing Chrome installation, set `PUPPETEER_EXECUTABLE_PATH` to its executable before running the browser check.

```sh
npm run check
npm test
npm run lint
npm run test:a11y
npm audit
```

- `check` compares both tracked pages with their sources without rewriting the files.
- `test` checks the built routes, metadata, fragments, image attributes, published file list and localized PDFs.
- `lint` checks JavaScript syntax and validates both HTML pages.
- `test:a11y` checks both languages at 375 and 1440 pixels. Inspect manual review findings, especially text over gradients. Automated results alone cannot establish WCAG conformance.

## Internationalization

Edit matching keys in [es.json](i18n/es.json) and [en.json](i18n/en.json). To introduce a label, add a key such as `project.summary` to both files and insert `{{project.summary}}` in the appropriate template. Keep HTML and links in the template. Translated values are escaped as text. The build checks for missing and unused translations.

Spanish is served at `/` and English at `/en/`. The switcher remembers the selected language when local storage is available. The explicit Spanish link uses `/?lang=es` to override a remembered English preference. Keep section IDs identical across locales.

## CV management

The [profile cards](i18n/portfolio.html.in) are the source for all six download links. The header and contact section reuse their URLs. Current filenames in [assets](assets/) follow this pattern.

```text
Barbara_Bernhard_CV_<profile>_<language>_2026_Actualizado.pdf
```

Use `TravelTech`, `QA` or `Business_Analyst` for the profile and `ES` or `EN` for the language. Replace the intended public PDF after checking the language, personal details and metadata. When filenames change, update the corresponding template references, [redirects](_redirects) and any affected tests. Build and open all six downloads.

The build excludes the older PDFs. Temporary redirects preserve their links as the CVs evolve. Both legacy QA links lead to the Spanish QA CV and the tourism link leads to the Spanish TravelTech CV. The former hybrid profile covered several roles, so its link opens the Spanish profile picker. Restart the preview server after changing these rules.

## Projects and assets

Add project markup to [projects.html.in](i18n/partials/projects.html.in) with a stable ID. Link to the evidence from the relevant skill. Add localized descriptions, captions and alternative text. Store optimized JPG, PNG or WebP files directly under `assets/` with case-sensitive filenames, intrinsic dimensions and lazy loading for noncritical images. Use `{{root}}assets/filename.webp` so both pages resolve the same file.

For a technology logo, review the SVG, source and usage terms, record the attribution in [the asset notices](assets/stack/LICENSE.txt) and add a `{{logo.name}}` placeholder next to the visible name in [stack.html.in](i18n/partials/stack.html.in). The build embeds each decorative logo once.

## Maintenance

1. Update experience, education and technology categories in [the section templates](i18n/partials/). Edit the main layout for competencies, profile cards, personal interests and contact information.
2. Update both languages. Run the build and checks, then review the generated HTML changes alongside their sources.
3. Test keyboard navigation, language switching, mobile menus, PDF downloads and gallery controls. Keep drafts, local reports and private documents out of Git.
4. If a build reports an unexpected file in `dist/`, inspect it and move any obsolete output outside that directory before rebuilding. The build does not delete local files.

## Deployment

[Netlify configuration](netlify.toml) runs `node i18n/build.mjs && node --test` and publishes only `dist/`. The build includes referenced assets, the six current PDFs, third-party notices, `robots.txt` and a two-page sitemap. The English route uses its own index file. PDF responses request download and cache revalidation.

The [quality workflow](.github/workflows/quality.yml) checks pull requests, pushes to `main` and manual runs. It does not deploy. Confirm the connected Netlify site and production branch before an approved release. Check both public routes, the sitemap, share image and downloaded PDFs after release.

## Author

**Bárbara Bernhard** · [LinkedIn](https://www.linkedin.com/in/barbara-bernhard/) · [GitHub](https://github.com/Barbyland) · [Portfolio](https://barbara-bernhard.netlify.app/)

## License

No reuse license has been declared for this project’s original code or content. Photographs, CVs and project materials remain subject to their owners’ rights. Third-party logos and trademarks belong to their respective owners. See the [SVG sources and licenses](assets/stack/LICENSE.txt).
