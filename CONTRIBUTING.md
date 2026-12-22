# Add an example

Choose an invented name that helps reproduce one specific failure. Include the input, the changed output and a short explanation of what your example catches. You don’t need to share your own name or a customer record.

A few useful places to start

- A test that catches truncation halfway through a character outside the basic multilingual plane.
- A browser example for editing a right-to-left name in a left-to-right form.
- A regression case for an application that changes an apostrophe during a CSV round trip.

Add a passing control and a failing example to the test suite. If you add a sample to the built-in list, give it a unique ID and update the count in the README. Keep the library focused on preserving input. Rules for deciding whether a particular string is a real name belong outside the project.

Run `npm test` and `npm run build` and include the rebuilt demo. Contributions use the MIT license.

To run the browser checks locally, run `npm install`, `npx playwright install chromium`, then `npm run test:browser`. The automated checks also cover Firefox and WebKit.

## Working on CSV checks

Use invented data in `test/csv.test.js`. Include a second file with a different row order so the test catches accidental position-based matching. Check both the report and any error output for private data. File contents, identifiers, filenames and original headers should never appear there.

The demo and CLI use `csv/compare.js`. Run `npm run build` to regenerate both pages, then run `npm test` and `npm run test:browser`. Include changed files in `docs/` with your pull request. Please keep real exports out of the repository and issues.
