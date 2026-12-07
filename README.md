# Revier Forst 3

Web-App für das Gemeinschaftsjagdrevier Forst III: Streckenliste, Wildbretverkauf, To-dos und Abschussplan Rehwild.
Läuft im Browser und auf dem iPhone (Safari, „Zum Home-Bildschirm“). Daten liegen in einer Supabase-Datenbank.

## Rechte

| Bereich | Mitjäger | Jagdpächter (Admin) |
|---|---|---|
| Streckenliste, To-dos | ansehen und bearbeiten | alles |
| Übersicht, Abschussplan, Revierdaten | ansehen | alles |
| Verkauf | nicht sichtbar | alles |
| Mitglieder, Datensicherung | nicht sichtbar | alles |

Die Rechte setzt die Datenbank durch (Row Level Security in `supabase/schema.sql`), nicht nur die Oberfläche.

## Einrichtung

1. **Supabase-Projekt anlegen** auf supabase.com, Region Frankfurt (Central EU).
2. **Schema einspielen:** Inhalt von `supabase/schema.sql` im SQL Editor ausführen.
3. **Registrierung abschalten:** Unter Authentication die Option „Allow new users to sign up“ ausschalten. Zugänge legt nur der Admin an.
4. **Eigenen Zugang anlegen:** Authentication, Users, „Add user“, „Create new user“. E-Mail und Passwort eintragen, „Auto Confirm User“ anhaken.
5. **Daten übernehmen:** `daten_import.sql` (separat erhalten, nicht im Repository) im SQL Editor ausführen. Die Kontrollabfrage am Ende muss deinen Zugang mit `admin` zeigen.
6. **Zugangsdaten eintragen:** Project URL und Publishable Key in `config.js` eintragen.
7. **GitHub Pages einschalten:** Settings, Pages, Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`.

## Mitjäger hinzufügen

Im Supabase-Dashboard unter Authentication, Users einen neuen Benutzer mit E-Mail und Startpasswort anlegen („Auto Confirm User“ anhaken).
Er erscheint in der App unter Verwaltung als gesperrt. Dort Namen eintragen und „Zugang aktiv“ anhaken.
Das Passwort kann jeder danach selbst unter „Konto“ ändern. Vergessene Passwörter setzt der Admin im Supabase-Dashboard neu.

## Betrieb

- `.github/workflows/keepalive.yml` hält das kostenlose Supabase-Projekt aktiv.
- Im kostenlosen Tarif gibt es keine automatischen Backups. In der App unter Verwaltung regelmäßig „Alle Daten sichern“ nutzen.
