# Hinweise für die Arbeit an Formsache

Diese Regeln gelten für alle, die an dieser App weiterbauen – auch für andere Claude-Chats.

## Aufbau
- `index.html` enthält nur Markup und CSS. **Das JavaScript liegt in `app.js`.**
- `sw.js` ist der Offline-Speicher. `index.html` und `app.js` kommen immer zuerst aus dem Netz. Bei Änderungen an anderen Dateien (Bilder, `foods.json`, `zxing.min.js` …) die Cache-Version `fitness-vN` erhöhen.
- `supabase/schema.sql` richtet den Freunde-Server ein. Die Tabellen sind gesperrt, Zugriff nur über die `fs_*`-Funktionen.

## Sicherheitsrichtlinie (Content-Security-Policy)
`index.html` hat im `<head>` eine Content-Security-Policy. Deshalb:
- **Keine Inline-Skripte** (`<script>…</script>`) und **keine `on…="…"`-Attribute** (`onclick` usw.). Code gehört nach `app.js`, Ereignisse per `addEventListener`.
- Kein `eval`, kein `new Function`, kein `setTimeout('…')` mit Text.
- **Neue externe Adressen** (fetch-Ziele, Bilder, Schriften) müssen in der CSP ergänzt werden, sonst blockiert der Browser sie (`connect-src`, `img-src`, `font-src`).
- Alles, was per `innerHTML` eingefügt wird, mit `esc()` absichern (Zahlen über `N()`/`f()`).

## KI-Foto (eigene KI)
- Anbieter: Claude (direkt, Header `anthropic-dangerous-direct-browser-access`), OpenRouter (direkt) oder „über meine KI-App“ (Antwort einfügen). OpenAI direkt geht nicht (kein CORS).
- Schlüssel liegt nur in `localStorage` unter `formsache-ai`. **Nie ins Backup, nie an Supabase, nie in Logs.**

## Daten
- App-Daten: `localStorage` `fitlite-v1`. Freunde-Anmeldung: `formsache-friends` (ist im Backup enthalten).
- Nach jeder Änderung an `app.js` in `index.html` den Wert hinter `app.js?v=` ändern (z. B. die ersten 8 Zeichen des SHA-256 von `app.js`), damit Browser nicht eine alte `app.js` mit neuer `index.html` mischen.
- Texte aus Speicher, Backup, Freunde-Server, Open Food Facts oder KI-Antworten **auch in Attributen** (`data-tip`, `title`, `style`) nur über `esc()` einsetzen.
- Schrift Manrope liegt lokal in `fonts/` (keine Google-Server). Kontrast: Text auf farbigen Flächen über `onC()` wählen, nicht fest `#fff`.
