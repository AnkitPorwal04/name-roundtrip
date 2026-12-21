# NameRoundtrip

A customer signs up as Đỗ Hà An. Their receipt says Đo Ha An. Where did the accents go?

NameRoundtrip helps you catch changes like this in a save-and-reload test. It includes 16 invented examples, from a one-character name to a long name with several parts. It makes no assumptions about which names are valid.

[Open the demo](https://zorroson2110.github.io/name-roundtrip/) · [Contribute](CONTRIBUTING.md) · [Get the latest release](https://github.com/zorroson2110/name-roundtrip/releases/latest)

## Install from GitHub

```sh
npm install github:zorroson2110/name-roundtrip
```

Import the helpers from `name-roundtrip` in your tests.

## Try it in your browser

Open `docs/index.html`. Pick a sample, paste the value your app returned and click **Compare names**. You’ll see the first code point that changed. Nothing gets uploaded.

## Use it in a test

```js
import { assertNames } from 'name-roundtrip'

await assertNames(async (value, id) => {
  const key = 'test-profile-' + id
  await profiles.save(key, { displayName: value })
  const profile = await profiles.read(key)
  return profile.displayName
})
```

Use a test database. Replace the example calls with your own save and read functions, and clean up the test profiles afterwards. The helper calls your function once per sample, in order. It reports failed sample IDs together.

For a smaller test, pass your own cases.

```js
import { testNames } from 'name-roundtrip'

const cases = [{ id: 'tone', value: 'Đỗ Hà An' }]
const results = await testNames(s => s.toLowerCase(), { cases })
console.log(results)
```

## What counts as a change?

By default, `é` and an `e` followed by a combining acute accent count as a match. Pass `{ mode: 'exact' }` to the test helpers to catch that difference too.

`compareName(input, output, mode)` returns a match flag, a possible explanation and the first raw Unicode difference. Positions start at zero and count code points. The labels are clues. They can’t tell you which layer changed the data.

A failed callback produces a failed test, and the remaining samples still run. Reports include sample IDs and differing character codes. Use invented test data, especially if CI logs are public.

Run `node examples/minimum-length.js` from the repository root to see this offline. The [example form](examples/minimum-length.js) rejects `李` because it requires at least two characters, then returns `林安` unchanged.

## Development

Use Node 22 or newer. Run `npm test` and `npm run build`. There are no runtime dependencies.

See [W3C guidance on personal names](https://www.w3.org/International/questions/qa-personal-names) and [Unicode’s person name formatting guidelines](https://www.unicode.org/reports/tr35/tr35-personNames.html) for the range of naming conventions a form may encounter.
