
"use strict";
/* Revier-App Forst 3, Teil 1 von 2 (Teil 2: app2.js) */

/* ---------- Stammdaten ---------- */
const WILDARTEN=["Rehwild","Schwarzwild","Fuchs","Dachs"];
const KLASSEN={
  "Fuchs":["Rüde","Fähe","Jungfuchs"],
  "Dachs":["Rüde","Fähe","Jungdachs"],
  "Rehwild":["Bock","Jährlingsbock","Knopfbock","Spießer","Gabler","Sechserbock","Geiß","Schmalreh","Bockkitz","Geißkitz","Kitz"],
  "Schwarzwild":["Keiler","Bache","Überläufer männlich","Überläufer weiblich","Frischling","Frischling männlich","Frischling weiblich"]
};
const KLASSEN_STD=["männlich","weiblich","unbekannt"];
const REH=["Böcke","Weibliches Rehwild","Kitze"];
function rehGruppe(k){
  k=String(k||"").toLowerCase();
  if(k.indexOf("kitz")>=0)return "Kitze";
  if(/geiß|geiss|schmalreh|schmalgeiß|ricke/.test(k))return "Weibliches Rehwild";
  if(/bock|spießer|spiesser|gabler|sechser|jährling/.test(k))return "Böcke";
  return null;
}
const PERIOD_BASE=2025;
function periodStartOf(jj){return PERIOD_BASE+3*Math.floor((jj-PERIOD_BASE)/3);}
function periodLabel(st){return jjLabel(st)+" bis "+jjLabel(st+2);}
function planFor(jj){const l=Object.keys(S.plan).map(k=>S.plan[k]).filter(p=>typeof p.start==="number");return l.find(p=>jj>=p.start&&jj<=p.start+2)||null;}
const VERBISS=["nicht angegeben","günstig oder tragbar","zu hoch","deutlich zu hoch"];
function grenzen(s,v){
  if(!s)return {};
  const d=p=>Math.ceil(s*p/100);
  const g={max20:s+d(20),max30:s+d(30)};
  if(v===VERBISS[1]){g.max=s+d(20);g.min=s-d(20);}
  else if(v===VERBISS[2]){g.max=s+d(20);g.min=s;}
  else if(v===VERBISS[3]){g.max=s+d(30);g.min=s;}
  return g;
}
const GEO=true;
const ETYP=["","Kanzel","Offener Hochsitz","Ansitzleiter","Drückjagdbock","Kirrung","Salzlecke","Fütterung","Suhle","Wildacker","Sonstiges"];
const EZUST=["gut","prüfen","reparaturbedürftig","zu bauen","gesperrt","abgebaut"];
const NICHT_GEF="Nachsuche erfolglos";
const ARTEN=["Erlegt","Fallwild Verkehr","Fallwild sonstiges",NICHT_GEF];
const VERWERTUNG=["offen","Verkauf","Eigenverbrauch","Erleger übernimmt","Entsorgt"];
const WAREN=["ganz in der Decke","ganz in der Schwarte","im Balg","im Federkleid","zerwirkt","Keule","Rücken","Blatt","Hackfleisch","Wurst"];
const ZAHLUNG=["Bar","Überweisung","PayPal","Sonstige"];
const KATEGORIEN=["Reviereinrichtungen","Kirrung/Fütterung","Behörde/Abschussplan","Jagdgenossenschaft/Pacht","Wildschaden","Jagdbetrieb","Hund","Sonstiges"];
const PRIO=["normal","hoch","niedrig"];

const WINDRICHTUNG=["","N","NO","O","SO","S","SW","W","NW"];
const MONDPHASEN=["","Neumond","zunehmende Sichel","erstes Viertel","zunehmender Mond","Vollmond","abnehmender Mond","letztes Viertel","abnehmende Sichel"];
const NUTZUNG=["Ansitz","Drückjagd","Kirrjagd"];
/* Wetter: wird vom Wetterdienst geholt und lässt sich von Hand korrigieren */
const WETTER_SPEC=[
  {k:"wTemp",l:"Temperatur (°C)",t:"number",step:0.1,wetter:true},
  {k:"wWind",l:"Wind (km/h)",t:"number",min:0,step:1,wetter:true},
  {k:"wWindrichtung",l:"Windrichtung (aus)",t:"select",opts:WINDRICHTUNG,wetter:true},
  {k:"wWolken",l:"Bewölkung (%)",t:"number",min:0,step:1,wetter:true},
  {k:"wNiederschlag",l:"Niederschlag (mm/h)",t:"number",min:0,step:0.1,wetter:true},
  {k:"wMond",l:"Mond",t:"select",opts:MONDPHASEN,wetter:true},
  {k:"wQuelle",l:"Wetterquelle",t:"text",full:true,wetter:true}
];
const SPEC={
  strecke:[
    {k:"wildart",l:"Wildart",t:"select",opts:WILDARTEN,req:true},
    {k:"klasse",l:"Klasse / Geschlecht",t:"text",list:"dl-klasse"},
    {k:"erleger",l:"Erleger",t:"text",list:"dl-erleger"},
    {k:"jagdart",l:"Jagdart",t:"select",opts:["Ansitz","Pirsch","Drückjagd"]},
    {k:"ort",l:"Stand / Einrichtung",t:"text",list:"dl-ort"},
    {k:"pirsch",l:"Pirsch: wo und wie",t:"textarea",full:true},
    {k:"datum",l:"Datum",t:"date",req:true},
    {k:"uhrzeit",l:"Uhrzeit",t:"time"},
    {k:"anzahl",l:"Stück",t:"number",min:1,step:1},
    {k:"gewicht",l:"Gewicht aufgebrochen gesamt (kg)",t:"number",min:0,step:0.1},
    {k:"art",l:"Art",t:"select",opts:ARTEN},
    {k:"verwertung",l:"Verwertung",t:"select",opts:VERWERTUNG},
    {k:"wus",l:"Wildursprungsschein / Wildmarke",t:"text",full:true}
  ].concat(WETTER_SPEC,[{k:"bemerkung",l:"Bemerkung",t:"textarea",full:true}]),
  ansitze:[
    {k:"datum",l:"Datum",t:"date",req:true},
    {k:"jaeger",l:"Jäger",t:"text"},
    {k:"beginn",l:"Beginn",t:"time"},
    {k:"ende",l:"Ende",t:"time"},
    {k:"stand",l:"Stand / Einrichtung",t:"text"},
    {k:"standort",l:"Standort (Breite, Länge)",t:"text"},
    {k:"anblick",l:"Anblick",t:"anblick",full:true},
    {k:"notiz",l:"Notiz zum Anblick",t:"textarea",full:true}
  ].concat(WETTER_SPEC),
  verkauf:[
    {k:"datum",l:"Datum",t:"date",req:true},
    {k:"kaeufer",l:"Käufer",t:"text",list:"dl-kaeufer",req:true},
    {k:"streckeId",l:"Stück aus der Streckenliste",t:"strecke",full:true},
    {k:"wildart",l:"Wildart",t:"select",opts:WILDARTEN},
    {k:"ware",l:"Ware",t:"text",list:"dl-ware"},
    {k:"gewicht",l:"Gewicht (kg)",t:"number",min:0,step:0.01},
    {k:"preisKg",l:"Preis je kg (EUR)",t:"number",min:0,step:0.01},
    {k:"betrag",l:"Betrag (EUR)",t:"number",min:0,step:0.01},
    {k:"zahlungsart",l:"Zahlungsart",t:"select",opts:ZAHLUNG},
    {k:"bezahlt",l:"Bezahlt",t:"checkbox",full:true},
    {k:"bemerkung",l:"Bemerkung",t:"textarea",full:true}
  ],
  einrichtungen:[
    {k:"name",l:"Name",t:"text",req:true,full:true},
    {k:"typ",l:"Typ",t:"select",opts:ETYP},
    {k:"nutzung",l:"Nutzungsart (mehrere möglich)",t:"multi",opts:NUTZUNG,full:true},
    {k:"zustand",l:"Zustand",t:"select",opts:EZUST},
    {k:"lage",l:"Lage / Revierteil",t:"text",full:true},
    {k:"koordinaten",l:"Koordinaten (Breite, Länge)",t:"text",full:true},
    {k:"kontrolle",l:"Zuletzt kontrolliert",t:"date"},
    {k:"bemerkung",l:"Bemerkung",t:"textarea",full:true},
    {k:"qfName",l:"Name in QField",t:"text",full:true}
  ],
  revier:[
    {k:"name",l:"Revier",t:"text",full:true},
    {k:"geo",l:"Geogr. Zugehörigkeit",t:"text"},
    {k:"hegegemeinschaft",l:"Hegegemeinschaft",t:"text"},
    {k:"flaeche",l:"Fläche",t:"text"},
    {k:"infos",l:"Revier-Informationen (Überschriften mit Doppelpunkt am Zeilenende, Leerzeile trennt Absätze)",t:"textarea",rows:16,full:true}
  ],
  behoerde:[
    {k:"behoerde",l:"Jagdbehörde",t:"text"},
    {k:"ansprech",l:"Ansprechpartnerin",t:"text"},
    {k:"telefon",l:"Telefon",t:"text"},
    {k:"email",l:"E-Mail",t:"text"},
    {k:"az",l:"Aktenzeichen",t:"text"},
    {k:"nr",l:"Lfd. Nr. Revierliste",t:"text"},
    {k:"pachtSeit",l:"Pächter seit",t:"date"}
  ],
  rechnung_daten:[
    {k:"vorname",l:"Vorname",t:"text"},
    {k:"nachname",l:"Nachname",t:"text"},
    {k:"titel",l:"Bezeichnung in der Fußzeile",t:"text"},
    {k:"ort",l:"Ort für das Datum",t:"text"},
    {k:"adresse",l:"Anschrift (eine Zeile)",t:"text",full:true},
    {k:"email",l:"E-Mail",t:"text"},
    {k:"telefon",l:"Telefon",t:"text"},
    {k:"kontoinhaber",l:"Kontoinhaber",t:"text",full:true},
    {k:"bank",l:"Bank",t:"text"},
    {k:"bic",l:"BIC",t:"text"},
    {k:"iban",l:"IBAN",t:"text",full:true},
    {k:"steuernr",l:"Steuernummer",t:"text"},
    {k:"zahlungsziel",l:"Zahlungsziel (Tage)",t:"number",min:0,step:1},
    {k:"steuerhinweis",l:"Hinweis zur Umsatzsteuer",t:"textarea",full:true}
  ],
  todos:[
    {k:"titel",l:"Aufgabe",t:"text",req:true,full:true},
    {k:"kategorie",l:"Kategorie",t:"select",opts:KATEGORIEN},
    {k:"prio",l:"Priorität",t:"select",opts:PRIO},
    {k:"faellig",l:"Fällig am",t:"date"},
    {k:"ort",l:"Ort / Einrichtung",t:"text",list:"dl-ort"},
    {k:"notiz",l:"Notiz",t:"textarea",full:true},
    {k:"erledigt",l:"Erledigt",t:"checkbox",full:true}
  ]
};

/* ---------- Helfer ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nf1=new Intl.NumberFormat("de-DE",{maximumFractionDigits:1});
const nf2=new Intl.NumberFormat("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2});
const eur=new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"});
const fmtDate=s=>s?s.split("-").reverse().join("."):"";
const sum=(arr,f)=>arr.reduce((a,r)=>a+(Number(f(r))||0),0);
const stk=r=>r.art===NICHT_GEF?0:(Number(r.anzahl)||1);
const isFall=r=>String(r.art||"").indexOf("Fallwild")===0;
const artWarn=r=>isFall(r)||r.art===NICHT_GEF;
const sortKey=r=>(r.datum||"")+" "+(r.uhrzeit||"");
/* Auswahlliste Erleger in der Streckenliste */
const SCHUETZEN=["Jisho Lang","Niels Ondraschek","Lisa Bitter","Lisa Kirchbichler","Johannes Buhl","Philipp Bettenhausen","Christoph Mandel","Gast"];
/* eine Reihenfolge für Liste, Nummerierung und Export: Datum, Uhrzeit, Erfassungszeitpunkt, ID */
const cmpStrecke=(a,b)=>sortKey(a).localeCompare(sortKey(b))||String(a.erstellt||"").localeCompare(String(b.erstellt||""))||String(a.id||"").localeCompare(String(b.id||""));
function todayStr(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function jjOf(s){if(!s)return null;const p=s.split("-").map(Number);return p[1]>=4?p[0]:p[0]-1;}
function jjLabel(y){return y+"/"+String((y+1)%100).padStart(2,"0");}
function days(a,b){return Math.round((Date.parse(b)-Date.parse(a))/86400000);}
function strip(r){const o=Object.assign({},r);delete o.id;return o;}
function uniq(list){return Array.from(new Set(list.filter(Boolean).map(s=>String(s).trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"de"));}

/* ---------- Zustand ---------- */
const S={owner:false,uid:null,email:"",me:null,session:null,mitglieder:[],strecke:[],verkauf:[],todos:[],einrichtungen:[],karte:[],karteStand:null,plan:{},revier:null,jj:jjOf(todayStr()),tab:"uebersicht",
  eQuery:"",eTyp:"",eNutz:"",sWild:"",sErl:"",sOrt:"",sJagd:"",ansitze:[],vFilter:"alle",tFilter:"offen",tKat:""};

function setStatus(s,txt){const el=$("status");el.dataset.s=s;el.querySelector("span").textContent=txt;}
let toastT=null;
function toast(msg){const t=$("toast");t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true;},3500);}

function errText(e){
  const m=String((e&&(e.message||e.error_description||e.msg))||"");
  if((e&&e.code==="42501")||/row-level security|permission denied/i.test(m))return "Keine Berechtigung für diese Änderung.";
  if(/Failed to fetch|NetworkError|Load failed|network/i.test(m))return "Keine Verbindung. Bitte später erneut versuchen.";
  if(/JWT|session|token/i.test(m))return "Anmeldung abgelaufen. Bitte neu anmelden.";
  return "Fehler: "+(m||"unbekannt");
}

/* Feldnamen App <-> Datenbank */
const K2DB={qfFid:"qf_fid",qfName:"qf_name",qfFehlt:"qf_fehlt",preisKg:"preis_kg",streckeId:"strecke_id",erledigtAm:"erledigt_am",erfasstVon:"erfasst_von",pachtSeit:"pacht_seit",gutachtenJahr:"gutachten_jahr",uebertragQuelle:"uebertrag_quelle",rechnungNr:"rechnung_nr",rechnungDatum:"rechnung_datum",rechnungAn:"rechnung_an",wTemp:"w_temp",wWind:"w_wind",wWindrichtung:"w_windrichtung",wWolken:"w_wolken",wNiederschlag:"w_niederschlag",wMond:"w_mond",wQuelle:"w_quelle"};
const DB2K={};Object.keys(K2DB).forEach(k=>{DB2K[K2DB[k]]=k;});
const NULL_IF_EMPTY=new Set(["rechnung_nr","rechnung_datum","kontrolle","datum","faellig","erledigt_am","pacht_seit","strecke_id","erfasst_von"]);
function toDb(o){const r={};Object.keys(o).forEach(k=>{const c=K2DB[k]||k;let v=o[k];if(v===""&&NULL_IF_EMPTY.has(c))v=null;r[c]=v;});return r;}
function fromDb(o){const r={};Object.keys(o).forEach(k=>{r[DB2K[k]||k]=o[k];});return r;}

async function loadAll(){
  const t=["strecke","verkauf","todos","abschussplan","revier","mitglieder","einrichtungen","karte_features","karte_meta","behoerde","ansitze","rechnung_daten"];
  const res=await Promise.all(t.map(n=>sb.from(n).select("*")));
  const bad=res.find(r=>r.error);if(bad)throw bad.error;
  S.strecke=res[0].data.map(fromDb);
  S.verkauf=res[1].data.map(fromDb);
  S.todos=res[2].data.map(fromDb);
  const p={};res[3].data.map(fromDb).forEach(x=>{p["p"+x.start]=x;});S.plan=p;
  S.revier=res[4].data.map(fromDb).find(r=>r.id==="stammdaten")||null;
  S.mitglieder=res[5].data;
  S.einrichtungen=res[6].data.map(fromDb);
  S.karte=res[7].data;S.karteStand=(res[8].data.find(x=>x.id==="stand")||{}).stand||null;
  S.behoerde=res[9].data.map(fromDb).find(r=>r.id==="stammdaten")||null;
  S.ansitze=res[10].data.map(fromDb);
  S.rdaten=(res[11].data||[]).find(r=>r.id==="stammdaten")||null;
  S.me=S.mitglieder.find(m=>m.user_id===S.uid)||null;
  S.owner=!!(S.me&&S.me.aktiv&&S.me.rolle==="admin");
  S.gast=!!(S.me&&S.me.aktiv&&S.me.rolle==="gast");
  if(S.gast){const n=await sb.rpc("karte_namen");if(n.error)throw n.error;S.einrichtungen=(n.data||[]).map(x=>({id:"",name:x.name,qfFid:x.qf_fid}));}
}
async function saveRow(col,id,data){
  const row=toDb(data);
  let q;
  if(col==="revier"||col==="behoerde"||col==="rechnung_daten")q=sb.from(col).upsert(Object.assign(row,{id:id||"stammdaten"})).select("id");
  else if(id)q=sb.from(col).update(row).eq("id",id).select("id");
  else q=sb.from(col).insert(row).select("id");
  const r=await q;
  if(r.error)throw r.error;
  if(!r.data||!r.data.length)throw {message:"permission denied"};
  await refresh(true);
}
async function deleteRow(col,id){
  const r=await sb.from(col).delete().eq("id",id).select("id");
  if(r.error)throw r.error;
  if(!r.data||!r.data.length)throw {message:"permission denied"};
  await refresh(true);
}
async function savePlan(start,data){
  const r=await sb.from("abschussplan").upsert(toDb(data),{onConflict:"start"}).select("start");
  if(r.error)throw r.error;
  if(!r.data||!r.data.length)throw {message:"permission denied"};
  await refresh(true);
}
const nameOf=uid=>{const m=S.mitglieder.find(x=>x.user_id===uid);return m?(m.name||m.email||""):"";};

/* ---------- Auswahl nach Jagdjahr ---------- */
const inJJ=r=>S.jj==="alle"||jjOf(r.datum)===S.jj;
const streckeSel=()=>S.strecke.filter(inJJ);
const verkaufSel=()=>S.verkauf.filter(inJJ);
function lfdNr(){
  const by={};S.strecke.forEach(r=>{if(!stk(r))return;const j=jjOf(r.datum);(by[j]=by[j]||[]).push(r);});
  const m={};
  Object.keys(by).forEach(j=>{by[j].sort(cmpStrecke).forEach((r,i)=>{m[r.id]=i+1;});});
  return m;
}
function streckeLabel(r){
  return fmtDate(r.datum)+"  "+(r.wildart||"")+(r.klasse?", "+r.klasse:"")+(r.gewicht?", "+nf1.format(r.gewicht)+" kg":"");
}
function dueInfo(f){
  if(!f)return null;const t=todayStr();
  if(f<t)return {cls:"signal",txt:"überfällig seit "+fmtDate(f)};
  if(f===t)return {cls:"signal",txt:"heute fällig"};
  const d=days(t,f);
  if(d<=7)return {cls:"",txt:"in "+d+(d===1?" Tag":" Tagen")+" ("+fmtDate(f)+")"};
  return {cls:"plain",txt:"fällig "+fmtDate(f)};
}

/* ---------- Ansichten ---------- */
function vUebersicht(){
  const st=streckeSel(),vk=verkaufSel(),t=todayStr();
  const n=sum(st,stk),nFall=sum(st.filter(isFall),stk);
  const kgV=sum(vk,r=>r.gewicht),erl=sum(vk.filter(r=>r.bezahlt),r=>r.betrag);
  const offV=vk.filter(r=>!r.bezahlt),off=sum(offV,r=>r.betrag);
  const openT=S.todos.filter(x=>!x.erledigt),over=openT.filter(x=>x.faellig&&x.faellig<t);
  const jjTxt=S.jj==="alle"?"alle Jagdjahre":"Jagdjahr "+jjLabel(S.jj);

  const tiles=`<section class="tiles" aria-label="Kennzahlen ${esc(jjTxt)}">
    <div class="tile"><span class="lab">Strecke</span><span class="val">${n}</span><span class="sub">Stück, davon ${nFall} Fallwild</span></div>
    ${S.owner?`    <div class="tile"><span class="lab">Wildbret verkauft</span><span class="val">${nf1.format(kgV)}</span><span class="sub">kg in ${vk.length} Verkäufen</span></div>
    <div class="tile"><span class="lab">Erlös bezahlt</span><span class="val">${eur.format(erl)}</span><span class="sub">${jjTxt}</span></div>
    <div class="tile${off>0?" alert":""}"><span class="lab">Offene Zahlungen</span><span class="val">${eur.format(off)}</span><span class="sub">${offV.length} ${offV.length===1?"Verkauf":"Verkäufe"} unbezahlt</span></div>`:""}
    <div class="tile${over.length?" alert":""}"><span class="lab">Offene To-dos</span><span class="val">${openT.length}</span><span class="sub">${over.length} überfällig</span></div>
  </section>`;

  const g={};
  st.forEach(r=>{const k=r.wildart||"ohne Angabe";g[k]=g[k]||{e:0,f:0,kg:0};if(isFall(r))g[k].f+=stk(r);else g[k].e+=stk(r);g[k].kg+=Number(r.gewicht)||0;});
  const keys=Object.keys(g).sort((a,b)=>(g[b].e+g[b].f)-(g[a].e+g[a].f)||a.localeCompare(b,"de"));
  const wildTab=keys.length?`<div class="tw"><table>
    <thead><tr><th>Wildart</th><th class="num">Erlegt</th><th class="num">Fallwild</th><th class="num">Gesamt</th><th class="num">kg</th></tr></thead>
    <tbody>${keys.map(k=>`<tr><td class="wa">${esc(k)}</td><td class="num">${g[k].e}</td><td class="num">${g[k].f}</td><td class="num"><strong>${g[k].e+g[k].f}</strong></td><td class="num">${g[k].kg?nf1.format(g[k].kg):""}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td>Summe</td><td class="num">${n-nFall}</td><td class="num">${nFall}</td><td class="num">${n}</td><td class="num">${nf1.format(sum(st,r=>r.gewicht))}</td></tr></tfoot>
  </table></div>`:`<p class="muted">Noch keine Strecke im ${esc(jjTxt)}.</p>`;

  const nextT=openT.slice().sort((a,b)=>(a.faellig||"9999").localeCompare(b.faellig||"9999")||PRIO.indexOf(a.prio)-PRIO.indexOf(b.prio)).slice(0,6);
  const lastS=S.strecke.slice().sort((a,b)=>cmpStrecke(b,a)).slice(0,5);

  return `<button type="button" class="btn-notfall" data-act="notfall">NOTFALL <small>112 · Standort · senden</small></button>
  ${tiles}
  <div class="grid2">
    <section class="panel"><div class="panel-head"><h2>Strecke nach Wildart</h2><button class="btn btn-primary" data-act="new" data-col="strecke">Strecke erfassen</button></div>${wildTab}</section>
    ${planBlock()}
  </div>
  <div class="grid2">
    <section class="panel"><div class="panel-head"><h2>Nächste Aufgaben</h2><button class="btn" data-act="new" data-col="todos">Aufgabe anlegen</button></div>
      ${nextT.length?`<div class="tgroup">${nextT.map(todoItem).join("")}</div>`:`<p class="muted">Keine offenen Aufgaben.</p>`}
    </section>
    <section class="panel"><div class="panel-head"><h2>Zuletzt erfasst</h2><a class="btn" href="#strecke">Streckenliste</a></div>
      ${lastS.length?`<div class="tw"><table><tbody>${lastS.map(r=>`<tr class="click" tabindex="0" data-act="edit" data-col="strecke" data-id="${esc(r.id)}"><td class="num">${fmtDate(r.datum)}</td><td><span class="wa">${esc(r.wildart)}</span>${r.klasse?`<div class="small">${esc(r.klasse)}</div>`:""}</td><td class="num">${stk(r)>1?stk(r)+" Stk":""}</td><td>${artWarn(r)?`<span class="chip signal">${esc(r.art)}</span>`:""}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">Noch keine Einträge.</p>`}
    </section>
  </div>
  <div class="grid2">${revierBlock()}${eBedarfBlock()}${behoerdeBlock()}${S.owner?vorgabenBlock():""}</div>`;
}

function anrechenbar(r){
  if(rehGruppe(r.klasse)!=="Kitze")return true;
  const m=Number(String(r.datum||"").split("-")[1]);
  return !(m>=4&&m<9);
}
const jjKurz=y=>String(y%100).padStart(2,"0")+"/"+String((y+1)%100).padStart(2,"0");
function planBlock(){
  if(S.jj==="alle")return `<section class="panel"><h2>Abschussplan Rehwild</h2><p class="muted">Wähle oben ein einzelnes Jagdjahr, um die Abschussplanperiode zu sehen.</p></section>`;
  const p=planFor(S.jj),start=p?p.start:periodStartOf(S.jj);
  const soll=(p&&p.soll)||{},verbiss=(p&&p.verbiss)||VERBISS[0],ueb=(p&&p.uebertrag)||{};
  const years=[start,start+1,start+2],heute=jjOf(todayStr());
  const reh=S.strecke.filter(r=>r.wildart==="Rehwild"&&years.indexOf(jjOf(r.datum))>=0);
  const zaehl=reh.filter(anrechenbar),nichtAnr=reh.filter(r=>!anrechenbar(r));
  const yv=(k,y)=>{
    const u=ueb[String(y)];
    if(u&&k&&u[k]!=null)return Number(u[k]);
    return sum(zaehl.filter(r=>jjOf(r.datum)===y&&(k?rehGruppe(r.klasse)===k:!rehGruppe(r.klasse))),stk);
  };
  const hasSoll=REH.some(k=>Number(soll[k])>0);
  const both=verbiss===VERBISS[0];
  const row=(k,label,s)=>{
    const vals=years.map(y=>yv(k,y)),ist=vals.reduce((a,b)=>a+b,0);
    const g=grenzen(s,verbiss);
    const span=!s?"–":both?`max. ${g.max20} / ${g.max30}`:(g.min!=null&&g.min!==s?`${g.min} bis ${g.max}`:`bis ${g.max}`);
    const limit=!s?null:both?g.max20:g.max;
    const pct=s?Math.min(100,ist/s*100):0;
    const cls=!s?"":(limit!=null&&ist>limit)?"over":(ist>s?"above":"");
    const rest=!s?"":(ist<=s?String(s-ist):`<span class="chip ${cls==="over"?"signal":"plain"}">${ist-s} über</span>`);
    const yc=years.map((y,i)=>`<td class="num opt${y===S.jj?" cur":""}">${y>heute?'<span class="small">–</span>':vals[i]}</td>`).join("");
    return `<tr><td>${esc(label)}</td><td class="num">${s||"–"}</td>${yc}<td class="num"><strong>${ist}</strong></td><td class="num">${rest}</td><td class="num">${span}</td><td style="width:14%">${s?`<div class="prog" title="${ist} von ${s}"><b class="${cls}" style="width:${pct}%"></b></div>`:""}</td></tr>`;
  };
  const other=zaehl.filter(r=>!rehGruppe(r.klasse));
  const sollSum=REH.reduce((a,k)=>a+(Number(soll[k])||0),0);
  const istSum=REH.reduce((a,k)=>a+years.reduce((b,y)=>b+yv(k,y),0),0)+sum(other,stk);
  const leer=years.filter(y=>y<heute&&!ueb[String(y)]&&!reh.some(r=>jjOf(r.datum)===y));
  const uebJ=years.filter(y=>ueb[String(y)]);
  let regel="";
  if(both)regel="Obergrenzen nach § 16 Abs. 1 AVBayJG: +20 % bei zu hohem, +30 % bei deutlich zu hohem Verbiss, Bruchteile aufgerundet.";
  else if(verbiss===VERBISS[1])regel="Verbiss günstig oder tragbar: Abweichung vom Soll eigenverantwortlich bis 20 % nach oben und unten, Bruchteile aufgerundet.";
  else regel="Der Plan ist zu erfüllen, eigenverantwortlich ist eine Überschreitung bis zur Obergrenze möglich. Pro Jagdjahr mindestens ein Drittel: "+REH.map(k=>soll[k]?k+" "+Math.ceil(soll[k]/3):null).filter(Boolean).join(", ")+".";
  return `<section class="panel"><div class="panel-head"><h2>Abschussplan Rehwild ${periodLabel(start)}</h2>${S.owner?`<button class="btn" data-act="plan">${hasSoll?"Plan ändern":"Plan eintragen"}</button>`:""}</div>
    <div class="tw"><table>
      <thead><tr><th>Klasse</th><th class="num">Soll</th>${years.map(y=>`<th class="num opt${y===S.jj?" cur":""}">${jjKurz(y)}</th>`).join("")}<th class="num">Ist</th><th class="num">Rest</th><th class="num">${both?"Grenze":"Spanne"}</th><th></th></tr></thead>
      <tbody>${REH.map(k=>row(k,k==="Weibliches Rehwild"?"Geißen/Schmalrehe":k,Number(soll[k])||0)).join("")}${other.length?row(null,"ohne Klasse",0):""}</tbody>
      <tfoot><tr><td>Summe</td><td class="num">${sollSum||"–"}</td>${years.map(y=>`<td class="num opt${y===S.jj?" cur":""}">${y>heute?"":REH.reduce((a,k)=>a+yv(k,y),0)+sum(other.filter(r=>jjOf(r.datum)===y),stk)}</td>`).join("")}<td class="num">${istSum}</td><td class="num">${sollSum&&istSum<=sollSum?sollSum-istSum:""}</td><td></td><td></td></tr></tfoot>
    </table></div>
    <p class="small">Verbiss laut forstlichem Gutachten${p&&p.gutachtenJahr?" "+esc(p.gutachtenJahr):""}: ${esc(verbiss)}. ${regel}</p>
    ${uebJ.length?`<p class="small">${uebJ.map(jjLabel).join(", ")}: Zahlen laut ${esc((p&&p.uebertragQuelle)||"Behörde")}, nicht aus der Streckenliste.</p>`:""}
    ${nichtAnr.length?`<p class="small"><span class="chip signal">${nichtAnr.length} nicht anrechenbar</span> Kitze vor dem 01.09. erlegt zählen nicht auf den Abschuss.</p>`:""}
    ${leer.length?`<p class="small"><span class="chip signal">unvollständig</span> Für ${leer.map(jjLabel).join(", ")} ist kein Rehwild erfasst.</p>`:""}
    ${hasSoll?"":`<p class="small">Trag die Soll-Zahlen aus deinem bestätigten Abschussplan ein.</p>`}
  </section>`;
}

/* Freitext mit Überschriften („Text:“ allein in einer Zeile), Links und anklickbaren Telefonnummern */
function linkify(t){
  return String(t).split(/(https?:\/\/[^\s]+)/).map((part,i)=>{
    if(i%2){const u=part.replace(/[.,;)]+$/,""),rest=part.slice(u.length);return `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/,"").replace(/\/$/,""))}</a>${esc(rest)}`;}
    return esc(part).replace(/(^|[^\w.#])(\+?\d[\d\-\/]*\d)(?![\w.])/g,(m,pre,num)=>num.replace(/\D/g,"").length>=3?`${pre}<a href="tel:${num.replace(/[^\d+]/g,"")}">${num}</a>`:m);
  }).join("");
}
function infoHTML(t){
  let out="",para=[];
  const flush=()=>{if(para.length)out+=`<p>${para.join("<br>")}</p>`;para=[];};
  String(t||"").replace(/\r/g,"").split("\n").forEach(l=>{
    const x=l.trim();
    if(!x){flush();return;}
    if(/:$/.test(x)&&x.length<60){flush();out+=`<h3>${esc(x.slice(0,-1))}</h3>`;return;}
    para.push(linkify(x));
  });
  flush();return out;
}
function revierBlock(){
  const r=S.revier||{};
  const rows=[["Revier",r.name],["Geogr. Zugehörigkeit",r.geo],["Hegegemeinschaft",r.hegegemeinschaft],["Fläche",r.flaeche]].filter(x=>x[1]);
  return `<section class="panel"><div class="panel-head"><h2>Revier-Informationen</h2>${S.owner?`<button class="btn" data-act="edit-revier">Bearbeiten</button>`:""}</div>
    ${rows.length?`<dl class="dl">${rows.map(x=>`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>`:""}
    ${r.infos?`<div class="infos">${infoHTML(r.infos)}</div>`:(rows.length?"":`<p class="muted">Noch keine Revier-Informationen eingetragen.</p>`)}
  </section>`;
}
function behoerdeBlock(){
  if(!S.owner)return "";
  const b=S.behoerde||{};
  const rows=[["Jagdbehörde",b.behoerde],["Ansprechpartnerin",b.ansprech],["Telefon",b.telefon],["E-Mail",b.email],["Aktenzeichen",b.az],["Lfd. Nr. Revierliste",b.nr],["Pächter seit",fmtDate(b.pachtSeit)]].filter(x=>x[1]);
  return `<section class="panel"><div class="panel-head"><h2>Behörde</h2><button class="btn" data-act="edit-behoerde">Bearbeiten</button></div>
    ${rows.length?`<dl class="dl">${rows.map(x=>`<dt>${esc(x[0])}</dt><dd>${x[0]==="Telefon"?`<a href="tel:${esc(String(x[1]).replace(/[^\d+]/g,""))}">${esc(x[1])}</a>`:x[0]==="E-Mail"?`<a href="mailto:${esc(x[1])}">${esc(x[1])}</a>`:esc(x[1])}</dd>`).join("")}</dl>`:`<p class="muted">Noch keine Behördendaten eingetragen.</p>`}
    <p class="small">Nur für Admins sichtbar.</p>
  </section>`;
}
/* ---------- Notfall ---------- */
function gms(v,pos,neg){const a=Math.abs(v),g=Math.floor(a),mf=(a-g)*60,m=Math.floor(mf),sec=(mf-m)*60;return `${g}° ${m}′ ${sec.toFixed(1).replace(".",",")}″ ${v>=0?pos:neg}`;}
function distM(a,b,c,d){const R=6371000,r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.sqrt(x*x+y*y)*R;}
function naechsterPunkt(lat,lon){
  let best=null;
  (S.karte||[]).forEach(f=>{
    if(!f.gueltig||f.lat==null||f.lon==null||(f.ebene!=="Kanzel"&&f.ebene!=="Kirrung"&&f.ebene!=="DJ Stand"))return;
    const fid=f.qf_fid!=null?f.qf_fid:f.qfFid;
    const e=f.ebene==="Kanzel"?S.einrichtungen.find(x=>x.qfFid!=null&&String(x.qfFid)===String(fid)):null;
    const nm=f.ebene==="DJ Stand"?("Drückjagdstand"+(djNr(f)?" Nr. "+djNr(f):"")):(e?e.name:f.name);
    if(!nm)return;
    const dd=distM(lat,lon,f.lat,f.lon);
    if(!best||dd<best.d)best={n:nm,d:dd};
  });
  return best;
}
function openNotfall(){
  const body=`<div class="nf">
    <div class="nf-call"><a class="nf-112" href="tel:112">112 anrufen<br><small>Rettung und Feuerwehr</small></a><a class="nf-110" href="tel:110">110<br><small>Polizei</small></a></div>
    <div class="nf-pos" id="nf-pos"><span class="small">Standort wird ermittelt …</span></div>
    <div class="nf-act">
      <button type="button" class="btn btn-primary" id="nf-send" disabled>Standort senden</button>
      <a class="btn" id="nf-w3w" href="https://what3words.com/" target="_blank" rel="noopener">what3words öffnen</a>
      <button type="button" class="btn" id="nf-copy" disabled>Koordinaten kopieren</button>
      <button type="button" class="btn" id="nf-neu">Standort neu ermitteln</button>
    </div>
    <p class="small">In what3words auf das Standort-Symbol tippen, dann erscheinen die drei Wörter für deinen Platz.</p>
    <div><b>Das sagst du der Leitstelle:</b>
      <ol><li><b>Wo</b> ist es passiert? Koordinaten von oben vorlesen, dazu nächster Hochsitz oder Weg.</li>
      <li><b>Was</b> ist passiert? Zum Beispiel Schussverletzung, Sturz vom Hochsitz, Wildunfall.</li>
      <li><b>Wie viele</b> Verletzte?</li>
      <li><b>Welche</b> Verletzungen?</li>
      <li><b>Warten</b> auf Rückfragen. Nicht selbst auflegen.</li></ol></div>
    <p class="small">Danach die Rettungskräfte einweisen lassen, zum Beispiel an der nächsten Straße oder Forststraße.</p>
  </div>`;
  openModal("Notfall",body,{onSave:async()=>true,onDelete:null});
  $("m-save").textContent="Schließen";
  let pos=null;
  const txt=()=>{if(!pos)return "";const la=pos.lat.toFixed(5),lo=pos.lon.toFixed(5),np=naechsterPunkt(pos.lat,pos.lon);
    return `NOTFALL im Revier Forst 3${S.me&&S.me.name&&!S.gast?" ("+S.me.name+")":""}. Mein Standort: ${la}, ${lo} (Genauigkeit ca. ${Math.round(pos.acc)} m)${np&&np.d<1500?", nahe "+np.n+" ("+Math.round(np.d)+" m)":""}. Karte: https://maps.google.com/?q=${la},${lo}`;};
  const show=()=>{
    const np=naechsterPunkt(pos.lat,pos.lon);
    $("nf-pos").innerHTML=`<span class="small">Dein Standort (Breite, Länge)</span>
      <div class="big">${pos.lat.toFixed(5).replace(".",",")}  ${pos.lon.toFixed(5).replace(".",",")}</div>
      <div class="small">${esc(gms(pos.lat,"N","S"))} · ${esc(gms(pos.lon,"O","W"))} · Genauigkeit ca. ${Math.round(pos.acc)} m</div>
      ${np&&np.d<1500?`<div class="small">Nächster Punkt im Revier: <b>${esc(np.n)}</b>, ca. ${Math.round(np.d)} m</div>`:""}`;
    $("nf-send").disabled=false;$("nf-copy").disabled=false;
  };
  const orten=()=>{
    if(!navigator.geolocation){$("nf-pos").innerHTML='<span class="small">Dieses Gerät liefert keinen Standort.</span>';return;}
    $("nf-pos").innerHTML='<span class="small">Standort wird ermittelt …</span>';
    navigator.geolocation.getCurrentPosition(p=>{pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy};if($("nf-pos"))show();},
      err=>{if($("nf-pos"))$("nf-pos").innerHTML=`<span class="small">Standort nicht verfügbar${err&&err.code===1?": Ortung für den Browser in den Einstellungen erlauben (Datenschutz, Ortungsdienste, Safari-Websites).":"."} Trotzdem 112 anrufen und Lage beschreiben.</span>`;},
      {enableHighAccuracy:true,timeout:20000,maximumAge:0});
  };
  $("nf-neu").addEventListener("click",orten);
  $("nf-send").addEventListener("click",async()=>{
    const t=txt();if(!t)return;
    if(navigator.share){try{await navigator.share({title:"Notfall Revier Forst 3",text:t});return;}catch(e){if(e&&e.name==="AbortError")return;}}
    location.href="sms:?&body="+encodeURIComponent(t);
  });
  $("nf-copy").addEventListener("click",async()=>{
    if(!pos)return;const t=pos.lat.toFixed(5)+", "+pos.lon.toFixed(5);
    try{await navigator.clipboard.writeText(t);toast("Koordinaten kopiert.");}catch(e){toast(t);}
  });
  orten();
}
function vorgabenBlock(){
  return `<section class="panel"><h2>Vorgaben Streckenliste</h2>
    <ul class="rules">
      <li>Streckenliste A und B nach amtlichem Muster führen, inklusive Fallwild (§ 16 Abs. 2 AVBayJG).</li>
      <li>Jedes Stück und jedes Fallwild in einer eigenen Zeile, mit Datum und Gewicht.</li>
      <li>Bei Fallwild die Ursache in den Bemerkungen angeben, zum Beispiel Verkehrsunfall.</li>
      <li>Summenzeilen je Geschlecht ausfüllen, nicht als Gesamtsumme aller Stücke.</li>
      <li>Kitze, die vor dem 01.09. angefallen sind, zählen nicht auf den Abschuss.</li>
      <li>Seite 1: Reviername, geographische Zugehörigkeit, lfd. Nr. und Angaben zur Wildfleischvermarktung.</li>
      <li>Liste mit Datum und Unterschrift abschließen. Das Landratsamt fordert sie zur Hegeschau an.</li>
    </ul>
    <p class="small">Formulare: jagd-bayern.de unter Formulare, Abschusspläne, Streckenliste A und B.</p>
  </section>`;
}

function vStrecke(){
  const nr=lfdNr();
  let rows=streckeSel();
  const standOf=r=>r.jagdart==="Pirsch"?"Pirsch":(r.ort||"");
  const wildOpts=uniq(rows.map(r=>r.wildart)),erlOpts=uniq(rows.map(r=>r.erleger)),ortOpts=uniq(rows.map(standOf)),jagdOpts=uniq(rows.map(r=>r.jagdart||"Ansitz"));
  if(S.sWild)rows=rows.filter(r=>r.wildart===S.sWild);
  if(S.sErl)rows=rows.filter(r=>S.sErl==="__offen"?!r.erleger:r.erleger===S.sErl);
  if(S.sOrt)rows=rows.filter(r=>standOf(r)===S.sOrt);
  if(S.sJagd)rows=rows.filter(r=>(r.jagdart||"Ansitz")===S.sJagd);
  rows.sort((a,b)=>cmpStrecke(b,a));
  const sel=(id,lab,all,opts,cur,extra)=>`<select id="${id}" aria-label="${lab}"><option value="">${all}</option>${extra||""}${opts.map(w=>`<option${w===cur?" selected":""}>${esc(w)}</option>`).join("")}</select>`;
  const aktiv=S.sWild||S.sErl||S.sOrt||S.sJagd;
  const bar=`<div class="bar"><h2>Streckenliste ${S.jj==="alle"?"(alle Jagdjahre)":jjLabel(S.jj)}</h2>
    ${sel("s-w","Wildart filtern","Alle Wildarten",wildOpts,S.sWild)}
    ${sel("s-e","Erleger filtern","Alle Erleger",erlOpts,S.sErl,`<option value="__offen"${S.sErl==="__offen"?" selected":""}>Erleger offen</option>`)}
    ${sel("s-o","Stand filtern","Alle Stände",ortOpts,S.sOrt)}
    ${sel("s-j","Jagdart filtern","Alle Jagdarten",jagdOpts,S.sJagd)}
    ${aktiv?`<button class="btn" data-act="s-reset">Filter zurücksetzen</button>`:""}
    <button class="btn" data-act="export-strecke">CSV-Export</button>
    <button class="btn btn-primary" data-act="new" data-col="strecke">Strecke erfassen</button></div>`;
  if(!S.strecke.length)return bar+empty("Noch keine Strecke erfasst.","Ersten Eintrag erfassen","strecke");
  if(!rows.length)return bar+`<div class="empty"><p>Keine Einträge für diese Auswahl.</p></div>`;
  return bar+`<p class="small">Laut Landratsamt: jedes Stück in eigener Zeile, Fallwild mit Ursache in der Bemerkung, Kitze vor dem 01.09. nicht anrechenbar.</p><div class="tw"><table>
    <thead><tr><th>Nr.</th><th>Datum</th><th>Wildart / Klasse</th><th>Erleger</th><th>Stand</th><th>Jagdart</th><th>Art</th><th class="num">Stk</th><th class="num">kg</th><th class="opt">Verwertung</th></tr></thead>
    <tbody>${rows.map(r=>`<tr class="click" tabindex="0" data-act="edit" data-col="strecke" data-id="${esc(r.id)}">
      <td class="nr">${nr[r.id]||""}</td>
      <td class="num">${fmtDate(r.datum)}${r.uhrzeit?`<div class="small">${esc(r.uhrzeit)}</div>`:""}</td>
      <td><span class="wa">${esc(r.wildart)}</span>${r.klasse?`<div class="small">${esc(r.klasse)}</div>`:""}</td>
      <td>${r.erleger?esc(r.erleger):`<span class="small">offen</span>`}</td>
      <td>${r.jagdart==="Pirsch"?esc(r.pirsch||r.ort||""):esc(r.ort||"")}</td>
      <td>${esc(r.jagdart||"")}</td>
      <td>${artWarn(r)?`<span class="chip signal">${esc(r.art)}</span>`:`<span class="chip">${esc(r.art||"Erlegt")}</span>`}</td>
      <td class="num">${stk(r)}</td>
      <td class="num">${r.gewicht!=null&&r.gewicht!==""?nf1.format(r.gewicht):""}</td>
      <td class="opt">${r.verwertung&&r.verwertung!=="offen"?esc(r.verwertung):`<span class="small">offen</span>`}</td>
    </tr>`).join("")}</tbody>
    <tfoot><tr><td></td><td colspan="2">${rows.length} Einträge</td><td></td><td></td><td></td><td></td><td class="num">${sum(rows,stk)}</td><td class="num">${nf1.format(sum(rows,r=>r.gewicht))}</td><td class="opt"></td></tr></tfoot>
  </table></div>`;
}

function vVerkauf(){
  let rows=verkaufSel();
  if(S.vFilter==="offen")rows=rows.filter(r=>!r.bezahlt);
  if(S.vFilter==="bezahlt")rows=rows.filter(r=>r.bezahlt);
  rows.sort((a,b)=>(b.datum||"").localeCompare(a.datum||""));
  const bar=`<div class="bar"><h2>Wildbretverkauf ${S.jj==="alle"?"(alle Jagdjahre)":jjLabel(S.jj)}</h2>
    <select id="v-f" aria-label="Zahlstatus filtern">${[["alle","Alle Verkäufe"],["offen","Nur unbezahlt"],["bezahlt","Nur bezahlt"]].map(o=>`<option value="${o[0]}"${o[0]===S.vFilter?" selected":""}>${o[1]}</option>`).join("")}</select>
    <button class="btn" data-act="export-verkauf">CSV-Export</button>
    <button class="btn" data-act="rechnung-daten">Rechnungsdaten</button>
    <button class="btn btn-primary" data-act="new" data-col="verkauf">Verkauf erfassen</button></div>`;
  if(!S.verkauf.length)return bar+empty("Noch keine Verkäufe erfasst.","Ersten Verkauf erfassen","verkauf");
  if(!rows.length)return bar+`<div class="empty"><p>Keine Verkäufe für diese Auswahl.</p></div>`;
  const byId={};S.strecke.forEach(r=>{byId[r.id]=r;});
  return bar+`<div class="tw"><table>
    <thead><tr><th>Datum</th><th>Käufer</th><th>Ware</th><th class="num">kg</th><th class="num opt">EUR/kg</th><th class="num">Betrag</th><th class="opt">Zahlung</th><th>Status</th><th>Rechnung</th></tr></thead>
    <tbody>${rows.map(r=>{const s=r.streckeId&&byId[r.streckeId];return `<tr class="click" tabindex="0" data-act="edit" data-col="verkauf" data-id="${esc(r.id)}">
      <td class="num">${fmtDate(r.datum)}</td>
      <td class="wa">${esc(r.kaeufer)}</td>
      <td>${esc(r.wildart)}${r.ware?`<div class="small">${esc(r.ware)}</div>`:""}${s?`<div class="small">Strecke ${fmtDate(s.datum)}</div>`:""}</td>
      <td class="num">${r.gewicht!=null&&r.gewicht!==""?nf2.format(r.gewicht):""}</td>
      <td class="num opt">${r.preisKg!=null&&r.preisKg!==""?nf2.format(r.preisKg):""}</td>
      <td class="num"><strong>${r.betrag!=null&&r.betrag!==""?eur.format(r.betrag):""}</strong></td>
      <td class="opt">${esc(r.zahlungsart)}</td>
      <td><button class="chip ${r.bezahlt?"ok":"signal"}" data-act="toggle-paid" data-id="${esc(r.id)}" title="Zahlstatus umschalten">${r.bezahlt?"bezahlt":"offen"}</button></td>
      <td>${r.rechnungNr?`<button class="chip plain" data-act="rechnung-zeigen" data-nr="${esc(r.rechnungNr)}" title="Rechnung ansehen und drucken">${esc(r.rechnungNr)}</button>`:`<button class="chip" data-act="rechnung-neu" data-id="${esc(r.id)}" title="Rechnung erstellen">Rechnung</button>`}</td>
    </tr>`;}).join("")}</tbody>
    <tfoot><tr><td colspan="3">${rows.length} Verkäufe</td><td class="num">${nf2.format(sum(rows,r=>r.gewicht))}</td><td class="opt"></td><td class="num">${eur.format(sum(rows,r=>r.betrag))}</td><td class="opt"></td><td></td></tr></tfoot>
  </table></div>`;
}

function todoItem(x){
  const d=x.erledigt?null:dueInfo(x.faellig);
  return `<div class="todo${x.erledigt?" done":""}${x.prio==="hoch"&&!x.erledigt?" prio-hoch":""}">
    <input type="checkbox" id="td-${esc(x.id)}" data-act="toggle-todo" data-id="${esc(x.id)}"${x.erledigt?" checked":""} aria-label="${esc(x.titel)} als erledigt markieren">
    <div class="t-body" data-act="edit" data-col="todos" data-id="${esc(x.id)}" tabindex="0">
      <span class="t-title">${esc(x.titel)}</span>
      <span class="t-meta">${d?`<span class="chip ${d.cls}">${esc(d.txt)}</span>`:""}${x.erledigt&&x.erledigtAm?`<span class="chip ok">erledigt ${fmtDate(x.erledigtAm)}</span>`:""}<span class="chip plain">${esc(x.kategorie||"Sonstiges")}</span>${x.prio==="hoch"?`<span class="chip signal">hohe Priorität</span>`:""}${x.ort?`<span class="small">${esc(x.ort)}</span>`:""}</span>
      ${x.notiz?`<span class="t-note">${esc(x.notiz)}</span>`:""}
    </div></div>`;
}

function vAufgaben(){
  const t=todayStr();
  let list=S.todos.slice();
  if(S.tKat)list=list.filter(x=>(x.kategorie||"Sonstiges")===S.tKat);
  const bar=`<div class="bar"><h2>To-dos</h2>
    <div class="seg" role="group" aria-label="Status">${[["offen","Offen"],["erledigt","Erledigt"],["alle","Alle"]].map(o=>`<button data-act="tfilter" data-v="${o[0]}" aria-pressed="${S.tFilter===o[0]}">${o[1]}</button>`).join("")}</div>
    <select id="t-k" aria-label="Kategorie filtern"><option value="">Alle Kategorien</option>${KATEGORIEN.map(k=>`<option${k===S.tKat?" selected":""}>${esc(k)}</option>`).join("")}</select>
    <button class="btn btn-primary" data-act="new" data-col="todos">Aufgabe anlegen</button></div>`;
  if(!S.todos.length)return bar+empty("Noch keine Aufgaben angelegt.","Erste Aufgabe anlegen","todos");
  const byDue=(a,b)=>(a.faellig||"9999").localeCompare(b.faellig||"9999")||PRIO.indexOf(a.prio)-PRIO.indexOf(b.prio);
  let html="";
  const grp=(title,items,cls)=>items.length?`<section class="tgroup"><h3${cls?` class="${cls}"`:""}>${title} (${items.length})</h3>${items.map(todoItem).join("")}</section>`:"";
  if(S.tFilter!=="erledigt"){
    const open=list.filter(x=>!x.erledigt).sort(byDue);
    html+=grp("Überfällig",open.filter(x=>x.faellig&&x.faellig<t),"signal");
    html+=grp("Heute",open.filter(x=>x.faellig===t),"signal");
    html+=grp("Nächste 7 Tage",open.filter(x=>x.faellig&&x.faellig>t&&days(t,x.faellig)<=7));
    html+=grp("Später",open.filter(x=>x.faellig&&days(t,x.faellig)>7));
    html+=grp("Ohne Termin",open.filter(x=>!x.faellig));
  }
  if(S.tFilter!=="offen"){
    const done=list.filter(x=>x.erledigt).sort((a,b)=>(b.erledigtAm||"").localeCompare(a.erledigtAm||""));
    html+=grp("Erledigt",done);
  }
  return bar+(html||`<div class="empty"><p>Nichts in dieser Auswahl.</p></div>`);
}

function empty(msg,btn,col){if(col==="verkauf"&&!S.owner)return `<div class="empty"><p>${esc(msg)}</p></div>`;return `<div class="empty"><p>${esc(msg)}</p><button class="btn btn-primary" data-act="new" data-col="${col}">${esc(btn)}</button></div>`;}

const norm=x=>String(x||"").toLowerCase().replace(/[\s\-_.]+/g,"");
function eStats(name){const n=norm(name);const l=S.strecke.filter(r=>norm(r.ort)===n&&stk(r));return {jj:sum(l.filter(inJJ),stk),ges:sum(l,stk),last:l.map(r=>r.datum).sort().pop()||""};}
function zChip(z){z=z||"gut";const c=(z==="reparaturbedürftig"||z==="gesperrt")?"signal":z==="gut"?"ok":"plain";return `<span class="chip ${c}">${esc(z)}</span>`;}
function mapLink(k){const m=String(k||"").match(/(-?\d+(?:\.\d+)?)\s*[,;]?\s+(-?\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);if(!m)return "";const a=m[1]||m[3],b=m[2]||m[4];return "https://www.google.com/maps/search/?api=1&query="+a+","+b;}
function vEinrichtungen(){
  let rows=S.einrichtungen.slice();
  const typs=uniq(rows.map(e=>e.typ));
  if(S.eTyp)rows=rows.filter(e=>(e.typ||"")===S.eTyp);
  if(S.eNutz)rows=rows.filter(e=>(e.nutzung||[]).indexOf(S.eNutz)>=0);
  if(S.eQuery){const q=S.eQuery.toLowerCase();rows=rows.filter(e=>[e.name,e.typ,e.lage,e.bemerkung,e.zustand].join(" ").toLowerCase().indexOf(q)>=0);}
  rows.sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""),"de"));
  const bar=`<div class="bar"><h2>Einrichtungen</h2>
    <input type="search" id="e-q" class="grow" placeholder="Suchen: Name, Lage, Bemerkung" value="${esc(S.eQuery)}" aria-label="Einrichtungen durchsuchen">
    <select id="e-t" aria-label="Typ filtern"><option value="">Alle Typen</option>${typs.map(t=>`<option${t===S.eTyp?" selected":""}>${esc(t)}</option>`).join("")}</select>
    <select id="e-n" aria-label="Nutzungsart filtern"><option value="">Alle Nutzungsarten</option>${NUTZUNG.map(t=>`<option${t===S.eNutz?" selected":""}>${esc(t)}</option>`).join("")}</select>
    <button class="btn btn-primary" data-act="new" data-col="einrichtungen">Einrichtung anlegen</button></div>`;
  const tipp=`<p class="small">Neue Einrichtungen kannst du auch beim Erfassen einer Strecke oder eines To-dos anlegen: neuen Ort eintippen und „als neue Einrichtung speichern“ anhaken.</p>`;
  if(!S.einrichtungen.length)return bar+empty("Noch keine Einrichtungen erfasst.","Erste Einrichtung anlegen","einrichtungen")+tipp;
  if(!rows.length)return bar+`<div class="empty"><p>Keine Einrichtungen für diese Auswahl.</p></div>`;
  const jjH=S.jj==="alle"?"Strecke":"Strecke "+jjKurz(S.jj);
  return bar+`<div class="tw"><table>
    <thead><tr><th>Einrichtung</th><th>Typ</th><th>Nutzungsart</th><th>Zustand</th><th class="num opt">Kontrolle</th><th class="num">${jjH}</th><th class="num opt">Zuletzt</th><th class="opt">Karte</th></tr></thead>
    <tbody>${rows.map(e=>{const st=eStats(e.name),ml=mapLink(e.koordinaten);return `<tr class="click" tabindex="0" data-act="edit" data-col="einrichtungen" data-id="${esc(e.id)}">
      <td><span class="wa">${esc(e.name)}</span>${e.lage?`<div class="small">${esc(e.lage)}</div>`:""}</td>
      <td>${e.typ?esc(e.typ):'<span class="small">offen</span>'}</td>
      <td>${(e.nutzung||[]).length?(e.nutzung||[]).map(n=>`<span class="chip">${esc(n)}</span>`).join(" "):'<span class="small">offen</span>'}</td>
      <td>${zChip(e.zustand)}</td>
      <td class="num opt">${fmtDate(e.kontrolle)}</td>
      <td class="num">${st.jj||""}</td>
      <td class="num opt">${fmtDate(st.last)}</td>
      <td class="opt">${e.qfFehlt?'<span class="chip signal">in QField gelöscht</span>':""}${ml?`<a href="${ml}" target="_blank" rel="noopener">Karte</a>`:""}</td></tr>`;}).join("")}</tbody>
    <tfoot><tr><td colspan="4">${rows.length} Einrichtungen</td><td class="opt"></td><td class="num">${rows.reduce((a,e)=>a+eStats(e.name).jj,0)}</td><td class="opt"></td><td class="opt"></td></tr></tfoot>
  </table></div>${(()=>{const pl=S.strecke.filter(r=>r.jagdart==="Pirsch"&&inJJ(r));const n=sum(pl,stk);return n?`<p class="small">Auf der Pirsch erlegt${S.jj==="alle"?"":" im Jagdjahr "+jjLabel(S.jj)}: ${n} Stück (keiner Einrichtung zugeordnet).</p>`:"";})()}${tipp}`;
}
const K_STYLE={"Kanzel":{c:"#3d5838"},"Kirrung":{c:"#bf5418"},"DJ Stand":{c:"#8a2b2b"},"Jagdgrenze":{c:"#c0392b",line:true,w:3},"Pirschwege":{c:"#2c5aa0",line:true,w:3,dash:"6 6"}};
let MAP=null,MAPLAYERS={};
/* Anmeldung mit Benutzername (z. B. „Gast“) statt E-Mail: intern Benutzername@BENUTZER_DOMAIN */
const BENUTZER_DOMAIN="forst3.invalid";
/* Ebenen-Sichtbarkeit pro Gerät merken; Drückjagdstände sind standardmäßig ausgeblendet */
let MAPHIDDEN={"DJ Stand":true};try{const h=localStorage.getItem("f3-khidden");if(h)MAPHIDDEN=JSON.parse(h)||MAPHIDDEN;}catch(e){}
const K_LABEL={"DJ Stand":"Drückjagdstände","Kanzel":"Kanzeln/Sitze"};
const kLabel=e=>K_LABEL[e]||e;
function djNr(f){const n=(f.props||{}).Nummer;return n===null||n===undefined||n===""?"":String(n);}
function kFeatByName(name){const n=norm(name);return S.einrichtungen.find(e=>norm(e.name)===n||(e.qfName&&norm(e.qfName)===n));}
function vKarte(){
  const ebenen=uniq(S.karte.map(f=>f.ebene));
  const std=S.karteStand?new Date(S.karteStand).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"}):"";
  if(!S.karte.length)return `<div class="bar"><h2>Revierkarte</h2></div><div class="empty"><p>Noch keine Kartendaten. Der Abgleich mit QFieldCloud läuft stündlich über GitHub, sobald er eingerichtet ist.</p></div>`;
  const ung=S.karte.filter(f=>!f.gueltig).length;
  return `${S.gast?`<button type="button" class="btn-notfall" data-act="notfall">NOTFALL <small>112 · Standort · senden</small></button>`:""}<div class="bar"><h2>Revierkarte</h2><span class="small">Stand QField: ${esc(std)}${ung?", "+ung+" Objekte mit ungültiger Lage ausgeblendet":""}</span></div>
  <div id="kwrap"><div class="k-legend">${ebenen.map(e=>{const st=K_STYLE[e]||{c:"#666"};return `<label><input type="checkbox" data-act="k-toggle" data-ebene="${esc(e)}"${MAPHIDDEN[e]?"":" checked"}>${st.line?`<span class="k-line" style="border-color:${st.c}"></span>`:`<span class="k-dot" style="background:${st.c}"></span>`}${esc(kLabel(e))} (${S.karte.filter(f=>f.ebene===e&&f.gueltig).length})</label>`;}).join("")}
    <span style="margin-left:auto"></span>${[["dop","Luftbild Bayern"],["topo","Topographische Karte"],["osm","OpenStreetMap"]].map(b=>`<label><input type="radio" name="k-base" value="${b[0]}" data-act="k-base"${b[0]===kBase()?" checked":""}>${b[1]}</label>`).join("")}</div>
  <div id="karte"></div></div>`;
}
function kBase(){let v="dop";try{v=localStorage.getItem("f3-kbase")||"dop";}catch(e){}return ["dop","topo","osm"].includes(v)?v:"dop";}
function mountMap(){
  const el=$("karte");if(!el||!window.L)return;
  /* Amtliche Karten: WMTS Geobasisdaten Bayern (kostenfrei, Quellenvermerk Pflicht), Kachelsatz smerc = EPSG:3857 */
  const BY="&copy; Bayerische Vermessungsverwaltung (<a href=\"https://www.geodaten.bayern.de\" target=\"_blank\" rel=\"noopener\">www.geodaten.bayern.de</a>)";
  const by=l=>L.tileLayer("https://wmtsod{s}.bayernwolke.de/wmts/"+l+"/smerc/{z}/{x}/{y}",{subdomains:"123456789",maxZoom:20,maxNativeZoom:19,attribution:BY});
  const base={
    dop:by("by_dop"),
    topo:by("by_amtl_karte"),
    osm:L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:20,maxNativeZoom:19,attribution:"&copy; OpenStreetMap-Mitwirkende"})
  };
  MAP=L.map(el,{layers:[base[kBase()]]});MAP._base=base;MAPLAYERS={};
  const groups={};
  S.karte.filter(f=>f.gueltig).forEach(f=>{
    const st=K_STYLE[f.ebene]||{c:"#666"};
    const g=groups[f.ebene]=groups[f.ebene]||L.featureGroup();
    let lyr;
    if(st.line)lyr=L.geoJSON(f.geom,{style:{color:st.c,weight:st.w||3,dashArray:st.dash||null,opacity:.9}});
    else if(f.ebene==="DJ Stand")lyr=L.marker([f.lat,f.lon],{icon:L.divIcon({className:"k-dj",html:esc(djNr(f)||"•"),iconSize:[24,24],iconAnchor:[12,12]})});
    else lyr=L.circleMarker([f.lat,f.lon],{radius:7,color:"#fff",weight:2,fillColor:st.c,fillOpacity:.95});
    const isDJ=f.ebene==="DJ Stand";
    const fid=f.qf_fid!=null?f.qf_fid:f.qfFid;
    const e=f.ebene==="Kanzel"?(S.einrichtungen.find(x=>x.qfFid!=null&&String(x.qfFid)===String(fid))||(f.name?kFeatByName(f.name):null)):null;
    const nm=e?e.name:f.name;
    const p=f.props||{};
    const LBL={Stand:"Art",Wichtig:"Wichtig",gesehen:"Gesehen","Schütze":"Schütze",Erlegt:"Erlegt",Zustand:"Zustand","Bestückt":"Bestückt",Angenommen:"Angenommen"};
    const extra=Object.keys(p).filter(k=>!/^(name|Name|fid|fid_1|Nummer)$/.test(k)&&p[k]!==null&&String(p[k]).trim()!=="").map(k=>`<span class="small">${esc(LBL[k]||k)}: ${esc(String(p[k]).trim())}</span>`).join("");
    const titel=isDJ?("Drückjagdstand"+(djNr(f)?" Nr. "+djNr(f):"")):(nm||f.ebene);
    lyr.bindPopup(`<div class="k-pop"><b>${esc(titel)}</b><span class="small">${esc(kLabel(f.ebene))}${e&&!S.gast&&f.name&&norm(f.name)!==norm(e.name)?" · in QField: "+esc(f.name):""}</span>${extra}${e&&!S.gast?`<span class="small">${(e.nutzung||[]).length?"Nutzung: "+esc(e.nutzung.join(", "))+" · ":""}${e.zustand?"Zustand: "+esc(e.zustand):""}${eStats(e.name).ges?" · Strecke: "+eStats(e.name).ges:""}</span><button class="btn" data-act="edit" data-col="einrichtungen" data-id="${esc(e.id)}">Einrichtung öffnen</button>`:""}</div>`);
    if(isDJ)lyr.bindTooltip(titel+(p.Stand?" · "+String(p.Stand).trim():""),{direction:"top",offset:[0,-12]});
    else if(nm&&!st.line)lyr.bindTooltip(nm,{direction:"top",offset:[0,-6]});
    lyr.addTo(g);
  });
  Object.keys(groups).forEach(k=>{MAPLAYERS[k]=groups[k];if(!MAPHIDDEN[k])groups[k].addTo(MAP);});
  const all=L.featureGroup(Object.values(groups));
  try{MAP.fitBounds(all.getBounds().pad(0.05));}catch(e){MAP.setView([47.87,11.02],13);}
  const FS=L.Control.extend({onAdd(){const b=L.DomUtil.create("button","btn k-fs");b.type="button";L.DomEvent.disableClickPropagation(b);
    const lab=()=>{const on=document.body.classList.contains("k-full");b.textContent=on?"Vollbild beenden":"Vollbild";b.setAttribute("aria-pressed",on);};lab();
    b.onclick=()=>{kVollbild(!document.body.classList.contains("k-full"));lab();};return b;}});
  new FS({position:"topright"}).addTo(MAP);
  const GO=L.Control.extend({onAdd(){const b=L.DomUtil.create("button","btn k-fs");b.type="button";b.textContent="GOTO FORST3";b.title="Zurück zur Ansicht des ganzen Reviers";L.DomEvent.disableClickPropagation(b);
    b.onclick=()=>{const g=MAPLAYERS["Jagdgrenze"]||all;try{MAP.fitBounds(g.getBounds().pad(0.05));}catch(e){MAP.setView([47.87,11.02],13);}};return b;}});
  new GO({position:"topright"}).addTo(MAP);
  try{const z=localStorage.getItem("f3-karte");if(z){const o=JSON.parse(z);MAP.setView([o.lat,o.lng],o.z);}}catch(e){}
  MAP.on("moveend",()=>{try{localStorage.setItem("f3-karte",JSON.stringify({lat:MAP.getCenter().lat,lng:MAP.getCenter().lng,z:MAP.getZoom()}));}catch(e){}});
  if(GEO&&navigator.geolocation){
    const C=L.Control.extend({onAdd(){const b=L.DomUtil.create("button","btn");b.textContent="Mein Standort";b.type="button";L.DomEvent.disableClickPropagation(b);
      b.onclick=()=>{navigator.geolocation.getCurrentPosition(pos=>{const ll=[pos.coords.latitude,pos.coords.longitude];if(MAP._me)MAP.removeLayer(MAP._me);MAP._me=L.circleMarker(ll,{radius:8,color:"#fff",weight:2,fillColor:"#1565c0",fillOpacity:1}).addTo(MAP).bindTooltip("Du");MAP.setView(ll,Math.max(MAP.getZoom(),16));},()=>toast("Standort nicht verfügbar."),{enableHighAccuracy:true,timeout:15000});};return b;}});
    new C({position:"topleft"}).addTo(MAP);
  }
}
function kVollbild(on){
  document.body.classList.toggle("k-full",!!on);
  if(MAP)setTimeout(()=>{try{MAP.invalidateSize();}catch(e){}},60);
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal&&document.body.classList.contains("k-full")){kVollbild(false);const b=document.querySelector(".k-fs");if(b)b.textContent="Vollbild";}});
function eBedarfBlock(){
  const l=S.einrichtungen.filter(e=>e.zustand==="reparaturbedürftig"||e.zustand==="gesperrt"||e.zustand==="prüfen"||e.zustand==="zu bauen");
  if(!l.length)return "";
  return `<section class="panel"><div class="panel-head"><h2>Einrichtungen mit Handlungsbedarf</h2><a class="btn" href="#einrichtungen">Alle Einrichtungen</a></div>
    <div class="tw"><table><tbody>${l.map(e=>`<tr class="click" tabindex="0" data-act="edit" data-col="einrichtungen" data-id="${esc(e.id)}"><td class="wa">${esc(e.name)}</td><td>${esc(e.typ||"")}</td><td>${zChip(e.zustand)}</td></tr>`).join("")}</tbody></table></div></section>`;
}
