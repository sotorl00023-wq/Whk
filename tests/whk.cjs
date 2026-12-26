// Run from the repository root with Node 22+ via node tests/whk.cjs
// Small DOM stub for state and calculation checks only. Does not exercise browser layout.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.events={};this.value='';this.classList={toggle(){},add(){},remove(){}}}
 set textContent(v){this._text=String(v);this.children=[]}
 get textContent(){return (this._text||'')+this.children.map(e=>e.textContent||e).join(' ')}
 setAttribute(a,v){this.attrs[a]=v}
 getAttribute(a){return this.attrs[a]}
 removeAttribute(a){delete this.attrs[a]}
 addEventListener(a,f){(this.events[a]??=[]).push(f)}
 dispatchEvent(e){for(let f of this.events[e.type]||[])f(e);this['on'+e.type]?.(e)}
 click(){this.dispatchEvent({type:'click'})}
 append(...n){this.children.push(...n)}
 prepend(...n){this.children.unshift(...n)}
 add(n){this.append(n)}
 get firstChild(){return this.children[0]}
 get lastElementChild(){return this.children.at(-1)}
 replaceChildren(...n){this.textContent='';this.append(...n)}
 all(){return this.children.flatMap(c=>typeof c==='object'?[c,...c.all()]:[])}
 querySelectorAll(sel){return this.all().filter(c=>sel==='input'?c.tag==='input':sel==='.f3>*'?false:c.className===sel.slice(1))}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 contains(){return false}
 cloneNode(){return new El()}
 focus(){} close(){} showModal(){} setCustomValidity(){} scrollIntoView(){}
}
const storage={}
function load(){
 const els={}, wrap=new El()
 for(const m of html.matchAll(/<([a-z0-9]+) [^<>]*?\bid="([^"]+)"[^>]*>/g)){
  const e=els[m[2]]=new El(m[1])
  e.value=m[0].match(/value="([^"]*)"/)?.[1]||''
  e.checked=m[0].includes('checked')
 }
 const $=k=>{assert(els[k],k);return els[k]}
 const doc=Object.assign(new El(),{body:new El(),getElementById:$,createElement:t=>new El(t),createElementNS:(ns,t)=>new El(t),querySelector:()=>wrap,querySelectorAll:s=>s==='#kdays .ws'?$('kdays').querySelectorAll('.ws'):[]})
 const ctx=vm.createContext({document:doc,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},console,Date,Event,setTimeout(){},navigator:{},MutationObserver:class{observe(){}},Option:class extends El{},addEventListener(){},confirm:()=>true})
 ctx.window=ctx
 for(const js of scripts)vm.runInContext(js,ctx)
 return {ctx,$}
}
const fire=(e,t)=>e.dispatchEvent({type:t,preventDefault(){}})
let {ctx,$}=load()
const set=(id,x)=>$(id).value=String(x)
const out=(id,x)=>assert.equal($(id).textContent,x,id)
$('phase').click();set('seed',4000);set('cost',350);set('target',30000);fire($('planForm'),'submit')
out('balance','$4,000.00')
assert.match($('forecast').textContent,/11.4주/)
set('ldate',new Date(Date.now()-15*864e5).toISOString().slice(0,10));set('category','숙소');set('repeat','7');set('lamt',300);fire($('lform'),'submit')
out('balance','$3,100.00')
;({ctx,$}=load())
out('balance','$3,100.00')
set('jgi',2500);set('jtaxIn',375);set('jco','Job');set('jdate','2026-12-01');fire($('jgi'),'input')
assert.equal($('jamt').value,'2125.00')
fire($('jform'),'submit')
out('balance','$5,225.00')
set('pfy',2026);fire($('pfy'),'change');out('tdue','$0.00')
$('creset').click();$('creset').click()
;({ctx,$}=load())
out('balance','$5,225.00')
assert.equal(JSON.parse(storage['ledger-v1']).opening.arch[0].rows.length,4)
console.log('PASS initial funds, runway, repeat, reload, payroll, tax, archive')
const weekday=new Date();weekday.setDate(weekday.getDate()-weekday.getDay())
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const day=iso(weekday)
storage['calc-v1']=JSON.stringify({c:{jobs:[{id:'j1',r1:20,r2:35,rh:50},{id:'j2',r1:15,r2:18,rh:25}]},wk:{ka:day,L:7,ws:1,d:{[day]:{h:{j1:5,j2:2},hol:false}}}})
;({ctx,$}=load())
out('kg','$175.00')
vm.runInContext('jobs[0].sun=60;calc();persist()',ctx)
out('kg','$175.00')
set('jobPick','j2');fire($('jobPick'),'change');out('kg','$36.00')
set('kcyc',14);fire($('kcyc'),'change')
set('jobPick','j1');fire($('jobPick'),'change')
assert.equal($('kcyc').value,'7')
const input=$('kdays').querySelectorAll('input')[0]
input.value='';fire(input,'input');input.value='1.5';fire(input,'input')
out('kg','$90.00')
;({ctx,$}=load())
out('kg','$90.00')
set('jobPick','j2');fire($('jobPick'),'change')
assert.equal($('kcyc').value,'14')
console.log('PASS legacy calendar, two jobs, frozen wages, Sunday rate, independent pay cycles')
const old=JSON.parse(storage['ledger-v1'])
old.entries=[{kind:'payslip',company:'X',amount:500,gross:800,date:'2026-08-01'},
{kind:'payslip',company:'X',amount:40000,gross:50000,date:'2026-09-01',ytd:true,withheld:7500},
{kind:'payslip',company:'Y',amount:800,gross:1000,date:'2026-09-04',withheld:200}]
old.opening.arch.push({name:'older',amt:25})
storage['ledger-v1']=JSON.stringify(old)
;({ctx,$}=load())
out('balance','$5,250.00')
set('pfy',2026);fire($('pfy'),'change')
out('tdue','$850.00')
out('pgross','$51,000.00')
old.entries[2].withheld=null
storage['ledger-v1']=JSON.stringify(old)
;({ctx,$}=load())
set('pfy',2026);fire($('pfy'),'change')
out('tdue','원천징수액 1건 미입력')
console.log('PASS YTD deduplication, two employers, missing withholding, legacy archive')

