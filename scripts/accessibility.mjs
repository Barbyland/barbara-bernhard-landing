import { readFileSync } from 'node:fs';
import pa11y from 'pa11y';

const config = JSON.parse(readFileSync(new URL('../.pa11yci', import.meta.url), 'utf8'));
const viewports = [config.defaults.viewport, { width: 1440, height: 960 }];

for (const url of config.urls) {
  for (const viewport of viewports) {
    const { issues } = await pa11y(url, { ...config.defaults, viewport });
    // axe distingue entre infracciones y elementos que requieren inspección manual.
    const review = issues.filter(issue => issue.runnerExtras?.needsFurtherReview);
    const failures = issues.filter(issue => !issue.runnerExtras?.needsFurtherReview);
    console.log(url, viewport.width + 'px', failures.length, 'errors,', review.length, 'manual checks');
    for (const issue of review) console.warn('Review', issue.code, issue.selector);
    for (const issue of failures) console.error(issue.code, issue.selector, issue.message);
    if (failures.length) process.exitCode = 1;
  }
}
