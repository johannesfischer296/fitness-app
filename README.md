# Formsache

Schlichte Fitness-App für das iPhone: Kalorien und Makros, Training mit Körperfigur, Gewicht und Körperwerte.
Läuft im Browser, ohne Konto. Alle Daten bleiben auf dem Gerät.
Ausnahme: Wer im Reiter „Freunde“ mitmacht, teilt seine Wochenübersicht (Punkte, Tageskalorien, Trainings-Zusammenfassung) mit bestätigten Freunden über einen Supabase-Server. Die Datenbank wird einmalig mit [`supabase/schema.sql`](supabase/schema.sql) eingerichtet.

**Installieren:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

https://johannesfischer296.github.io/fitness-app/

Nährwerte von Produkten: [Open Food Facts](https://world.openfoodfacts.org) (ODbL), ohne Gewähr.

**KI-Foto:** Unter Essen → „Foto (KI)“ schätzt eine KI aus einem Foto Lebensmittel, Mengen und Nährwerte. Jede Person nutzt dafür ihre eigene KI: einen eigenen API-Schlüssel (Claude oder OpenRouter), der nur auf dem Gerät bleibt, oder ohne Schlüssel über die eigene KI-App (Antwort einfügen).

**Für Entwickler:** Das JavaScript liegt in `app.js`, `index.html` hat eine Content-Security-Policy. Regeln siehe [`CLAUDE.md`](CLAUDE.md).

Schrift: Manrope (SIL Open Font License, siehe [`fonts/OFL.txt`](fonts/OFL.txt)), liegt im Repository – es werden keine Google-Server angefragt.
