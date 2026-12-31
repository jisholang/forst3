"use strict";
/* Revier-App Forst 3: Anmeldung und Konto */
function openKonto(){
  if(!S.session)return;
  const body=`<p class="hint">Angemeldet als ${S.gast?"Gast":esc(S.email)+(S.me&&S.me.name?" ("+esc(S.me.name)+")":"")}.</p>
    ${S.gast?"":`<div class="field full"><label for="k-pw">Neues Passwort (mindestens 8 Zeichen)</label><input id="k-pw" type="password" autocomplete="new-password"></div>`}
    <div class="field full"><button type="button" class="btn" id="k-out">Abmelden</button></div>`;
  openModal("Konto",body,{onSave:async()=>{
    if(S.gast)return true;
    const pw=$("k-pw").value;if(!pw)return true;
    if(pw.length<8){toast("Das Passwort braucht mindestens 8 Zeichen.");return false;}
    const r=await sb.auth.updateUser({password:pw});if(r.error)throw r.error;
    toast("Passwort geändert.");return true;
  },onDelete:null});
  $("m-save").textContent=S.gast?"Schließen":"Passwort speichern";
  $("k-out").addEventListener("click",async()=>{closeModal();await sb.auth.signOut();});
}
$("login-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!sb)return;
  const btn=$("l-btn");btn.disabled=true;$("l-msg").textContent="";
  try{
    const u=$("l-mail").value.trim();
    const r=await sb.auth.signInWithPassword({email:u.includes("@")?u:u.toLowerCase()+"@"+BENUTZER_DOMAIN,password:$("l-pw").value});
    if(r.error)$("l-msg").textContent=/invalid login credentials/i.test(r.error.message)?"Benutzer oder Passwort falsch.":"Anmeldung fehlgeschlagen: "+r.error.message;
    else $("l-pw").value="";
  }catch(err){$("l-msg").textContent=errText(err);}
  btn.disabled=false;
});
