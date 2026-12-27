# Contact Deck

[English](README.md)

Ein lokales, visuelles QR-Kartenetui. Statt bei jedem Kontakt dieselben Daten preiszugeben, lässt sich gezielt eine Telefonnummer, ein Messenger-Link, eine Website oder eine ausgewählte vCard vorzeigen. Die vollständige Karte kann optional ein kleines, lokal verarbeitetes Kontaktfoto enthalten.

**Live:** https://contactdeck.labs.est-in.eu/
**Standalone:** https://contactdeck.labs.est-in.eu/Contact-Deck.html

## Nutzen
- Vollständig Deutsch und Englisch, automatisch anhand der Gerätesprache; jederzeit lokal umschaltbar. Nur eine PWA-Installation.
- Installierbare PWA (HTTPS) mit Cache-first-Service-Worker und lokaler Speicherung; keine Datenbank, kein Konto, keine Analyse.
- Offline-HTML als leeres oder personalisiertes Etui. Die App teilen: QR enthält nur die öffentliche App-Adresse, nie persönliche Daten.
- QR- oder vCard-Modus, Swipe, QR-Vollansicht und Export als PNG. Spezieller Sperrbildschirm „Handy gefunden?“ mit alternativer Kontaktmöglichkeit.
- Manuelle Aktualisierung im Info-Menü. Nach der initialen Installation liefert der Service Worker die Oberfläche aus dem Cache; der Browser kann eigene Update-Prüfungen durchführen. Wenn Website-Daten entfernt werden, kann der Offline-Cache und die persönliche Konfiguration verloren gehen.

## Entwicklung / Self-hosting

Node.js 22+; keine npm-Abhängigkeiten.

```sh
npm run verify
python3 -m http.server 8080 --directory dist
```

Für eine andere Domain beim Build `CONTACT_DECK_URL=https://example.org/contact-deck/ npm run build` setzen. Der Browser darf auf localhost installieren, produktiv muss HTTPS vorhanden sein. `dist/` kann bei beliebigem statischen Hosting bereitgestellt werden. Cloudflare Pages: Direct Upload des Verzeichnisses ohne Functions, keine Kontaktdaten in statischen Dateien. `sw.js` bei Auslieferung nicht langfristig zwischenspeichern, damit eine neue Version überprüfbar bleibt. Bei Änderungen Version in `package.json` erhöhen, Tests durchführen, neues Dist bauen, veröffentlichen. Digitales Etui und Foto sind rein lokal; der Host kann übliche Zugriffs- und HTTP-Protokolldaten sehen. Links werden in QR-Codes nur als Text kodiert. Empfänger entscheiden selbst, ob sie den Link öffnen.

Die verwendete QR-Code-Bibliothek von Project Nayuki ist MIT-lizenziert (Lizenz im Quelltext). Das Projekt enthält keine persönlichen Kontaktdaten. Projektlizenz: [MIT](LICENSE). Der öffentliche Quellcode wird EU-first über OpenCommit geführt; GitHub und das selbst gehostete GitLab dienen als Spiegel beziehungsweise intern als Build-/Deployment-System. Ein Pages-Deployment ist eine zusätzliche PWA-Instanz mit eigenem Speicher. Persönliche Etuis zwischen verschiedenen Adressen über den HTML-Export/-Import übertragen.

Browser-Abnahme: optional Playwright und Chrome bereitstellen (`PLAYWRIGHT_MODULE` und `CHROME`), dann `node tests/browser.cjs`. QR-Bilder können mit Pillow/libzbar und `python3 tests/decode.py` unabhängig zurückgelesen werden. Testdaten sind künstlich.

## Veröffentlichungsprinzip

OpenCommit ist die öffentliche Quelle. Eine zusätzliche Pages-Auslieferung kann aus dem identischen `dist/` erfolgen, ohne externe Laufzeit-Abhängigkeiten. Auf einem Pages-Host mit Unterverzeichnis sind Manifest, Service Worker und Speicher auf dieses Unterverzeichnis begrenzt. Bei GitHub Pages ein statisches Build auf einen separaten `gh-pages`-Branch legen, eine leere `.nojekyll` beifügen, Publishing source auf diesen Branch setzen. Der App-QR zeigt standardmäßig zur EU-gehosteten App; `CONTACT_DECK_URL` kann für einen eigenen Host geändert werden.

GitHub ist ein Spiegel, keine zweite Entwicklungsquelle. Änderungen zuerst in der öffentlichen EU-Quelle pflegen und dann die geprüften Branches/Tags in die Spiegel übernehmen.
