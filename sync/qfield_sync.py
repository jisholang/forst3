#!/usr/bin/env python3
"""Abgleich QFieldCloud -> Supabase für Revier Forst 3.

Holt alle .gpkg-Dateien des QFieldCloud-Projekts, wandelt die Geometrien nach WGS84
(GeoJSON) und schreibt sie in die Tabelle karte_features. Die Kanzel-Ebene wird
zusätzlich mit der Tabelle einrichtungen abgeglichen (Name, Koordinaten, Zustand aus
QField; Zustand/Kontrolle/Bemerkung aus der App bleiben erhalten).

Umgebungsvariablen (GitHub Secrets):
  QFC_USERNAME, QFC_PASSWORD und QFC_PROJECT (z. B. nielso/Jagdk) oder QFC_PROJECT_ID
  SUPABASE_URL, SUPABASE_SERVICE_KEY
Optional: QFC_URL (Standard https://app.qfield.cloud/api/v1/)
Lokaler Test ohne Cloud: python qfield_sync.py --local ORDNER --dry-run
"""
import argparse, glob, json, os, re, sqlite3, sys, tempfile, time, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timezone

from shapely import wkb
from shapely.geometry import mapping
import shapely
from pyproj import Transformer

# Ebenen: Dateiname (ohne Endung) -> Anzeigename und Typ für die App
EBENEN = {
    "knazel":       {"ebene": "Kanzel",     "typ": "Kanzel",         "einrichtung": True},
    "kirrung":      {"ebene": "Kirrung",    "typ": "Kirrung",        "einrichtung": False},
    "dj stand":     {"ebene": "DJ Stand",   "typ": "Drückjagdbock",  "einrichtung": False},
    "dj_stand":     {"ebene": "DJ Stand",   "typ": "Drückjagdbock",  "einrichtung": False},
    "jagdgrenze-2": {"ebene": "Jagdgrenze", "typ": "",               "einrichtung": False},
    "jagdgrenze":   {"ebene": "Jagdgrenze", "typ": "",               "einrichtung": False},
    "pirschwege":   {"ebene": "Pirschwege", "typ": "",               "einrichtung": False},
}
# Revier liegt grob hier; Punkte weit außerhalb werden als ungültig markiert
REVIER_BBOX = (10.90, 47.80, 11.15, 47.95)  # lon_min, lat_min, lon_max, lat_max

def log(*a): print(*a, flush=True)

def norm(s): return re.sub(r"[\s\-_.]+", "", str(s or "").lower())

def gpkg_geom(blob):
    if blob is None: return None
    flags = blob[3]; env = (flags >> 1) & 7
    n = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}.get(env, 0)
    return wkb.loads(bytes(blob[8 + n:]))

_tr = {}
def to_wgs84(geom, srs):
    """Punkte in Web-Mercator-Metern, die fälschlich in einer UTM-Ebene liegen, erkennen."""
    if srs == 4326: return geom
    if srs == 25832 and geom.geom_type == "Point" and geom.x > 1_000_000: srs = 3857
    if srs not in _tr: _tr[srs] = Transformer.from_crs(srs, 4326, always_xy=True)
    tr = _tr[srs]
    return shapely.transform(geom, lambda a: __import__("numpy").column_stack(tr.transform(a[:, 0], a[:, 1])))

def lese_gpkg(pfad):
    """Liefert Liste von Features: {layer, fid, name, props, geom(GeoJSON), ok}."""
    c = sqlite3.connect(pfad); out = []
    base = os.path.splitext(os.path.basename(pfad))[0].lower()
    meta = EBENEN.get(base)
    if not meta:
        log(f"  Ebene {base}: nicht konfiguriert, wird als eigene Ebene übernommen")
        meta = {"ebene": os.path.splitext(os.path.basename(pfad))[0], "typ": "", "einrichtung": False}
    for (tn, srs) in c.execute("select table_name, srs_id from gpkg_contents where data_type='features'"):
        gcol = c.execute("select column_name from gpkg_geometry_columns where table_name=?", (tn,)).fetchone()[0]
        cols = [r[1] for r in c.execute(f'pragma table_info("{tn}")')]
        other = [x for x in cols if x not in (gcol, "fid")]
        sel = ", ".join(f'"{x}"' for x in ["fid", gcol] + other)
        for row in c.execute(f'select {sel} from "{tn}"'):
            fid, blob = row[0], row[1]
            props = {k: v for k, v in zip(other, row[2:]) if v not in (None, "")}
            g = gpkg_geom(blob)
            if g is None or g.is_empty: continue
            g = to_wgs84(g, int(srs))
            p = g.representative_point()
            ok = REVIER_BBOX[0] <= p.x <= REVIER_BBOX[2] and REVIER_BBOX[1] <= p.y <= REVIER_BBOX[3]
            name = props.get("Name") or props.get("name") or props.get("Stand") or ""
            out.append({"layer": meta["ebene"], "typ": meta["typ"], "einr": meta["einrichtung"],
                        "fid": int(fid), "name": str(name).strip(), "props": props, "geom": mapping(g), "ok": ok,
                        "lat": round(p.y, 6), "lon": round(p.x, 6)})
    return out

# ---------- QFieldCloud ----------
def qfc_download(ordner):
    from qfieldcloud_sdk import sdk
    url = os.environ.get("QFC_URL", "https://app.qfield.cloud/api/v1/")
    client = sdk.Client(url=url)
    client.login(os.environ["QFC_USERNAME"], os.environ["QFC_PASSWORD"])
    pid = os.environ.get("QFC_PROJECT_ID", "").strip()
    if not pid:
        # Alternativ QFC_PROJECT = "besitzer/projektname", z. B. "nielso/Jagdk"
        wunsch = os.environ.get("QFC_PROJECT", "").strip().lower()
        for p in client.list_projects(include_public=False):
            if f"{p.get('owner','')}/{p.get('name','')}".lower() == wunsch: pid = p["id"]; break
        if not pid: raise SystemExit(f"Projekt {wunsch!r} nicht gefunden. QFC_PROJECT_ID oder QFC_PROJECT setzen.")
    files = client.list_remote_files(pid)
    gp = [f for f in files if f["name"].lower().endswith(".gpkg")]
    log(f"QFieldCloud: {len(files)} Dateien, davon {len(gp)} GeoPackages")
    client.download_project(pid, ordner, filter_glob="*.gpkg", force_download=True)
    try: client.logout()
    except Exception: pass
    return [{"name": f["name"], "updated": f.get("updated_at") or f.get("last_modified") or ""} for f in gp]

# ---------- Supabase (REST mit Service Key) ----------
def sb(method, path, body=None, prefer=None):
    base = os.environ["SUPABASE_URL"].strip().rstrip("/") + "/rest/v1/"
    key = "".join(os.environ["SUPABASE_SERVICE_KEY"].split())  # Leerzeichen/Zeilenumbrüche aus dem Einfügen entfernen
    req = urllib.request.Request(base + path, method=method, data=json.dumps(body).encode() if body is not None else None)
    req.add_header("apikey", key)
    # Alte service_role-Schlüssel sind JWTs und gehören zusätzlich in den Authorization-Header;
    # neue Secret Keys (sb_secret_...) werden nur im apikey-Header gesendet.
    if key.startswith("eyJ"): req.add_header("Authorization", "Bearer " + key)
    req.add_header("Content-Type", "application/json")
    if prefer: req.add_header("Prefer", prefer)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            t = r.read().decode(); return json.loads(t) if t else None
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Supabase {method} {path}: {e.code} {e.read().decode()[:400]}")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--local", help="Ordner mit .gpkg-Dateien statt QFieldCloud")
    ap.add_argument("--dry-run", action="store_true", help="nichts schreiben, nur ausgeben")
    a = ap.parse_args()

    if not a.local:
        k = os.environ.get("SUPABASE_SERVICE_KEY", "")
        ks = "".join(k.split())
        log(f"Prüfung Schlüssel: Länge {len(ks)}, Leerzeichen entfernt {len(k) - len(ks)}, "
            f"Format {'sb_secret' if ks.startswith('sb_secret_') else 'JWT' if ks.startswith('eyJ') else 'unbekannt'}, "
            f"nur ASCII {ks.isascii()}")
    tmp = a.local or tempfile.mkdtemp()
    quelle = []
    if not a.local: quelle = qfc_download(tmp)
    feats = []
    for f in sorted(glob.glob(os.path.join(tmp, "**", "*.gpkg"), recursive=True)):
        fl = lese_gpkg(f); log(f"  {os.path.basename(f)}: {len(fl)} Objekte"); feats += fl
    bad = [f for f in feats if not f["ok"]]
    if bad: log(f"  {len(bad)} Objekte liegen außerhalb des Reviers und werden als ungültig markiert")
    stand = datetime.now(timezone.utc).isoformat()

    aus = [f for f in feats if f["einr"] and f["fid"] in AUSBLENDEN]
    if aus: log(f"  {len(aus)} Punkte der Kanzel-Ebene ausgeblendet (abgebaut bzw. alte Doppelpunkte)")
    feats = [f for f in feats if not (f["einr"] and f["fid"] in AUSBLENDEN)]
    rows = [{"id": f"{norm(f['layer'])}-{f['fid']}", "ebene": f["layer"], "qf_fid": f["fid"], "name": f["name"],
             "props": f["props"], "geom": f["geom"], "lat": f["lat"], "lon": f["lon"], "gueltig": f["ok"],
             "aktualisiert": stand} for f in feats]
    if a.dry_run:
        json.dump({"stand": stand, "features": rows}, open(os.path.join(tmp, "_sync_dry_run.json"), "w"), ensure_ascii=False, indent=1)
        log(f"Dry-Run: {len(rows)} Objekte, Ausgabe in {tmp}/_sync_dry_run.json")
        abgleich_einrichtungen(feats, stand, dry=True, vorhanden=[])
        return

    # Karte
    sb("POST", "karte_features", rows, prefer="resolution=merge-duplicates,return=minimal")
    ids = {r["id"] for r in rows}
    alt = sb("GET", "karte_features?select=id") or []
    weg = [r["id"] for r in alt if r["id"] not in ids]
    for i in range(0, len(weg), 50):
        sb("DELETE", "karte_features?id=in.(" + ",".join(weg[i:i+50]) + ")")
    log(f"Karte: {len(rows)} Objekte geschrieben, {len(weg)} entfernt")

    # Einrichtungen
    vorhanden = sb("GET", "einrichtungen?select=id,name,typ,koordinaten,qf_fid,qf_name,qf_fehlt,zustand") or []
    abgleich_einrichtungen(feats, stand, dry=False, vorhanden=vorhanden)

    sb("POST", "karte_meta", [{"id": "stand", "stand": stand, "info": {"dateien": quelle, "objekte": len(rows), "ungueltig": len(bad)}}],
       prefer="resolution=merge-duplicates,return=minimal")
    log("Fertig.")

ZUSTAND_MAP = {"gut": "gut", "neu": "gut", "repariert": "gut", "mäßig": "prüfen", "maessig": "prüfen",
               "zu bauen": "prüfen", "defekt": "reparaturbedürftig", "kaputt": "reparaturbedürftig"}

# QField-Punkte der Kanzel-Ebene, die nicht als Einrichtung übernommen werden
# (alte Doppelpunkte aus früherem Import bzw. noch nicht zugeordnet). Auf der Karte bleiben sie sichtbar.
IGNORIEREN = {9, 10, 37, 38, 39,   # Dubletten (alte Punkte) zu 26, 25, 42, 24, 28
              23, 46}              # Südblick, Neue Kanzel bauen: Zuordnung offen

# QField-Punkte der Kanzel-Ebene, die weder auf der Karte noch als Einrichtung erscheinen
# (in QField noch vorhanden, im Revier aber abgebaut bzw. alte Doppelpunkte). Stand 07.12.2026.
AUSBLENDEN = {9, 10, 37, 38, 39,   # alte Doppelpunkte zu U-Wiese, Kleine Sule, Streberger, Brache, Rohrmoos
              24, 28, 40, 42}      # Rohrmosskanzel, Brache, Kappenzipfel Baumsitz, Strehberger: abgebaut

def abgleich_einrichtungen(feats, stand, dry, vorhanden):
    """Kanzel-Ebene mit der Tabelle einrichtungen abgleichen (nur gültige Punkte)."""
    kanzeln = [f for f in feats if f["einr"] and f["ok"] and f["fid"] not in IGNORIEREN | AUSBLENDEN]
    by_fid = {e["qf_fid"]: e for e in vorhanden if e.get("qf_fid")}
    by_name = {}
    for e in vorhanden:
        if e.get("qf_fid"): continue   # schon fest einem QField-Punkt zugeordnet
        by_name[norm(e["name"])] = e
        if e.get("qf_name"): by_name[norm(e["qf_name"])] = e
    upserts, gesehen = [], set()
    for f in kanzeln:
        if not f["name"]: continue
        e = by_fid.get(f["fid"]) or by_name.get(norm(f["name"]))
        if e and e["id"] in gesehen: e = None
        koord = f"{f['lat']:.5f}, {f['lon']:.5f}"
        qz = str(f["props"].get("Zustand") or "").strip().lower()
        row = {"koordinaten": koord, "qf_fid": f["fid"], "qf_name": f["name"], "qf_fehlt": False, "geaendert": stand}
        if e:
            row["id"] = e["id"]; gesehen.add(e["id"])
            if not e.get("typ"): row["typ"] = f["typ"]
        else:
            row["id"] = f"qf-{f['fid']}"; row["name"] = f["name"]; row["typ"] = f["typ"]; row["zustand"] = ZUSTAND_MAP.get(qz, "gut")
            row["lage"] = ""; row["bemerkung"] = "aus QField übernommen"; row["erstellt"] = stand
        upserts.append(row)
    fehlt = [e["id"] for e in vorhanden if e.get("qf_fid") and e["id"] not in gesehen and not e.get("qf_fehlt")]
    neu = [r["name"] for r in upserts if r["id"].startswith("qf-")]
    log(f"Einrichtungen: {len(upserts)} abgeglichen, {len(neu)} neu ({', '.join(neu[:10])}{'...' if len(neu) > 10 else ''}), {len(fehlt)} in QField nicht mehr vorhanden")
    if dry: return
    # Vorhandene Einrichtungen einzeln aktualisieren (Name, Zustand usw. aus der App bleiben erhalten),
    # neue in einem Schwung anlegen.
    for r in upserts:
        if r["id"].startswith("qf-") and r.get("name"): continue
        rid = r["id"]; daten = {k: v for k, v in r.items() if k != "id"}
        sb("PATCH", "einrichtungen?id=eq." + urllib.parse.quote(rid, safe=""), daten, prefer="return=minimal")
    neue = [r for r in upserts if r["id"].startswith("qf-") and r.get("name")]
    if neue: sb("POST", "einrichtungen", neue, prefer="resolution=merge-duplicates,return=minimal")
    for i in range(0, len(fehlt), 50):
        sb("PATCH", "einrichtungen?id=in.(" + ",".join(urllib.parse.quote(x, safe="") for x in fehlt[i:i+50]) + ")", {"qf_fehlt": True, "geaendert": stand})

if __name__ == "__main__":
    main()
