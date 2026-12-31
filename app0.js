"use strict";
/* Revier-App Forst 3: Verbindung zur Datenbank (Zugangsdaten stehen in config.js) */
const CFG=window.FORST3_CONFIG||{};
const cfgOk=!!(window.supabase&&CFG.url&&CFG.anonKey&&CFG.url.indexOf("DEIN-PROJEKT")<0);
const sb=cfgOk?window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
