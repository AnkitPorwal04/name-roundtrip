# NameRoundtrip

A customer signs up as Đỗ Hà An. Their receipt says Đo Ha An. Where did the accents go?

NameRoundtrip helps you catch changes like this in a save-and-reload test. It includes 16 invented examples, from a one-character name to a long name with several parts. It makes no assumptions about which names are valid.

[Check two CSV files](https://zorroson2110.github.io/name-roundtrip/csv/) · [Compare one name](https://zorroson2110.github.io/name-roundtrip/) · [Contribute](CONTRIBUTING.md) · [Get the latest release](https://github.com/zorroson2110/name-roundtrip/releases/latest)

## Install from GitHub

```sh
npm install https://github.com/zorroson2110/name-roundtrip/releases/download/v0.2.0/name-roundtrip-0.2.0.tgz
```

Import the helpers from `name-roundtrip` in your tests.

## Compare two CSV files

A roster goes into a new app. When you export it again, some records have moved, a name is shorter, and a few accents are missing. The [CSV checker](https://zorroson2110.github.io/name-roundtrip/csv/) will show you which records to inspect. **Try sample files** runs a five-row example. You can also [download the checker](https://github.com/zorroson2110/name-roundtrip/releases/download/v0.2.0/name-roundtrip-csv.html) and open it offline.

Pick the unique ID and full name in each file. IDs must be stable strings, so `01` and `1` are different. Blank or duplicate IDs stop the comparison. A missing source name is an input error. A name erased during import is a difference.

### Command line

After installing the package, run this with Node 22 or newer.

```sh
npx --no-install name-roundtrip before.csv after.csv --id person_id --name full_name
```

The defaults are `id`, `name` and `--delimiter comma`. For a different layout on the right, add `--after-id key --after-name display_name --after-delimiter tab`. Both files accept comma, semicolon or tab separators. Use `--exact` to report changes in Unicode normalization.

| Exit code | Meaning |
| --- | --- |
| 0 | All names and IDs matched |
| 1 | Changed names, added records or missing records |
| 2 | Invalid input, unreadable file or ambiguous match |

The JSON report contains counts, record numbers and possible causes. It omits names, IDs, filenames and character codes. The header counts as record 1. A quoted newline is part of the same record. Empty lines are ignored. Anyone with the source files can use the record numbers to locate the affected rows, so review the report before sharing.

### JavaScript

```js
import { compareCSV } from 'name-roundtrip/csv'

const result = compareCSV('id,name\n01,Đỗ Hà An', 'key;full\n01;Đo Ha An', {
  afterId: 'key', afterName: 'full', afterDelimiter: 'semicolon'
})
console.log(result.differences)
// [{ before: 2, after: 2, reason: 'diacritics or marks' }]
```

Pass UTF-8 text. To check bytes before decoding, use `decodeCSV(bytes)` from the same module. Each file can contain up to 4 MiB, 25,000 data records, 128 columns and 250,000 cells including headers. The maximum cell length is 8,192 UTF-16 units. For spreadsheets, export a UTF-8 CSV file first.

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
