
const $=id=>document.getElementById(id)
const report=$('report')
const transforms={
  marks:s=>s.normalize('NFD').replace(/\p{M}/gu,''),
  same:s=>s,lower:s=>s.toLowerCase(),short:s=>s.split(/\s/)[0],
  ascii:s=>s.replace(/[^\x00-\x7f]/g,''),normalize:s=>s.normalize()
}
function write(tag,s,parent=report){
  const el=document.createElement(tag)
  el.textContent=s
  parent.append(el)
  return el
}
function line(a,b){
  const row=write('div','')
  row.className='item'
  write('b',a,row)
  write('span',b,row)
}
function clear(){
  report.hidden=true
  report.replaceChildren()
  $('status').textContent=''
}
function compare(){
  clear()
  const a=$('input').value,b=$('saved').value
  if (!a){$('status').textContent='Enter a sample name first.';return}
  const r=compareName(a,b,$('mode').value)
  report.hidden=false
  write('h2',r.ok?'Match':'Check the returned name')
  const d=r.firstDifference
  if(d) write('p','First difference at code point '+(d.index+1)+' ('+r.reason+'). '+(d.expected||'End of text')+' → '+(d.actual||'end of text')+'.')
  else write('p','Every code point came back unchanged.')
  line('Original',codePoints(a).join(' '))
  line('Returned',codePoints(b).join(' ')||'Empty')
}
function change(){
  const action=$('action').value
  $('suite').disabled=action==='manual'
  $('saved').value=action==='manual'?'':transforms[action]($('input').value)
  if(action==='manual'){clear();$('saved').focus()} else compare()
}
for(const s of samples) $('case').add(new Option(s.value+' · '+s.detail,s.id))
$('case').onchange=()=>{
  $('input').value=samples.find(s=>s.id===$('case').value).value
  change()
}
$('input').oninput=()=>{if($('action').value==='manual') clear();else change()}
$('action').onchange=change
$('mode').onchange=compare
$('saved').oninput=()=>{$('action').value='manual';$('suite').disabled=true;clear()}
$('run').onclick=compare
$('suite').onclick=async()=>{
  const r=await testNames(transforms[$('action').value],{mode:$('mode').value})
  clear()
  report.hidden=false
  write('h2',r.filter(s=>s.ok).length+' of '+r.length+' names matched')
  r.forEach((s,i)=>line(samples[i].value,(s.ok?'Pass · ':'Check · ')+s.reason))
}
$('case').onchange()
