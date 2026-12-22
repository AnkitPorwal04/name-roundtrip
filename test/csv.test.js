import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {compareCSV, csvHeaders, CSVError, decodeCSV, MAX_BYTES} from 'name-roundtrip/csv'

const simple = 'id,name\nk,李'
test('ID matching survives reordering, UTF-8 BOM, newlines, escaped quotes and header changes', () => {
  const a = '\uFEFFid,name,note\r\n01,"Sol, ""Ana""","a\r\nb"\r\n\r\n1,李,end\r\n'
  const b = 'Full name;Key\n李;1\n"Sol, ""Ana""";01'
  assert.deepEqual(csvHeaders(a), ['id','name','note'])
  const result = compareCSV(a,b,{afterDelimiter:'semicolon',afterId:'Key',afterName:'Full name'})
  assert.equal(result.ok, true)
  assert.equal(result.counts.matched, 2)
})
test('record numbers skip blank lines, count a quoted line break once and preserve leading zeros', () => {
  const a = 'id,name\n01,"Hi\nthere"\n\n02,Li\n03,É'
  const b = 'id,name\n03,E\n1,Li\n01,"Hi\nthere"'
  const result = compareCSV(a,b)
  assert.deepEqual(result.counts,{matched:1,changed:1,missing:1,added:1})
  assert.deepEqual(result.differences,[
    {before:3,after:null,reason:'missing record'},
    {before:4,after:2,reason:'diacritics or marks'},
    {before:null,after:3,reason:'new record'}
  ])
})
test('default Unicode equivalence and strict comparison work on TSV data', () => {
  const a = 'key\tperson\n7\tRené', b = a.normalize('NFD')
  const opts = {delimiter:'tab',id:'key',name:'person'}
  assert.equal(compareCSV(a,b,opts).ok,true)
  assert.equal(compareCSV(a,b,{...opts,mode:'exact'}).differences[0].reason,'normalization')
})
test('distinguishes blank, cut, replaced and punctuation changes', () => {
  const source = "id,name\n1,Án\n2,𠮷野 咲\n3,Đỗ\n4,O’Neal"
  const saved = "id,name\n1,\n2,𠮷\n3,Đ�\n4,O'Neal"
  assert.deepEqual(compareCSV(source,saved).differences.map(i=>i.reason),
    ['empty','shortened','replacement character','apostrophe style'])
})
test('never guesses ambiguous keys or accepts partial files', () => {
  for (const file of ['', 'id,name\n', 'id,id\nk,k','id, \nx,y','id,name\n,李',
    'id,name\nk','id,name\nk,L,1','id,name\nk,"L', 'id,name\nk,L"i',
    'id,name\nk,"L"i', 'id,name\nk,a\0b', 'id,name\nk,\ud800',simple+'\nk,林']) {
    assert.throws(()=>compareCSV(file,simple), CSVError)
    assert.throws(()=>compareCSV(simple,file), CSVError)
  }
  assert.throws(()=>compareCSV('id,name\nk, ',simple), /Blank source/)
  for (const opts of [{name:'id'},{id:'other'},{mode:'loose'},{delimiter:'colon'}]) {
    assert.throws(()=>compareCSV(simple,simple,opts),CSVError)
  }
})
test('file size, cell limits and encoding are enforced', () => {
  assert.throws(()=>decodeCSV(Uint8Array.from([0xff])),/UTF-8/)
  assert.throws(()=>decodeCSV(new Uint8Array(MAX_BYTES+1)),/4 MiB/)
  assert.throws(()=>csvHeaders(simple+'a'.repeat(8192)),/8,192/)
  assert.throws(()=>csvHeaders('id,name\n'+'a,b\n'.repeat(25001)),/25,000/)
  assert.throws(()=>csvHeaders('a,'.repeat(128)+'b\nk,v'),/128 columns/)
})
test('names, identifiers, other cells and headers stay out of reports and errors', () => {
  const a = 'id,name,privateHeader\nprivateKey,privateName,secret'
  const b = a.replace('privateName','private')
  assert.doesNotMatch(JSON.stringify(compareCSV(a,b)), /private|secret|U\+/)
  assert.throws(()=>compareCSV(a,b+'\nprivateKey,privateName,secret'),e=>
    e.message.includes('Duplicate ID') && !/private|secret/.test(e.message))
})
test('CLI returns 0 for equality, 1 for differences and 2 for an unusable input', t => {
  const dir = mkdtempSync(join(tmpdir(),'nr-csv-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const a=join(dir,'private-a.csv'), b=join(dir,'private-b.csv')
  const run = (...extra) => spawnSync(process.execPath,['csv/cli.js',a,b,...extra],{encoding:'utf8'})
  writeFileSync(a,simple)
  assert.equal(run().status,2)
  assert.doesNotMatch(run().stderr,/private/)
  writeFileSync(b,'uid;person\nk;李')
  const args = ['--after-id','uid','--after-name','person','--after-delimiter','semicolon']
  assert.equal(run(...args).status,0)
  writeFileSync(b,'uid;person\nk;林')
  const changed=run(...args)
  assert.equal(changed.status,1)
  assert.equal(JSON.parse(changed.stdout).counts.changed,1)
  assert.doesNotMatch(changed.stdout,/李|林|private/)
  assert.equal(run('--wrong').status,2)
})
