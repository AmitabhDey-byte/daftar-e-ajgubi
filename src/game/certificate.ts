import type { HearingCase } from './model';

export function certificate(file:HearingCase,name:string) {
  const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
  const record=`1924/${file.events.length}/${file.actions.length}`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Certificate — ${escape(name)}</title>
<style>body{background:#ede0bc;color:#35291d;font:19px/1.6 Georgia,serif;padding:5vw}main{max-width:880px;margin:auto;border:7px double #98733b;padding:5vw;text-align:center}h1{font-size:42px;line-height:1.1}h2{font-size:32px}small{letter-spacing:.12em}dl{display:grid;grid-template-columns:1fr 1fr;text-align:left;border-block:1px solid;padding:18px}dd{margin:0;text-align:right}footer{margin-top:50px}button{padding:12px}@media print{body{background:white;padding:0}button{display:none}}</style>
<main><small>CALCUTTA BUREAU OF IMPOSSIBLE AFFAIRS · EST. 1897</small><p>দপ্তর-এ-আজগুবি</p><h1>Official Certificate of<br>Occupational Absurdity</h1>
<p>This certifies that</p><h2>${escape(name || 'Nyara')}</h2><p>has appeared before the Owl Judge and received the following recorded ruling:</p>
<h2>${escape(file.verdict.label)}</h2><p>${escape(file.verdict.consequence)}</p><dl><dt>Productivity</dt><dd>${file.productivity} / 100</dd><dt>Office chaos</dt><dd>${file.chaos} / 100</dd><dt>Recorded actions</dt><dd>${file.actions.length}</dd><dt>Time served</dt><dd>${file.durationMs/1000} seconds</dd><dt>Record number</dt><dd>${record}</dd></dl>
<p><em>${escape(file.mostRidiculousIncident?.note ?? 'No incident exceeded the statutory absurdity threshold.')}</em></p>
<footer>Owl Judge · Disciplinary Division<br>17 Bhootnath Lane, off Park Street, Calcutta<br><small>Valid in triplicate, even when printed once.</small></footer></main><p style="text-align:center"><button onclick="print()">Print certificate</button></p></html>`;
}

export function downloadCertificate(file:HearingCase,name:string) {
  const url=URL.createObjectURL(new Blob([certificate(file,name)],{type:'text/html;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='bureau-certificate.html';link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
