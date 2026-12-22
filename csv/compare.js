import { compareName } from '../index.js'

export const MAX_BYTES = 4 * 1024 * 1024
const separators = {comma: ',', semicolon: ';', tab: '\t'}

// Error messages intentionally exclude filenames, headers, IDs and cell values.
export class CSVError extends Error {}

export function decodeCSV(bytes) {
  if (bytes.byteLength > MAX_BYTES) throw new CSVError('Use a file up to 4 MiB.')
  try {
    return new TextDecoder('utf-8', {fatal:true}).decode(bytes)
  } catch {
    throw new CSVError('Save the file as UTF-8 and try again.')
  }
}

// Only an unquoted line break ends a record. Empty physical lines are skipped.
function records(text, delimiter) {
  if (typeof text !== 'string' || text.length > MAX_BYTES ||
      new TextEncoder().encode(text).length > MAX_BYTES) throw new CSVError('Use up to 4 MiB of UTF-8 text.')
  if (!Object.hasOwn(separators, delimiter)) throw new CSVError('Choose comma, semicolon or tab.')
  const sep = separators[delimiter]
  if (text.includes('\0') || !text.isWellFormed()) throw new CSVError('Invalid text. Check the file encoding.')
  const rows = []
  let row = [], cell = '', quoted = false, closed = false, cells = 0
  function finishCell() {
    if (row.length >= 128 || ++cells > 250000) throw new CSVError('Use up to 128 columns and 250,000 cells.')
    row.push(cell)
    cell = ''
    closed = false
  }
  function finishRow() {
    if (!row.length && !cell && !closed) return
    finishCell()
    if (rows.length && row.length !== rows[0].length) {
      throw new CSVError('Wrong column count in record ' + (rows.length + 1) + '.')
    }
    if (rows.length > 25000) throw new CSVError('Use at most 25,000 data records.')
    rows.push(row)
    row = []
  }
  for (let i = text.startsWith('\uFEFF') ? 1 : 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i+1] === '"') { cell += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (c === sep) finishCell()
    else if (c === '\r' || c === '\n') {
      finishRow()
      if (c === '\r' && text[i+1] === '\n') i++
    } else if (closed || (c === '"' && cell)) {
      throw new CSVError('Unexpected quote or text in record ' + (rows.length + 1) + '.')
    } else if (c === '"') quoted = true
    else cell += c
    if (cell.length > 8192) throw new CSVError('A cell exceeds 8,192 UTF-16 units.')
  }
  if (quoted) throw new CSVError('Unclosed quote in record ' + (rows.length + 1) + '.')
  finishRow()
  if (rows.length < 2) throw new CSVError('Include a header and at least one data record.')
  const header = rows[0]
  if (header.length < 2) throw new CSVError('Choose the correct separator. At least two columns are required.')
  if (header.some(s => !s.trim()) || new Set(header).size !== header.length) {
    throw new CSVError('Use unique, nonempty column headers.')
  }
  return rows
}

export function csvHeaders(text, delimiter = 'comma') {
  return records(text, delimiter)[0]
}

function indexFile(text, options, side) {
  try {
    const [headers, ...rows] = records(text, options.delimiter)
    const key = headers.indexOf(options.id)
    const value = headers.indexOf(options.name)
    if (key < 0 || value < 0 || key === value) throw new CSVError('Choose distinct ID and name columns.')
    const index = new Map()
    for (let i = 0; i < rows.length; i++) {
      const id = rows[i][key], name = rows[i][value], record = i + 2
      if (!id.trim()) throw new CSVError('Blank ID in record ' + record + '.')
      if (index.has(id)) throw new CSVError('Duplicate ID in records ' + index.get(id).record + ' and ' + record + '.')
      if (side === 'Before' && !name.trim()) throw new CSVError('Blank source name in record ' + record + '.')
      index.set(id, {name, record})
    }
    return index
  } catch (error) {
    if (error instanceof CSVError) throw new CSVError(side + ' file. ' + error.message)
    throw error
  }
}

// Match exact string IDs, never positions or fuzzy name guesses.
export function compareCSV(before, after, options = {}) {
  const {id = 'id', name = 'name', delimiter = 'comma', mode = 'nfc'} = options
  if (!['nfc','exact'].includes(mode)) throw new CSVError('Choose nfc or exact comparison.')
  const source = indexFile(before, {id,name,delimiter}, 'Before')
  const saved = indexFile(after, {
    id:options.afterId ?? id, name:options.afterName ?? name,
    delimiter:options.afterDelimiter ?? delimiter
  }, 'After')
  const counts = {matched:0, changed:0, missing:0, added:0}
  const differences = []
  for (const [key, a] of source) {
    const b = saved.get(key)
    if (!b) {
      counts.missing++
      differences.push({before:a.record, after:null, reason:'missing record'})
      continue
    }
    saved.delete(key)
    const {ok, reason} = compareName(a.name, b.name, mode)
    if (ok) counts.matched++
    else {
      counts.changed++
      differences.push({before:a.record, after:b.record, reason})
    }
  }
  for (const b of saved.values()) {
    counts.added++
    differences.push({before:null, after:b.record, reason:'new record'})
  }
  return {ok:!differences.length, mode, counts, differences}
}
