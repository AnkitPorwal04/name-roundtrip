export type Delimiter = 'comma' | 'semicolon' | 'tab'
export type CSVOptions = {
  id?: string
  name?: string
  delimiter?: Delimiter
  afterId?: string
  afterName?: string
  afterDelimiter?: Delimiter
  mode?: 'nfc' | 'exact'
}
export type CSVReport = {
  ok: boolean
  mode: 'nfc' | 'exact'
  counts: {matched: number, changed: number, missing: number, added: number}
  differences: Array<{before: number | null, after: number | null, reason: string}>
}
export const MAX_BYTES: number
export class CSVError extends Error {}
export function decodeCSV(bytes: Uint8Array | ArrayBuffer): string
export function csvHeaders(text: string, delimiter?: Delimiter): string[]
export function compareCSV(before: string, after: string, options?: CSVOptions): CSVReport
