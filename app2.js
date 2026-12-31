"use strict";
/* Revier-App Forst 3, Teil 2 von 2 */
function vVerwaltung(){
  const rows=S.mitglieder.slice().sort((a,b)=>(b.aktiv-a.aktiv)||String(a.name||a.email||"").localeCompare(String(b.name||b.email||""),"de"));
  const neu=rows.filter(m=>!m.aktiv).length;
  return `<div class="bar"><h2>Verwaltung</h2></div>
  <div class="grid2">
    <section class="panel"><div class="panel-head"><h2>Mitglieder</h2>${neu?`<span class="chip signal">${neu} gesperrt</span>`:""}</div>
      <div class="tw"><table><thead><tr><th>Name</th><th class="opt">E-Mail</th><th>Rolle</th><th>Status</th></tr></thead><tbody>
      ${rows.map(m=>`<tr class="click" tabindex="0" data-act="edit-mitglied" data-id="${esc(m.user_id)}"><td class="wa">${esc(m.name||"")}</td><td class="opt">${esc(m.email||"")}</td><td>${m.rolle==="admin"?"Jagdpächter":m.rolle==="gast"?"Gast (nur Karte)":"Mitjäger"}</td><td>${m.aktiv?'<span class="chip ok">aktiv</span>':'<span class="chip signal">gesperrt</span>'}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="small">Neuen Mitjäger anlegen: im Supabase-Dashboard unter Authentication, Users auf „Add user“ und „Create new user“ tippen, E-Mail und Startpasswort eintragen und „Auto Confirm User“ anhaken. Er erscheint danach hier als gesperrt. Antippen, Namen eintragen und freischalten.</p>
    </section>
    <section class="panel"><h2>QField-Abgleich</h2>
      <p class="small">${S.karteStand?"Letzter Abgleich: "+esc(new Date(S.karteStand).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"}))+", "+S.karte.length+" Kartenobjekte.":"Noch kein Abgleich gelaufen."} Der Abgleich läuft stündlich über GitHub (Actions, „QField-Abgleich“), dort auch sofort startbar. Er übernimmt Lage und Name aus QField; Zustand, Kontrolle und Bemerkung pflegst du hier.</p>
    </section>
    <section class="panel"><h2>Datensicherung</h2>
      <p class="small">Im kostenlosen Supabase-Tarif gibt es keine automatischen Backups. Sichere die Daten regelmäßig, zum Beispiel einmal im Monat.</p>
      <div class="bar"><button class="btn btn-primary" data-act="backup">Alle Daten sichern (JSON)</button><button class="btn" data-act="export-strecke">Streckenliste CSV</button><button class="btn" data-act="export-verkauf">Verkauf CSV</button></div>
    </section>
  </div>`;
}
function openMitglied(id){
  const m=S.mitglieder.find(x=>x.user_id===id);if(!m)return;
  const self=id===S.uid;
  const body=`<div class="field full"><label for="mg-name">Name</label><input id="mg-name" type="text" value="${esc(m.name||"")}" autocomplete="off"></div>
    <p class="hint">E-Mail: ${esc(m.email||"")}</p>
    <div class="field"><label for="mg-rolle">Rolle</label><select id="mg-rolle"${self?" disabled":""}><option value="jaeger"${m.rolle==="jaeger"?" selected":""}>Mitjäger</option><option value="gast"${m.rolle==="gast"?" selected":""}>Gast (nur Karte)</option><option value="admin"${m.rolle==="admin"?" selected":""}>Jagdpächter (Admin)</option></select></div>
    <div class="field check"><input type="checkbox" id="mg-aktiv"${m.aktiv?" checked":""}${self?" disabled":""}><label for="mg-aktiv">Zugang aktiv</label></div>
    ${self?'<p class="hint">Deine eigene Rolle und deinen Zugang kannst du hier nicht ändern.</p>':""}`;
  openModal("Mitglied bearbeiten",body,{onSave:async()=>{
    const upd={name:$("mg-name").value.trim()};
    if(!self){upd.rolle=$("mg-rolle").value;upd.aktiv=$("mg-aktiv").checked;}
    const r=await sb.from("mitglieder").update(upd).eq("user_id",id).select("user_id");
    if(r.error)throw r.error;if(!r.data||!r.data.length)throw {message:"permission denied"};
    await refresh(true);return true;
  },onDelete:null});
}
const VIEWS={uebersicht:vUebersicht,strecke:vStrecke,ansitz:vAnsitz,verkauf:vVerkauf,aufgaben:vAufgaben,einrichtungen:vEinrichtungen,karte:vKarte,verwaltung:vVerwaltung};

/* ---------- Rendern ---------- */
let jjSig="";
function renderHeader(){
  const r=S.revier;$("brand-sub").textContent=(r?[r.name,r.hegegemeinschaft?"Hegegemeinschaft "+r.hegegemeinschaft:""].filter(Boolean).join(", "):"")+(S.owner?"":S.gast?" (Gastzugang)":" (Mitjäger-Zugang)");
  $("jj").parentNode.style.display=S.gast?"none":"";
  const years=new Set([jjOf(todayStr())]);
  S.strecke.concat(S.verkauf).forEach(r=>{const j=jjOf(r.datum);if(j!=null)years.add(j);});
  const ys=Array.from(years).sort((a,b)=>b-a);
  const sig=ys.join(",")+"|"+S.jj;
  if(sig!==jjSig){
    jjSig=sig;
    $("jj").innerHTML=ys.map(y=>`<option value="${y}"${y===S.jj?" selected":""}>${jjLabel(y)}</option>`).join("")+`<option value="alle"${S.jj==="alle"?" selected":""}>Alle</option>`;
  }
  const t=todayStr(),over=S.todos.filter(x=>!x.erledigt&&x.faellig&&x.faellig<=t).length;
  document.querySelectorAll("#tabs button").forEach(b=>{
    b.hidden=S.gast?b.dataset.tab!=="karte":((b.dataset.tab==="verkauf"||b.dataset.tab==="verwaltung")&&!S.owner);
    const on=b.dataset.tab===S.tab;b.setAttribute("aria-selected",on);
    const base={uebersicht:"Übersicht",strecke:"Streckenliste",ansitz:"Ansitz",verkauf:"Verkauf",aufgaben:"To-dos",einrichtungen:"Einrichtungen",karte:"Karte",verwaltung:"Verwaltung"}[b.dataset.tab];
    b.innerHTML=esc(base)+(b.dataset.tab==="aufgaben"&&over?`<span class="cnt" title="fällig oder überfällig">${over}</span>`:"")+(b.dataset.tab==="verwaltung"&&S.mitglieder.some(m=>!m.aktiv)?`<span class="cnt" title="gesperrte Mitglieder">${S.mitglieder.filter(m=>!m.aktiv).length}</span>`:"");
  });
}
function updateDatalists(){
  const fill=(id,arr)=>{const el=$(id);const h=arr.map(v=>`<option value="${esc(v)}"></option>`).join("");if(el.innerHTML!==h)el.innerHTML=h;};
  fill("dl-wildart",uniq(WILDARTEN.concat(S.strecke.map(r=>r.wildart))));
  fill("dl-ort",S.einrichtungen.map(e=>e.name).filter(Boolean).sort((a,b)=>a.localeCompare(b,"de")).concat(uniq(S.strecke.map(r=>r.ort).concat(S.todos.map(r=>r.ort))).filter(o=>!S.einrichtungen.some(e=>norm(e.name)===norm(o)))));
  fill("dl-erleger",uniq(S.strecke.map(r=>r.erleger)));
  fill("dl-kaeufer",uniq(S.verkauf.map(r=>r.kaeufer)));
  fill("dl-ware",uniq(WAREN.concat(S.verkauf.map(r=>r.ware))));
}
function setKlassen(w){const arr=KLASSEN[w]||KLASSEN_STD;$("dl-klasse").innerHTML=arr.map(v=>`<option value="${esc(v)}"></option>`).join("");}

function render(){
  const a=document.activeElement;
  const fid=a&&a.id&&a.closest&&a.closest("#view")?a.id:null;
  let sel=null;try{if(fid&&typeof a.selectionStart==="number")sel=[a.selectionStart,a.selectionEnd];}catch(e){}
  renderHeader();
  if(MAP){try{MAP.remove();}catch(e){}MAP=null;}
  if(S.tab!=="karte")document.body.classList.remove("k-full");
  $("view").innerHTML=VIEWS[S.tab]();
  if(S.tab==="karte")mountMap();
  updateDatalists();
  if(fid){const el=$(fid);if(el){el.focus();try{if(sel)el.setSelectionRange(sel[0],sel[1]);}catch(e){}}}
}

/* ---------- Formulare ---------- */
let modal=null,lastFocus=null,delTimer=null;
function fieldHTML(f,val){
  const id="f-"+f.k,cls="field"+(f.full?" full":"");
  if(f.t==="checkbox")return `<div class="${cls} check"><input type="checkbox" id="${id}"${val?" checked":""}><label for="${id}">${esc(f.l)}</label></div>`;
  const lab=`<label for="${id}">${esc(f.l)}${f.req?' <span class="req">*</span>':""}</label>`;
  let inp;
  if(f.t==="textarea")inp=`<textarea id="${id}" rows="${f.rows||3}">${esc(val)}</textarea>`;
  else if(f.t==="select")inp=`<select id="${id}">${f.opts.map(o=>`<option value="${esc(o)}"${o===val?" selected":""}>${esc(o)}</option>`).join("")}</select>`;
  else if(f.t==="multi"){const vs=Array.isArray(val)?val:[];return `<div class="${cls}"><span class="lab">${esc(f.l)}</span><div class="multi" id="${id}">${f.opts.map((o,i)=>`<label><input type="checkbox" value="${esc(o)}"${vs.indexOf(o)>=0?" checked":""}>${esc(o)}</label>`).join("")}</div></div>`;}
  else if(f.t==="anblick"){return `<div class="${cls}"><span class="lab">${esc(f.l)}</span><div class="anb" id="${id}"></div><div><button type="button" class="btn btn-small" id="anb-add">Anblick hinzufügen</button></div></div>`;}
  else if(f.t==="strecke"){
    const opts=S.strecke.slice().sort((a,b)=>cmpStrecke(b,a)).slice(0,300);
    inp=`<select id="${id}"><option value="">keine Verknüpfung</option>${opts.map(r=>`<option value="${esc(r.id)}"${r.id===val?" selected":""}>${esc(streckeLabel(r))}</option>`).join("")}</select>`;
  }
  else inp=`<input id="${id}" type="${f.t}"${f.list?` list="${f.list}"`:""}${f.step!=null?` step="${f.step}"`:""}${f.min!=null?` min="${f.min}"`:""}${f.t==="number"?' inputmode="decimal"':""}${f.req?" required":""} value="${esc(val==null?"":val)}" autocomplete="off">`;
  return `<div class="${cls}">${lab}${inp}</div>`;
}
function nowHM(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");}
function defaults(col){
  const t=todayStr();
  if(col==="ansitze")return {datum:t,beginn:nowHM(),jaeger:(S.me&&SCHUETZEN.indexOf(S.me.name)>=0)?S.me.name:"",anblick:[]};
  if(col==="einrichtungen")return {typ:"",zustand:"gut"};
  if(col==="strecke")return {datum:t,anzahl:1,art:"Erlegt",verwertung:"offen",jagdart:"Ansitz",erleger:""};
  if(col==="verkauf")return {datum:t,zahlungsart:"Bar",bezahlt:false};
  return {kategorie:"Sonstiges",prio:"normal",erledigt:false};
}
const TITLES={einrichtungen:["Einrichtung anlegen","Einrichtung bearbeiten"],revier:["Revier-Informationen","Revier-Informationen bearbeiten"],behoerde:["Behörde","Behörde bearbeiten"],strecke:["Strecke erfassen","Strecke bearbeiten"],verkauf:["Verkauf erfassen","Verkauf bearbeiten"],todos:["Aufgabe anlegen","Aufgabe bearbeiten"],ansitze:["Ansitz erfassen","Ansitz bearbeiten"],rechnung_daten:["Rechnungsdaten","Rechnungsdaten bearbeiten"]};

function openModal(title,body,opts){
  lastFocus=document.activeElement;
  $("m-title").textContent=title;
  $("m-body").innerHTML=body;
  const del=$("m-del");del.hidden=!opts.onDelete;del.classList.remove("armed");del.textContent="Löschen";
  $("m-save").disabled=false;$("m-save").textContent="Speichern";
  modal=opts;
  $("overlay").hidden=false;
  const touch=window.matchMedia&&matchMedia("(pointer:coarse)").matches;
  const first=$("m-body").querySelector("input:not([type=date]):not([type=time]),select,textarea");if(first&&!touch)first.focus();
}
function closeModal(){$("overlay").hidden=true;modal=null;clearTimeout(delTimer);if(lastFocus&&lastFocus.focus&&document.body.contains(lastFocus))lastFocus.focus();}

/* Auswahlliste mit „Andere (selbst eingeben)“: das Textfeld f-<k> bleibt Träger des Werts */
function comboize(k,groups,ph){
  const inp=$("f-"+k);if(!inp)return null;
  inp.removeAttribute("list");
  const sel=document.createElement("select");sel.id="f-"+k+"-sel";
  inp.before(sel);
  const lab=inp.closest(".field").querySelector("label");if(lab)lab.setAttribute("for",sel.id);
  const fill=()=>{
    const gs=groups().filter(g=>g.opts.length),cur=inp.value.trim(),all=[].concat(...gs.map(g=>g.opts));
    sel.innerHTML=`<option value="">${esc(ph)}</option>`+gs.map(g=>{const o=g.opts.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");return gs.length>1&&g.label?`<optgroup label="${esc(g.label)}">${o}</optgroup>`:o;}).join("")+`<option value="__andere">Andere (selbst eingeben)</option>`;
    const hit=all.find(x=>norm(x)===norm(cur));
    if(!cur){sel.value="";inp.hidden=true;}
    else if(hit){sel.value=hit;inp.value=hit;inp.hidden=true;}
    else{sel.value="__andere";inp.hidden=false;}
  };
  sel.addEventListener("change",()=>{
    if(sel.value==="__andere"){inp.hidden=false;inp.value="";inp.focus();}
    else{inp.hidden=true;inp.value=sel.value;}
    inp.dispatchEvent(new Event("input"));
  });
  fill();return fill;
}
function ortGruppen(){
  const ein=uniq(S.einrichtungen.map(e=>e.name).filter(Boolean)).sort((a,b)=>a.localeCompare(b,"de"));
  const weitere=uniq(S.strecke.map(r=>r.ort).concat(S.todos.map(r=>r.ort)).filter(o=>o&&String(o).trim()&&!S.einrichtungen.some(e=>norm(e.name)===norm(o)))).sort((a,b)=>a.localeCompare(b,"de"));
  return [{label:"Einrichtungen",opts:ein},{label:"Weitere Orte",opts:weitere}];
}
/* ---------- Wildbret-Rechnungen ---------- */
/* Rechnungsvorlage Wildbret im Briefpapier Forst III (angelehnt an die Einladung zum Jagdgenossenessen) */
function rechnungHTML(d){
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const eur=v=>new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(v||0);
  const n2=v=>new Intl.NumberFormat("de-DE",{minimumFractionDigits:1,maximumFractionDigits:2}).format(v||0);
  const dt=s=>{if(!s)return"";const [y,m,t]=String(s).slice(0,10).split("-");return t+"."+m+"."+y;};
  const sum=d.pos.reduce((a,p)=>a+(Number(p.betrag)||0),0),kg=d.pos.reduce((a,p)=>a+(Number(p.kg)||0),0);
  const a=d.absender,name=a.vorname+" "+a.nachname;
  const konto=[a.kontoinhaber?"Kontoinhaber "+a.kontoinhaber:"",a.bank,a.iban?"IBAN "+a.iban:"",a.bic?"BIC "+a.bic:""].filter(Boolean).join("  ·  ");
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Rechnung ${esc(d.nr)}</title><style>
${d.fontCss||""}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:"Cormorant Garamond","Cormorant",Garamond,Georgia,serif;color:#2a2a26;font-size:11.5pt;line-height:1.45;font-variant-numeric:lining-nums tabular-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.blatt{width:210mm;height:297mm;padding:0 22mm;position:relative;margin:0 auto;background:#fff;overflow:hidden}
.kopf{text-align:center;padding-top:10mm}
.kopf img{width:32mm;height:32mm;display:block;margin:0 auto}
.kopf .lin{width:100%;height:0;border-top:.6pt solid #1F3B2D;margin-top:5mm}
.absz{font-size:8.5pt;color:#6B4A32;letter-spacing:.04em;margin-top:7mm}
.empf{margin-top:2.5mm;min-height:25mm;font-size:12pt;line-height:1.4}
.datum{text-align:right;color:#1F3B2D}
h1{font-weight:600;font-size:22pt;color:#1F3B2D;text-align:center;margin:3mm 0 0 0;letter-spacing:.02em}
.unter{text-align:center;color:#6B4A32;font-style:italic;font-size:12pt;margin-top:.5mm}
.einl{margin-top:7mm}
table{width:100%;border-collapse:collapse;margin-top:3mm;font-size:11.5pt}
th{text-align:left;font-weight:600;color:#1F3B2D;border-top:.6pt solid #1F3B2D;border-bottom:.6pt solid #1F3B2D;padding:1.8mm 1.5mm;font-size:10.5pt;letter-spacing:.03em}
td{padding:1.6mm 1.5mm;border-bottom:.3pt solid #d8d2c8}
.r{text-align:right;white-space:nowrap}
tfoot td{border-bottom:.6pt solid #1F3B2D;border-top:.6pt solid #1F3B2D;font-weight:600;color:#1F3B2D;font-size:12.5pt;padding:2.2mm 1.5mm}
.hinw{margin-top:7mm}
.hinw p{margin:0 0 1.6mm 0}
.gruss{margin-top:6mm}
.unt{margin-top:9mm;color:#1F3B2D;font-weight:600}
.fuss{position:absolute;left:22mm;right:22mm;bottom:10mm;text-align:center;color:#6B4A32;font-size:9.5pt;line-height:1.5}
.fuss .lin{border-top:.6pt solid #1F3B2D;margin-bottom:2.2mm}
.fuss b{color:#1F3B2D;font-weight:600}
</style></head><body><div class="blatt">
<div class="kopf"><img src="${esc(d.logo)}" alt="Forst III"><div class="lin"></div></div>
<div class="absz">${esc(name)} · ${esc(a.adresse)}</div>
<div class="empf">${esc(d.empfaenger).replace(/\n/g,"<br>")}</div>
<div class="datum">${esc(a.ort)}, ${dt(d.datum)}</div>
<h1>Rechnung ${esc(d.nr)}</h1>
<div class="unter">Wildbret aus dem Revier Forst III</div>
<p class="einl">${esc(d.einleitung||"für die Lieferung von Wildbret berechne ich Ihnen:")}</p>
<table><thead><tr><th>Pos.</th><th>Lieferung</th><th>Bezeichnung</th><th class="r">Menge</th><th class="r">Preis/kg</th><th class="r">Betrag</th></tr></thead><tbody>
${d.pos.map((p,i)=>`<tr><td>${i+1}</td><td>${dt(p.datum)}</td><td>${esc(p.text)}</td><td class="r">${n2(p.kg)} kg</td><td class="r">${p.preisKg!=null&&p.preisKg!==""?eur(p.preisKg):""}</td><td class="r">${eur(p.betrag)}</td></tr>`).join("")}
</tbody><tfoot><tr><td colspan="3">Rechnungsbetrag</td><td class="r">${n2(kg)} kg</td><td></td><td class="r">${eur(sum)}</td></tr></tfoot></table>
<div class="hinw">
${a.steuerhinweis?`<p>${esc(a.steuerhinweis)}</p>`:""}
<p>Das Lieferdatum entspricht dem Leistungsdatum der jeweiligen Position.</p>
<p>${d.bezahlt?esc(d.bezahltText||"Der Betrag wurde bereits beglichen. Vielen Dank."):`Bitte überweisen Sie den Betrag${d.faellig?" bis zum "+dt(d.faellig):""} unter Angabe der Rechnungsnummer auf das unten genannte Konto.`}</p>
</div>
<div class="gruss">Vielen Dank und mit freundlichen Grüßen</div>
<div class="unt">${esc(name)}</div>
<div class="fuss"><div class="lin"></div>
<div><b>${esc(a.titel||"Jagdpächter")} ${esc(name)}</b>  ·  ${esc(a.adresse)}  ·  ${esc([a.email,a.telefon].filter(Boolean).join("  ·  "))}</div>
${konto?`<div>${esc(konto)}</div>`:""}
${a.steuernr?`<div>Steuernummer ${esc(a.steuernr)}</div>`:""}</div>
</div></body></html>`;
}

const RN_FONT_CSS=[["400-normal",400,"normal"],["600-normal",600,"normal"],["400-italic",400,"italic"]].map(([f,w,st])=>`@font-face{font-family:"Cormorant Garamond";font-weight:${w};font-style:${st};src:url(https://cdn.jsdelivr.net/npm/@fontsource/cormorant-garamond@5/files/cormorant-garamond-latin-${f}.woff2) format("woff2");}`).join("\n");
function rnText(r){return (r.wildart||"Wildbret")+(r.ware&&/\d/.test(r.ware)?", "+r.ware:"");}
function rnNaechste(datum){
  const y=String(datum||todayStr()).slice(0,4);let max=0;
  S.verkauf.forEach(r=>{const m=String(r.rechnungNr||"").match(/^W-(\d{4})-(\d+)$/);if(m&&m[1]===y)max=Math.max(max,Number(m[2]));});
  return "W-"+y+"-"+String(max+1).padStart(3,"0");
}
function plusTage(d,n){const t=new Date(d+"T12:00:00");t.setDate(t.getDate()+(Number(n)||0));return t.toISOString().slice(0,10);}
function rnDaten(){const d=S.rdaten||{};return {vorname:d.vorname||"",nachname:d.nachname||"",titel:d.titel||"",adresse:d.adresse||"",ort:d.ort||"",email:d.email||"",telefon:d.telefon||"",kontoinhaber:d.kontoinhaber||"",bank:d.bank||"",iban:d.iban||"",bic:d.bic||"",steuernr:d.steuernr||"",steuerhinweis:d.steuerhinweis||""};}
function openRechnungNeu(id){
  const r0=findRow("verkauf",id);if(!r0)return;
  if(!S.rdaten||!S.rdaten.iban){toast("Bitte zuerst unter „Rechnungsdaten“ deine IBAN eintragen.");openForm("rechnung_daten",S.rdaten||{id:"stammdaten"});return;}
  const kn=norm(r0.kaeufer);
  const offen=S.verkauf.filter(r=>!r.rechnungNr&&norm(r.kaeufer)===kn).sort((a,b)=>(a.datum||"").localeCompare(b.datum||""));
  const alt=S.verkauf.filter(r=>r.rechnungAn&&norm(r.kaeufer)===kn).sort((a,b)=>String(b.rechnungDatum||"").localeCompare(String(a.rechnungDatum||"")))[0];
  const heute=todayStr();
  const body=`<div class="field full"><label for="rn-an">Rechnungsanschrift</label><textarea id="rn-an" rows="4">${esc(alt?alt.rechnungAn:r0.kaeufer)}</textarea></div>
    <div class="field"><label for="rn-datum">Rechnungsdatum</label><input id="rn-datum" type="date" value="${heute}"></div>
    <div class="field"><label for="rn-nr">Rechnungsnummer</label><input id="rn-nr" type="text" value="${esc(rnNaechste(heute))}"></div>
    <div class="field full"><span class="lab">Positionen (noch nicht abgerechnete Verkäufe an ${esc(r0.kaeufer)})</span><div class="rn-list">
    ${offen.map(r=>`<label><input type="checkbox" class="rn-pos" value="${esc(r.id)}" checked>${fmtDate(r.datum)} · ${esc(rnText(r))} · ${r.gewicht!=null?nf2.format(r.gewicht)+" kg":""} · ${r.betrag!=null?eur.format(r.betrag):""}${r.bezahlt?" · bezahlt":""}</label>`).join("")}</div></div>
    <p class="hint">Auf der Rechnung steht je Position nur die Wildart, bei Stückzahlen in „Ware“ (z. B. „5 Stück“) auch diese. Die Nummer wird gespeichert, die Verkäufe gelten dann als abgerechnet.</p>`;
  openModal("Rechnung erstellen",body,{onSave:async()=>{
    const ids=Array.from(document.querySelectorAll(".rn-pos:checked")).map(x=>x.value);
    const nr=$("rn-nr").value.trim(),dat=$("rn-datum").value,an=$("rn-an").value.trim();
    if(!ids.length){toast("Bitte mindestens eine Position wählen.");return false;}
    if(!/^W-\d{4}-\d+$/.test(nr)){toast("Rechnungsnummer im Format W-2027-001 eingeben.");return false;}
    if(S.verkauf.some(r=>r.rechnungNr===nr)){toast("Die Nummer "+nr+" ist schon vergeben.");return false;}
    if(!dat||!an){toast("Bitte Datum und Anschrift ausfüllen.");return false;}
    const now=new Date().toISOString();
    for(const i of ids){const r=findRow("verkauf",i);await saveRow("verkauf",i,Object.assign(strip(r),{rechnungNr:nr,rechnungDatum:dat,rechnungAn:an,geaendert:now}));}
    setTimeout(()=>zeigeRechnung(nr),300);
    return true;
  }});
  $("m-save").textContent="Rechnung erstellen";
  $("rn-datum").addEventListener("change",()=>{const v=$("rn-datum").value;if(v)$("rn-nr").value=rnNaechste(v);});
}
let rnAktuell=null;
function zeigeRechnung(nr){
  const rows=S.verkauf.filter(r=>r.rechnungNr===nr).sort((a,b)=>(a.datum||"").localeCompare(b.datum||""));if(!rows.length)return;
  const d0=rows[0],rd=S.rdaten||{};
  const html=rechnungHTML({nr,datum:d0.rechnungDatum||todayStr(),faellig:plusTage(d0.rechnungDatum||todayStr(),rd.zahlungsziel!=null?rd.zahlungsziel:14),
    bezahlt:rows.every(r=>r.bezahlt),logo:new URL("logo-forst3.svg",location.href).href,fontCss:RN_FONT_CSS,
    empfaenger:d0.rechnungAn||d0.kaeufer,absender:rnDaten(),
    pos:rows.map(r=>({datum:r.datum,text:rnText(r),kg:r.gewicht,preisKg:r.preisKg,betrag:r.betrag}))});
  rnAktuell=nr;
  $("d-title").textContent="Rechnung "+nr+" · "+(d0.kaeufer||"");
  const fr=$("d-frame");fr.srcdoc=html;
  const fb=$("d-free");fb.textContent="Nummer freigeben";fb.dataset.armed="";
  $("druck").hidden=false;
}
$("d-close").addEventListener("click",()=>{$("druck").hidden=true;$("d-frame").srcdoc="";rnAktuell=null;});
$("d-print").addEventListener("click",()=>{const w=$("d-frame").contentWindow;if(w){w.focus();w.print();}});
$("d-free").addEventListener("click",async()=>{
  const b=$("d-free");if(!rnAktuell)return;
  if(!b.dataset.armed){b.dataset.armed="1";b.textContent="Wirklich freigeben? Nochmal tippen";return;}
  const nr=rnAktuell,now=new Date().toISOString();
  try{for(const r of S.verkauf.filter(x=>x.rechnungNr===nr))await saveRow("verkauf",r.id,Object.assign(strip(r),{rechnungNr:null,rechnungDatum:null,geaendert:now}));
    toast("Nummer "+nr+" freigegeben, die Verkäufe sind wieder offen.");$("druck").hidden=true;rnAktuell=null;}
  catch(err){toast(errText(err));}
});
/* ---------- Wetter ---------- */
function mondphase(datum,zeit){
  const t=Date.parse(datum+"T"+(zeit||"12:00")+":00");if(isNaN(t))return "";
  const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14);
  let age=((t-ref)/864e5)%syn;if(age<0)age+=syn;
  const i=Math.floor((age/syn)*8+0.5)%8;
  return MONDPHASEN[i+1];
}
function himmel(g){return WINDRICHTUNG[1+Math.round(((g%360)+360)%360/45)%8];}
function koordVon(...txt){for(const t of txt){const m=String(t||"").match(/(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)/);if(m){const a=Number(m[1].replace(",",".")),b=Number(m[2].replace(",","."));if(Math.abs(a)<=90&&Math.abs(b)<=180)return [a,b];}}return [47.87,11.02];}
async function holeWetter(datum,zeit,lat,lon){
  try{return await holeDWD(datum,zeit,lat,lon);}catch(e){}
  return await holeOpenMeteo(datum,zeit,lat,lon);
}
/* DWD-Daten (Messstationen, für die Zukunft DWD-Vorhersage MOSMIX) über den freien Dienst Bright Sky */
async function holeDWD(datum,zeit,lat,lon){
  const heute=todayStr();
  let std=zeit?Number(zeit.slice(0,2))+(Number(zeit.slice(3,5))>=30?1:0):(datum===heute?new Date().getHours():12);
  std=Math.min(23,std);const hh=String(std).padStart(2,"0");
  const u="https://api.brightsky.dev/weather?lat="+lat.toFixed(4)+"&lon="+lon.toFixed(4)+"&date="+datum+"T"+hh+":00&last_date="+datum+"T"+hh+":30&tz=Europe%2FBerlin&units=dwd";
  const r=await fetch(u);if(!r.ok)throw new Error("http "+r.status);
  const j=await r.json(),w=(j.weather||[])[0];
  if(!w||w.temperature==null)throw new Error("keine daten");
  const src=(j.sources||[]).find(x=>x.id===w.source_id)||{};
  const art=src.observation_type==="forecast"?"Vorhersage":src.observation_type==="synop"||src.observation_type==="current"?"aktuelle Messung":"Messung";
  const name=src.station_name?String(src.station_name).replace(/\b([A-ZÄÖÜ])([A-ZÄÖÜ.]+)/g,(m,a,b)=>a+b.toLowerCase()):"";
  return {wTemp:Math.round(w.temperature*10)/10,wWind:w.wind_speed!=null?Math.round(w.wind_speed):"",wWindrichtung:w.wind_direction!=null?himmel(w.wind_direction):"",
    wWolken:w.cloud_cover!=null?Math.round(w.cloud_cover):"",wNiederschlag:w.precipitation!=null?Math.round(w.precipitation*10)/10:"",
    wQuelle:"DWD "+art+(name?", Station "+name:"")+(src.distance!=null?" ("+Math.round(src.distance/1000)+" km)":"")};
}
/* Ersatz, falls Bright Sky nicht erreichbar ist: DWD-Wettermodell ICON über Open-Meteo */
async function holeOpenMeteo(datum,zeit,lat,lon){
  const heute=todayStr(),alt=days(datum,heute);
  if(alt<-14)throw new Error("zukunft");
  const base=alt>80?"https://archive-api.open-meteo.com/v1/archive":"https://api.open-meteo.com/v1/dwd-icon";
  const u=base+"?latitude="+lat.toFixed(4)+"&longitude="+lon.toFixed(4)+"&hourly=temperature_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=Europe%2FBerlin&start_date="+datum+"&end_date="+datum;
  const r=await fetch(u);if(!r.ok)throw new Error("http "+r.status);
  const j=await r.json(),h=j.hourly||{};
  const std=zeit?Number(zeit.slice(0,2))+(Number(zeit.slice(3,5))>=30?1:0):(datum===heute?new Date().getHours():12);
  const i=(h.time||[]).findIndex(x=>Number(x.slice(11,13))===Math.min(23,std));
  if(i<0||h.temperature_2m[i]==null)throw new Error("keine daten");
  return {wTemp:Math.round(h.temperature_2m[i]*10)/10,wWind:Math.round(h.wind_speed_10m[i]),wWindrichtung:himmel(h.wind_direction_10m[i]),wWolken:Math.round(h.cloud_cover[i]),wNiederschlag:Math.round((h.precipitation[i]||0)*10)/10,wQuelle:alt>80?"Open-Meteo Archiv":"DWD-Modell ICON (Open-Meteo)"};
}
function wetterKurz(r){
  const t=[];
  if(r.wTemp!=null&&r.wTemp!=="")t.push(nf1.format(r.wTemp)+" °C");
  if(r.wWind!=null&&r.wWind!=="")t.push((r.wWindrichtung?r.wWindrichtung+" ":"")+r.wWind+" km/h");
  if(r.wWolken!=null&&r.wWolken!=="")t.push(r.wWolken+" % Wolken");
  if(r.wNiederschlag)t.push(nf1.format(r.wNiederschlag)+" mm");
  if(r.wMond)t.push(r.wMond);
  return t.join(" · ");
}
/* Wetterfelder im Formular: automatisch holen, solange nicht von Hand geändert; Knopf holt neu */
function wetterVerdrahten(neu,kDatum,kZeit,kOrt,kStandort){
  const felder=WETTER_SPEC.map(f=>$("f-"+f.k)).filter(Boolean);if(!felder.length)return;
  const leer=felder.every(el=>el.value==="");
  let vonHand=!neu&&!leer;
  const box=document.createElement("div");box.className="field full";
  box.innerHTML='<span class="lab">Wetter</span><div class="wetter-bar"><button type="button" class="btn btn-small" id="w-hol">Wetter vom DWD holen</button><span class="small" id="w-info">Werte werden für Datum, Uhrzeit und Stand geholt und lassen sich von Hand korrigieren.</span></div>';
  felder[0].closest(".field").before(box);
  const qEl=$("f-wQuelle");if(qEl)qEl.readOnly=true;
  const markiere=()=>{vonHand=true;if(qEl&&qEl.value&&!/von Hand korrigiert/.test(qEl.value))qEl.value+=", von Hand korrigiert";else if(qEl&&!qEl.value)qEl.value="von Hand eingetragen";};
  felder.filter(el=>el!==qEl).forEach(el=>{el.addEventListener("input",markiere);el.addEventListener("change",markiere);});
  const info=t=>{const i=$("w-info");if(i)i.textContent=t;};
  const holen=async(force)=>{
    if(vonHand&&!force)return;
    const d=$("f-"+kDatum).value;if(!d){info("Erst ein Datum eintragen.");return;}
    const z=$("f-"+kZeit).value,ortTxt=$("f-"+kOrt)?$("f-"+kOrt).value:"";
    const e=S.einrichtungen.find(x=>norm(x.name)===norm(ortTxt));
    const [la,lo]=koordVon(kStandort?$("f-"+kStandort).value:"",e&&e.koordinaten);
    $("f-wMond").value=mondphase(d,z);
    info("Wetter wird geholt …");
    try{const w=await holeWetter(d,z,la,lo);if(!$("f-wTemp"))return;Object.keys(w).forEach(k=>{const el=$("f-"+k);if(el)el.value=w[k];});vonHand=false;info("Wetter für "+fmtDate(d)+(z?" "+z:"")+" übernommen ("+(w.wQuelle||"")+"). Werte lassen sich von Hand korrigieren.");}
    catch(err){info("Wetter nicht abrufbar. Bitte von Hand eintragen.");}
  };
  $("w-hol").addEventListener("click",()=>holen(true));
  [kDatum,kZeit,kOrt,kStandort].filter(Boolean).forEach(k=>{const el=$("f-"+k);if(el)el.addEventListener("change",()=>holen(false));});
  if(neu)holen(false);
}
/* ---------- Anblick ---------- */
function anblickZeile(a){
  const d=document.createElement("div");d.className="anb-row";
  const wa=WILDARTEN.concat(["Rotwild","Damwild","Hase","Federwild","Sonstiges"]);
  d.innerHTML=`<select aria-label="Wildart">${wa.map(w=>`<option${w===(a.wildart||"Rehwild")?" selected":""}>${esc(w)}</option>`).join("")}</select>
    <input type="text" aria-label="Klasse" placeholder="Klasse, z. B. Geiß" value="${esc(a.klasse||"")}">
    <input type="number" aria-label="Anzahl" min="1" step="1" inputmode="numeric" value="${esc(a.anzahl||1)}">
    <input type="time" aria-label="Uhrzeit" value="${esc(a.uhrzeit||"")}">
    <button type="button" class="btn btn-small anb-x" aria-label="Zeile entfernen">Entfernen</button>`;
  d.querySelector(".anb-x").addEventListener("click",()=>d.remove());
  return d;
}
function anblickAufbauen(list){
  const box=$("f-anblick");if(!box)return;
  (Array.isArray(list)?list:[]).forEach(a=>box.appendChild(anblickZeile(a)));
  $("anb-add").addEventListener("click",()=>{box.appendChild(anblickZeile({uhrzeit:nowHM()}));});
}
function leseAnblick(){
  const box=$("f-anblick");if(!box)return [];
  return Array.from(box.querySelectorAll(".anb-row")).map(r=>{const [w,k,n,u]=r.querySelectorAll("select,input");return {wildart:w.value,klasse:k.value.trim(),anzahl:Math.max(1,Number(n.value)||1),uhrzeit:u.value};});
}
function anblickKurz(list){
  const by={};(list||[]).forEach(a=>{const k=a.wildart+(a.klasse?" ("+a.klasse+")":"");by[k]=(by[k]||0)+(Number(a.anzahl)||1);});
  return Object.keys(by).map(k=>by[k]+" "+k).join(", ");
}
function vAnsitz(){
  let rows=S.ansitze.filter(inJJ).sort((a,b)=>((b.datum||"")+(b.beginn||"")).localeCompare((a.datum||"")+(a.beginn||""))||String(b.erstellt||"").localeCompare(String(a.erstellt||"")));
  const bar=`<div class="bar"><h2>Ansitz ${S.jj==="alle"?"(alle Jagdjahre)":jjLabel(S.jj)}</h2><span class="grow"></span>
    <button class="btn btn-primary" data-act="new" data-col="ansitze">Ansitz erfassen</button></div>`;
  if(!S.ansitze.length)return bar+empty("Noch kein Ansitz dokumentiert.","Ersten Ansitz erfassen","ansitze");
  if(!rows.length)return bar+`<div class="empty"><p>Kein Ansitz in diesem Jagdjahr.</p></div>`;
  const ges={};rows.forEach(r=>(r.anblick||[]).forEach(a=>{ges[a.wildart]=(ges[a.wildart]||0)+(Number(a.anzahl)||1);}));
  const gesTxt=Object.keys(ges).sort((a,b)=>ges[b]-ges[a]).map(k=>ges[k]+" "+k).join(", ");
  return bar+`<p class="small">${rows.length} Ansitze${gesTxt?", Anblick gesamt: "+esc(gesTxt):""}.</p><div class="tw"><table>
    <thead><tr><th>Datum</th><th>Zeit</th><th>Jäger</th><th>Stand</th><th>Anblick</th><th class="opt">Wetter</th></tr></thead>
    <tbody>${rows.map(r=>`<tr class="click" tabindex="0" data-act="edit" data-col="ansitze" data-id="${esc(r.id)}">
      <td class="num">${fmtDate(r.datum)}</td>
      <td class="num">${esc(r.beginn||"")}${r.ende?"–"+esc(r.ende):""}</td>
      <td>${r.jaeger?esc(r.jaeger):'<span class="small">offen</span>'}</td>
      <td>${esc(r.stand||"")}${r.standort?`<div class="small">${esc(r.standort)}</div>`:""}</td>
      <td>${(r.anblick||[]).length?esc(anblickKurz(r.anblick)):'<span class="small">kein Anblick</span>'}${r.notiz?`<div class="small">${esc(r.notiz)}</div>`:""}</td>
      <td class="opt small">${esc(wetterKurz(r))}</td></tr>`).join("")}</tbody>
  </table></div>`;
}
function openForm(col,row,preset){
  const spec=SPEC[col],v=row?strip(row):Object.assign(defaults(col),preset||{});
  let body=spec.map(f=>fieldHTML(f,v[f.k])).join("");
  if(row&&row.erfasstVon&&nameOf(row.erfasstVon))body+=`<p class="hint">Erfasst von ${esc(nameOf(row.erfasstVon))}${row.erstellt?" am "+fmtDate(String(row.erstellt).slice(0,10)):""}</p>`;
  if(col==="einrichtungen"&&row&&row.qfFehlt)body+=`<p class="hint">Dieser Punkt wurde in QField gelöscht oder umbenannt. Lage und Zuordnung werden nicht mehr abgeglichen.</p>`;
  if(col==="einrichtungen"&&row){const st=eStats(row.name);body+=`<p class="hint">Strecke an dieser Einrichtung: ${st.ges} Stück insgesamt${st.last?", zuletzt am "+fmtDate(st.last):""}.</p>`;}
  if(col==="verkauf")body+=`<p class="hint">Der Betrag wird aus Gewicht und Preis je kg berechnet, du kannst ihn überschreiben.</p>`;
  openModal(TITLES[col][row?1:0],body,{
    onSave:async()=>{
      let ok=true;
      spec.forEach(f=>{if(f.t==="multi"||f.t==="anblick")return;const el=$("f-"+f.k);const bad=(f.req&&!String(el.value).trim())||(el.validity&&!el.validity.valid);el.closest(".field").classList.toggle("bad",!!bad);if(bad)ok=false;});
      if(ok&&col==="strecke"&&(($("f-wildart").value==="Rehwild")||($("f-wildart").value==="Schwarzwild"))&&Number($("f-anzahl").value)>1){$("f-anzahl").closest(".field").classList.add("bad");toast("Schalenwild: jedes Stück in eine eigene Zeile.");return false;}
      if(!ok){toast("Bitte die markierten Felder prüfen.");return false;}
      const o={};
      spec.forEach(f=>{const el=$("f-"+f.k);if(f.t==="checkbox")o[f.k]=el.checked;else if(f.t==="multi")o[f.k]=Array.from(el.querySelectorAll("input:checked")).map(x=>x.value);else if(f.t==="anblick")o[f.k]=leseAnblick();else if(f.t==="number")o[f.k]=el.value===""?null:Number(el.value);else o[f.k]=el.value.trim();});
      if(col==="strecke"){if(o.jagdart==="Pirsch")o.ort="";else o.pirsch="";}
      const now=new Date().toISOString();
      if(col!=="revier"&&col!=="behoerde"&&col!=="rechnung_daten")o.erstellt=(row&&row.erstellt)||now;
      o.geaendert=now;
      if(col==="strecke"||col==="ansitze")o.erfasstVon=(row&&row.erfasstVon)||S.uid||null;
      if(col==="strecke"&&!o.anzahl)o.anzahl=1;
      if(col==="todos")o.erledigtAm=o.erledigt?((row&&row.erledigtAm)||todayStr()):null;
      await saveRow(col,row?row.id:null,o);
      const ne=$("f-neue-e"),nw=$("f-neue-e-wrap");
      if(ne&&nw&&!nw.hidden&&ne.checked&&o.ort){
        try{await saveRow("einrichtungen",null,{name:o.ort,typ:"",lage:"",koordinaten:"",zustand:"gut",kontrolle:"",bemerkung:"",erstellt:now,geaendert:now});toast("Einrichtung „"+o.ort+"“ angelegt.");}
        catch(err){toast(errText(err));}
      }
      return true;
    },
    onDelete:row&&col!=="revier"&&col!=="behoerde"&&col!=="rechnung_daten"?async()=>{await deleteRow(col,row.id);}:null
  });
  if((col==="strecke"||col==="todos")&&$("f-ort"))comboize("ort",ortGruppen,"bitte wählen");
  if((col==="strecke"||col==="todos")&&$("f-ort")){
    const w=document.createElement("div");w.className="field full check";w.id="f-neue-e-wrap";w.hidden=true;
    w.innerHTML='<input type="checkbox" id="f-neue-e"><label for="f-neue-e" id="f-neue-e-l"></label>';
    $("f-ort").closest(".field").after(w);
    const updE=()=>{const val=$("f-ort").value.trim();w.hidden=!val||($("f-jagdart")&&$("f-jagdart").value==="Pirsch")||S.einrichtungen.some(e=>norm(e.name)===norm(val));$("f-neue-e-l").textContent="„"+val+"“ als neue Einrichtung speichern";};
    $("f-ort").addEventListener("input",updE);updE();
  }
  if(col==="einrichtungen"){
    if(GEO&&navigator.geolocation){
      const b=document.createElement("button");b.type="button";b.className="btn btn-small";b.textContent="Aktuellen Standort übernehmen";
      $("f-koordinaten").closest(".field").appendChild(b);
      b.addEventListener("click",()=>{
        b.disabled=true;b.textContent="Standort wird ermittelt";
        const done=()=>{b.disabled=false;b.textContent="Aktuellen Standort übernehmen";};
        navigator.geolocation.getCurrentPosition(p=>{$("f-koordinaten").value=p.coords.latitude.toFixed(5)+", "+p.coords.longitude.toFixed(5);done();},
          ()=>{toast("Standort nicht verfügbar. Erlaube die Ortung für den Browser.");done();},{enableHighAccuracy:true,timeout:15000});
      });
    }
    if(row){
      const tb=document.createElement("div");tb.className="field full";
      tb.innerHTML='<button type="button" class="btn" id="e-todo">To-do für diese Einrichtung anlegen</button>';
      $("m-body").appendChild(tb);
      $("e-todo").addEventListener("click",()=>{const n=row.name;closeModal();openForm("todos",null,{ort:n,kategorie:"Reviereinrichtungen",titel:n+": "});});
    }
  }
  if(col==="strecke")wetterVerdrahten(!row,"datum","uhrzeit","ort");
  if(col==="ansitze"){
    comboize("jaeger",()=>[{label:"",opts:SCHUETZEN}],"bitte wählen");
    comboize("stand",()=>[{label:"Einrichtungen",opts:uniq(S.einrichtungen.map(e=>e.name))}],"bitte wählen");
    anblickAufbauen((row&&row.anblick)||[]);
    if(GEO&&navigator.geolocation){
      const b=document.createElement("button");b.type="button";b.className="btn btn-small";b.textContent="Aktuellen Standort übernehmen";
      $("f-standort").closest(".field").appendChild(b);
      b.addEventListener("click",()=>{b.disabled=true;b.textContent="Standort wird ermittelt";
        const done=()=>{b.disabled=false;b.textContent="Aktuellen Standort übernehmen";};
        navigator.geolocation.getCurrentPosition(p=>{$("f-standort").value=p.coords.latitude.toFixed(5)+", "+p.coords.longitude.toFixed(5);$("f-standort").dispatchEvent(new Event("change"));done();},
          ()=>{toast("Standort nicht verfügbar. Erlaube die Ortung für den Browser.");done();},{enableHighAccuracy:true,timeout:15000});});
    }
    $("f-stand").addEventListener("input",()=>{const e=S.einrichtungen.find(x=>norm(x.name)===norm($("f-stand").value));if(e&&e.koordinaten&&!$("f-standort").value)$("f-standort").value=e.koordinaten;});
    wetterVerdrahten(!row,"datum","beginn","stand","standort");
  }
  if(col==="strecke"){
    const jaUpd=()=>{const pi=$("f-jagdart").value==="Pirsch";$("f-ort").closest(".field").hidden=pi;$("f-pirsch").closest(".field").hidden=!pi;$("f-ort").dispatchEvent(new Event("input"));};
    $("f-jagdart").addEventListener("change",jaUpd);jaUpd();
    const kl=()=>KLASSEN[$("f-wildart").value]||KLASSEN_STD;
    const fillK=comboize("klasse",()=>[{label:"",opts:kl()}],"bitte wählen");
    comboize("erleger",()=>[{label:"",opts:SCHUETZEN}],"bitte wählen");
    $("f-wildart").addEventListener("change",()=>{const c=$("f-klasse").value.trim();if(c&&!kl().some(x=>norm(x)===norm(c)))$("f-klasse").value="";if(fillK)fillK();});
  }
  if(col==="verkauf"){
    const g=$("f-gewicht"),p=$("f-preisKg"),b=$("f-betrag");
    const calc=()=>(g.value!==""&&p.value!=="")?Math.round(Number(g.value)*Number(p.value)*100)/100:null;
    let manual=!!(row&&row.betrag!=null&&calc()!==null&&Math.abs(calc()-row.betrag)>0.004);
    const upd=()=>{if(manual)return;const c=calc();if(c!=null)b.value=c.toFixed(2);};
    g.addEventListener("input",upd);p.addEventListener("input",upd);
    b.addEventListener("input",()=>{manual=b.value!=="";});
    $("f-streckeId").addEventListener("change",e=>{
      const s=S.strecke.find(r=>r.id===e.target.value);if(!s)return;
      if(s.wildart&&WILDARTEN.indexOf(s.wildart)>=0)$("f-wildart").value=s.wildart;
      if(g.value===""&&s.gewicht!=null){g.value=s.gewicht;upd();}
    });
    $("f-zahlungsart").addEventListener("change",e=>{if(e.target.value==="Bar"&&!row)$("f-bezahlt").checked=true;});
  }
}

function openPlan(){
  const p=planFor(S.jj),start=p?p.start:periodStartOf(S.jj);
  const soll=(p&&p.soll)||{},verbiss=(p&&p.verbiss)||VERBISS[0];
  const starts=[start-3,start,start+3];
  const body=`<div class="field full"><label for="p-start">Abschussplanperiode</label><select id="p-start">${starts.map(s=>`<option value="${s}"${s===start?" selected":""}>${periodLabel(s)}</option>`).join("")}</select></div>`
    +REH.map((k,i)=>`<div class="field"><label for="p-${i}">${esc(k)} (Soll Periode)</label><input id="p-${i}" type="number" min="0" step="1" inputmode="numeric" value="${soll[k]!=null?soll[k]:""}"></div>`).join("")
    +`<div class="field"><label for="p-v">Verbiss laut forstlichem Gutachten</label><select id="p-v">${VERBISS.map(v=>`<option value="${esc(v)}"${v===verbiss?" selected":""}>${esc(v)}</option>`).join("")}</select></div>`
    +`<p class="hint">Soll-Zahlen für die gesamte Dreijahresperiode laut bestätigtem Abschussplan.</p>`;
  openModal("Abschussplan Rehwild",body,{onSave:async()=>{
    const st=Number($("p-start").value),o={};
    REH.forEach((k,i)=>{const v=$("p-"+i).value;if(v!=="")o[k]=Math.max(0,Math.round(Number(v)));});
    const old=S.plan["p"+st]?strip(S.plan["p"+st]):{};
    await savePlan(st,Object.assign(old,{start:st,periode:periodLabel(st),soll:o,verbiss:$("p-v").value,geaendert:new Date().toISOString()}));
    return true;
  },onDelete:null});
}

/* ---------- Export ---------- */
function csv(rows){return "﻿"+rows.map(r=>r.map(x=>{const s=x==null?"":String(x);return /[";\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(";")).join("\r\n");}
const dec=n=>n==null||n===""?"":String(n).replace(".",",");
function exportFile(name,data){
  try{
    const blob=new Blob([data],{type:/\.json$/.test(name)?"application/json":"text/csv;charset=utf-8"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;
    document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  }catch(e){toast("Export nicht möglich.");}
}
function exportBackup(){
  const d={exportiert:new Date().toISOString(),strecke:S.strecke,verkauf:S.verkauf,todos:S.todos,einrichtungen:S.einrichtungen,abschussplan:Object.keys(S.plan).map(k=>S.plan[k]),revier:S.revier,behoerde:S.behoerde,ansitze:S.ansitze,mitglieder:S.mitglieder};
  exportFile("Forst3_Sicherung_"+todayStr()+".json",JSON.stringify(d,null,2));
}
function exportStrecke(){
  const nr=lfdNr(),rows=streckeSel().sort(cmpStrecke);
  const data=csv([["Jagdjahr","Lfd. Nr.","Datum","Uhrzeit","Wildart","Klasse","Stück","Gewicht kg","Jagdart","Ort","Pirsch","Erleger","Art","Verwertung","Wildursprungsschein","Bemerkung","Temperatur °C","Wind km/h","Windrichtung","Bewölkung %","Niederschlag mm","Mond","Wetterquelle"]]
    .concat(rows.map(r=>[jjLabel(jjOf(r.datum)),nr[r.id],fmtDate(r.datum),r.uhrzeit,r.wildart,r.klasse,stk(r),dec(r.gewicht),r.jagdart||"Ansitz",r.ort,r.pirsch,r.erleger,r.art,r.verwertung,r.wus,r.bemerkung,dec(r.wTemp),r.wWind,r.wWindrichtung,r.wWolken,dec(r.wNiederschlag),r.wMond,r.wQuelle])));
  exportFile("Streckenliste_Forst3_"+(S.jj==="alle"?"alle":jjLabel(S.jj).replace("/","-"))+".csv",data);
}
function exportVerkauf(){
  const rows=verkaufSel().sort((a,b)=>(a.datum||"").localeCompare(b.datum||""));
  const data=csv([["Datum","Käufer","Wildart","Ware","Gewicht kg","Preis je kg","Betrag EUR","Zahlungsart","Bezahlt","Rechnung","Bemerkung"]]
    .concat(rows.map(r=>[fmtDate(r.datum),r.kaeufer,r.wildart,r.ware,dec(r.gewicht),dec(r.preisKg),dec(r.betrag),r.zahlungsart,r.bezahlt?"ja":"nein",r.rechnungNr||"",r.bemerkung])));
  exportFile("Wildbretverkauf_Forst3_"+(S.jj==="alle"?"alle":jjLabel(S.jj).replace("/","-"))+".csv",data);
}

/* ---------- Ereignisse ---------- */
const findRow=(col,id)=>S[col].find(r=>r.id===id);
$("view").addEventListener("click",async e=>{
  if(e.target.closest("a"))return;
  const el=e.target.closest("[data-act]");if(!el)return;
  const act=el.dataset.act;
  if(act==="toggle-todo")return;
  if(S.gast&&!/^k-/.test(act)&&act!=="notfall")return;
  if(!S.owner){const c=el.dataset.col;if(act==="plan"||act==="edit-revier"||act==="edit-behoerde"||act==="toggle-paid"||act==="rechnung-neu"||act==="rechnung-zeigen"||act==="rechnung-daten"||act==="edit-mitglied"||act==="backup"||((act==="new"||act==="edit")&&c==="verkauf"))return;}
  if(act==="new")openForm(el.dataset.col,null);
  else if(act==="edit"){const r=findRow(el.dataset.col,el.dataset.id);if(r)openForm(el.dataset.col,r);}
  else if(act==="plan")openPlan();
  else if(act==="notfall")openNotfall();
  else if(act==="rechnung-neu"){e.stopPropagation();openRechnungNeu(el.dataset.id);}
  else if(act==="rechnung-zeigen"){e.stopPropagation();zeigeRechnung(el.dataset.nr);}
  else if(act==="rechnung-daten")openForm("rechnung_daten",S.rdaten||{id:"stammdaten"});
  else if(act==="s-reset"){S.sWild=S.sErl=S.sOrt=S.sJagd="";render();}
  else if(act==="edit-revier")openForm("revier",S.revier||{id:"stammdaten"});
  else if(act==="edit-behoerde")openForm("behoerde",S.behoerde||{id:"stammdaten"});
  else if(act==="tfilter"){S.tFilter=el.dataset.v;render();}
  else if(act==="export-strecke")exportStrecke();
  else if(act==="export-verkauf")exportVerkauf();
  else if(act==="backup")exportBackup();
  else if(act==="edit-mitglied")openMitglied(el.dataset.id);
  else if(act==="toggle-paid"){
    e.stopPropagation();
    const r=findRow("verkauf",el.dataset.id);if(!r)return;
    el.disabled=true;
    try{await saveRow("verkauf",r.id,Object.assign(strip(r),{bezahlt:!r.bezahlt,geaendert:new Date().toISOString()}));}
    catch(err){toast(errText(err));el.disabled=false;}
  }
});
$("view").addEventListener("keydown",e=>{
  if(e.key!=="Enter")return;
  const el=e.target.closest('[data-act="edit"],[data-act="edit-mitglied"]');
  if(el&&e.target===el){if(el.dataset.act==="edit-mitglied"){if(S.owner)openMitglied(el.dataset.id);return;}const r=findRow(el.dataset.col,el.dataset.id);if(r)openForm(el.dataset.col,r);}
});
$("view").addEventListener("change",async e=>{
  const el=e.target;
  if(el.dataset.act==="toggle-todo"){
    const r=findRow("todos",el.dataset.id);if(!r)return;
    const on=el.checked;el.disabled=true;
    try{await saveRow("todos",r.id,Object.assign(strip(r),{erledigt:on,erledigtAm:on?todayStr():null,geaendert:new Date().toISOString()}));if(on)toast("Erledigt: "+r.titel);}
    catch(err){toast(errText(err));el.checked=!on;el.disabled=false;}
  }
  else if(el.id==="s-w"){S.sWild=el.value;render();}
  else if(el.id==="s-e"){S.sErl=el.value;render();}
  else if(el.id==="s-o"){S.sOrt=el.value;render();}
  else if(el.id==="s-j"){S.sJagd=el.value;render();}
  else if(el.id==="e-n"){S.eNutz=el.value;render();}
  else if(el.id==="v-f"){S.vFilter=el.value;render();}
  else if(el.id==="t-k"){S.tKat=el.value;render();}
  else if(el.id==="e-t"){S.eTyp=el.value;render();}
  else if(el.dataset.act==="k-toggle"){const k=el.dataset.ebene;MAPHIDDEN[k]=!el.checked;try{localStorage.setItem("f3-khidden",JSON.stringify(MAPHIDDEN));}catch(e){}if(MAP&&MAPLAYERS[k]){if(el.checked)MAPLAYERS[k].addTo(MAP);else MAP.removeLayer(MAPLAYERS[k]);}}
  else if(el.dataset.act==="k-base"){if(!MAP)return;const b=MAP._base;Object.values(b).forEach(l=>MAP.removeLayer(l));(b[el.value]||b.dop).addTo(MAP);try{localStorage.setItem("f3-kbase",el.value);}catch(e){}}
});
$("view").addEventListener("input",e=>{if(e.target.id==="e-q"){S.eQuery=e.target.value;render();}});

$("jj").addEventListener("change",e=>{S.jj=e.target.value==="alle"?"alle":Number(e.target.value);render();});
$("tabs").addEventListener("click",e=>{const b=e.target.closest("button[data-tab]");if(b)location.hash="#"+b.dataset.tab;});

$("m-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!modal)return;
  const btn=$("m-save");btn.disabled=true;
  try{const ok=await modal.onSave();if(ok!==false){closeModal();}else btn.disabled=false;}
  catch(err){toast(errText(err));btn.disabled=false;}
});
$("m-del").addEventListener("click",async()=>{
  const b=$("m-del");if(!modal||!modal.onDelete)return;
  if(!b.classList.contains("armed")){b.classList.add("armed");b.textContent="Endgültig löschen";clearTimeout(delTimer);delTimer=setTimeout(()=>{b.classList.remove("armed");b.textContent="Löschen";},4000);return;}
  b.disabled=true;
  try{await modal.onDelete();closeModal();toast("Gelöscht.");}
  catch(err){toast(errText(err));}
  b.disabled=false;
});
$("m-x").addEventListener("click",closeModal);
$("m-cancel").addEventListener("click",closeModal);
$("overlay").addEventListener("click",e=>{if(e.target.id==="overlay")closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal)closeModal();});

function route(){const h=location.hash.replace("#","");S.tab=VIEWS[h]?h:"uebersicht";if((S.tab==="verkauf"||S.tab==="verwaltung")&&!S.owner)S.tab="uebersicht";if(S.gast)S.tab="karte";}
window.addEventListener("hashchange",()=>{if(!S.session||!S.me||!S.me.aktiv)return;route();render();try{window.scrollTo(0,0);}catch(e){}});
$("konto-btn").addEventListener("click",()=>openKonto());

/* ---------- Anmeldung und Start ---------- */
function showLogin(msg){
  document.body.classList.add("logged-out");
  $("login").hidden=false;
  $("l-msg").textContent=msg||"";
}
function clearData(){
  document.body.classList.remove("k-full");
  Object.assign(S,{owner:false,gast:false,me:null,mitglieder:[],einrichtungen:[],karte:[],strecke:[],verkauf:[],todos:[],plan:{},revier:null,behoerde:null,ansitze:[],rdaten:null});
  $("view").innerHTML="";
}
function showGesperrt(){
  document.querySelectorAll("#tabs button").forEach(b=>{b.hidden=true;});
  $("view").innerHTML=`<div class="empty"><p>Dein Zugang (${esc(S.email)}) ist noch nicht freigeschaltet. Bitte den Jagdpächter, dich in der App freizuschalten. Danach diese Seite neu laden.</p><button class="btn" id="g-out" type="button">Abmelden</button></div>`;
  $("g-out").addEventListener("click",()=>sb.auth.signOut());
  setStatus("warn","Nicht freigeschaltet");
}
let loading=false;
async function refresh(quiet){
  if(!S.session||loading)return;
  loading=true;
  try{
    await loadAll();
    if(!S.me||!S.me.aktiv){showGesperrt();return;}
    route();render();
    setStatus("ok","Stand "+new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
  }catch(e){
    setStatus("err",errText(e));
    if(!quiet)toast(errText(e));
  }finally{loading=false;}
}
let lastUid=null;
function handleSession(session){
  S.session=session||null;
  if(!session){lastUid=null;S.uid=null;S.email="";clearData();showLogin("");return;}
  if(session.user.id===lastUid)return;
  lastUid=session.user.id;S.uid=session.user.id;S.email=session.user.email||"";
  $("login").hidden=true;document.body.classList.remove("logged-out");
  setStatus("load","Lade Daten");
  setTimeout(()=>refresh(false),0);
}
/* ---------- Automatische Aktualisierung ----------
   Bei jeder Änderung an dieser Datei APP_BUILD erhöhen. Die App holt regelmäßig die aktuelle Datei vom Server
   (am Zwischenspeicher vorbei) und lädt sich neu, sobald dort ein anderer Stand liegt. Nie während ein Formular offen ist. */
let updLauft=false;
async function pruefeUpdate(){
  if(updLauft||modal||document.visibilityState!=="visible")return;
  updLauft=true;
  try{
    const r=await fetch("./index.html?u="+Date.now(),{cache:"no-store"});
    if(!r.ok)return;
    const m=(await r.text()).match(/const APP_BUILD="([^"]+)"/);
    if(!m||m[1]===APP_BUILD)return;
    const key="f3-upd-"+m[1];
    try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"1");}catch(e){}
    location.replace(location.pathname+"?v="+encodeURIComponent(m[1])+location.hash);
  }catch(e){}
  finally{updLauft=false;}
}
setTimeout(pruefeUpdate,2000);
setInterval(pruefeUpdate,5*60*1000);
document.addEventListener("visibilitychange",pruefeUpdate);
async function init(){
  if(!sb){showLogin("Die App ist noch nicht eingerichtet: In config.js fehlen die Supabase-Zugangsdaten.");$("l-btn").disabled=true;return;}
  sb.auth.onAuthStateChange((ev,session)=>{handleSession(session);});
  const r=await sb.auth.getSession();
  handleSession(r.data&&r.data.session);
  setInterval(()=>{if(document.visibilityState==="visible"&&!modal&&S.tab!=="karte")refresh(true);},60000);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!modal)refresh(true);});
}
init();

