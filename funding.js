(function(root){
'use strict';
var KEY='emordes-funding-v1', TYPES=['tickets','sponsor','gig','drop','workshop','grant','donation'];
function metrics(entries,now){
 var today=new Date((now||new Date()).toISOString().slice(0,10)+'T00:00:00Z'),end=new Date('2027-11-01T00:00:00Z'),start=new Date('2026-12-16T00:00:00Z');
 var received=0,pledged=0,byType={};TYPES.forEach(function(t){byType[t]={received:0,pledged:0}});
 entries.forEach(function(e){if(!byType[e.type]||!['received','pledged'].includes(e.status)||!Number.isFinite(e.amount)||e.amount<=0)return;byType[e.type][e.status]+=e.amount;if(e.status==='received')received+=e.amount;else pledged+=e.amount});
 var days=Math.max(0,(end-today)/86400000),remaining=Math.max(0,10000-received),expected=10000*Math.max(0,Math.min(1,(today-start)/(end-start)));
 return {received:received,pledged:pledged,byType:byType,remaining:remaining,pace:days?remaining/(days/30.436875):remaining,progress:Math.min(100,received/100),onTrack:received>=expected,days:days};
}
if(typeof module!=='undefined')module.exports={metrics:metrics};
if(!root.document)return;
var entries=[],editing=null,form=document.getElementById('funding-form'),notice=document.getElementById('funding-notice');
function valid(e){return e&&typeof e.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.source==='string'&&TYPES.includes(e.type)&&Number.isFinite(e.amount)&&e.amount>0&&['pledged','received'].includes(e.status)&&typeof e.note==='string'}
try{var stored=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(stored)||!stored.every(valid))throw Error();entries=stored}catch(e){notice.textContent='Saved data could not be read. New entries will replace it only when saved.'}
var money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
function cash(n){return money.format(n)}
function el(tag,text,cls){var n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function persist(next){try{localStorage.setItem(KEY,JSON.stringify(next));entries=next;notice.textContent='Saved on this device.';return true}catch(e){notice.textContent='Storage is unavailable. Your changes have not been saved.';return false}}
function reset(){editing=null;form.reset();var now=new Date();form.elements.date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');document.getElementById('funding-save').textContent='Add entry';document.getElementById('funding-cancel').hidden=true}
function render(){var m=metrics(entries);document.getElementById('funding-raised').textContent=cash(m.received);document.getElementById('funding-pledged').textContent=cash(m.pledged)+' pledged, not included in raised';var progress=document.getElementById('funding-progress');progress.value=m.progress;progress.textContent=m.progress.toFixed(1)+'%';document.getElementById('funding-pace').textContent=m.remaining===0?'Goal reached':m.days?cash(m.pace)+' / month needed':'Deadline passed. '+cash(m.remaining)+' remaining';document.getElementById('funding-track').textContent=m.remaining===0?'Goal reached':m.onTrack?'On track':'Behind pace';
 var list=document.getElementById('funding-entries');list.replaceChildren();if(!entries.length)list.append(el('p','Nothing raised yet. Add your first pledge or payment.','fine'));
 entries.slice().sort(function(a,b){return b.date.localeCompare(a.date)}).forEach(function(e){var row=el('article',undefined,'card funding-entry');row.append(el('p',e.date+' / '+e.type+' / '+e.status,'mono'),el('h3',e.source),el('p',cash(e.amount),'funding-amount'));if(e.note)row.append(el('p',e.note,'fine'));var actions=el('div',undefined,'funding-actions'),edit=el('button','Edit','btn'),del=el('button','Delete','btn funding-secondary');edit.type=del.type='button';edit.setAttribute('aria-label','Edit '+e.source);del.setAttribute('aria-label','Delete '+e.source);edit.onclick=function(){editing=e.id;['date','source','type','amount','status','note'].forEach(function(k){form.elements[k].value=e[k]});document.getElementById('funding-save').textContent='Save changes';document.getElementById('funding-cancel').hidden=false;form.scrollIntoView({block:'start'});form.elements.source.focus()};del.onclick=function(){if(root.confirm('Delete this funding entry?')&&persist(entries.filter(function(x){return x.id!==e.id}))){if(editing===e.id)reset();render()}};actions.append(edit,del);row.append(actions);list.append(row)});
 var totals=document.getElementById('funding-totals');totals.replaceChildren();TYPES.forEach(function(t){var row=el('div',undefined,'funding-total');row.append(el('span',t),el('span',cash(m.byType[t].received)+' received / '+cash(m.byType[t].pledged)+' pledged'));totals.append(row)});
}
form.addEventListener('submit',function(event){event.preventDefault();if(!form.reportValidity())return;var data=new FormData(form),entry={id:editing||crypto.randomUUID(),date:data.get('date'),source:data.get('source').trim(),type:data.get('type'),amount:Math.round(Number(data.get('amount'))*100)/100,status:data.get('status'),note:data.get('note').trim()};if(!valid(entry)||!entry.source){notice.textContent='Enter a source and a positive amount.';return}var next=editing?entries.map(function(e){return e.id===editing?entry:e}):entries.concat(entry);if(persist(next)){reset();render()}});
document.getElementById('funding-cancel').onclick=reset;
root.addEventListener('storage',function(event){if(event.key!==KEY)return;try{var next=JSON.parse(event.newValue||'[]');if(Array.isArray(next)&&next.every(valid)){entries=next;render()}}catch(e){}});
reset();render();
})(typeof window!=='undefined'?window:globalThis);
