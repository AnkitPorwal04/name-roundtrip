#!/usr/bin/env node
import {open} from 'node:fs/promises'
import {compareCSV, CSVError, decodeCSV, MAX_BYTES} from './compare.js'

const help = 'Usage: name-roundtrip BEFORE.csv AFTER.csv [--id id] [--name name] [--delimiter comma|semicolon|tab] [--after-id id] [--after-name name] [--after-delimiter comma|semicolon|tab] [--exact]'
const flags = new Map([
  ['--id','id'], ['--name','name'], ['--delimiter','delimiter'],
  ['--after-id','afterId'], ['--after-name','afterName'], ['--after-delimiter','afterDelimiter']
])
function parse(args) {
  const options = {}, files = []
  for (let i = 0; i < args.length; i++) {
    const token = args[i]
    if (token === '--exact') options.mode = 'exact'
    else if (flags.has(token)) {
      const value = args[++i]
      if (!value || value.startsWith('--') || Object.hasOwn(options,flags.get(token))) throw new CSVError(help)
      options[flags.get(token)] = value
    } else if (token.startsWith('-')) throw new CSVError(help)
    else files.push(token)
  }
  if (files.length !== 2) throw new CSVError(help)
  return {files,options}
}
async function read(path) {
  const file = await open(path, 'r')
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new CSVError('Use a regular file up to 4 MiB.')
    return decodeCSV(await file.readFile())
  } finally { await file.close() }
}

const args = process.argv.slice(2)
if (args.length === 1 && args[0] === '--help') console.log(help)
else {
  try {
    const {files,options} = parse(args)
    const result = compareCSV(await read(files[0]), await read(files[1]), options)
    console.log(JSON.stringify(result, null, 2))
    process.exitCode = result.ok ? 0 : 1
  } catch (error) {
    console.error(error instanceof CSVError ? error.message : 'Could not read the CSV files.')
    process.exitCode = 2
  }
}
