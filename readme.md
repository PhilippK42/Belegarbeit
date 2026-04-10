# Beleg: Webbasiertes Lernprogramm (PWA Quiz App)

Ein interaktives, webbasiertes Lernprogramm, entwickelt als Progressive Web App (PWA) zur Wissensüberprüfung. Das Projekt nutzt eine saubere Model-View-Presenter (MVP) Architektur und kommt vollständig ohne externe Frontend-Frameworks (wie Bootstrap oder jQuery) aus.

**Entwickelt von:** Philipp Kuskov
**Getesteter Browser:** Firefox (Version 149.0.2)

## Erfüllte Anforderungen (Pflichtteil)
- **PWA-Technologie:** Implementierung von `manifest.json` und `service-worker.js` für Offline-Funktionalität und Caching.
- **Architektur:** Strikte Trennung von Daten, Logik und UI durch das MVP-Pattern in Vanilla JavaScript (ES6, Strict Mode).
- **Responsive Design:** Anpassung an Desktop, Tablet und Smartphone via CSS Media Queries (Flexbox).
- **Kategorien & JSON:** Dynamisches Laden der Fragen aus einer lokalen `questions.json`.
- **Externe Bibliotheken:** - `KaTeX` für das Rendern von Mathematikaufgaben.
  - `VexFlow` für das Zeichnen von Notenblättern.
- **REST-API & Ajax:** Abrufen von Fragen von einem externen Server. Zur Umgehung von CORS-Einschränkungen wurde ein lokaler PHP-Proxy (`proxy.php`) mit cURL implementiert.
- **UI/UX:** Progressbar für den Lernfortschritt, zufällige Verwürfelung der Antworten und eine detaillierte Endstatistik.

## Optionale Erweiterungen
- **Datenspeicherung auf dem Server:** Implementierung von `highscore.php` zur Speicherung der Rekorde in einer **SQLite-Datenbank** (`scores.db`).
- **Weitere UX-Features:** Integration eines Dark Modes (Speicherung via `localStorage`), eines Timers pro Frage (15 Sekunden) und eines intelligenten Systems zur Fehlerwiederholung am Ende des Quiz.

## Installation & Start
Da das Projekt PHP-Skripte (Proxy und Datenbank) verwendet, muss es auf einem lokalen Server ausgeführt werden.
1. Den gesamten Projektordner in das `htdocs`-Verzeichnis von XAMPP/MAMP kopieren.
2. Apache-Server starten.
3. Im Browser `http://localhost/dein-ordner-name/index.html` aufrufen.
*(Hinweis: Für den Test der Offline-Fähigkeit in den DevTools den Service Worker aktualisieren oder den Cache leeren).*

## Erklärung zur Nutzung von KI-Tools
Gemäß den Anforderungen des Belegs dokumentiere ich hiermit die Nutzung von KI-Assistenten (ChatGPT/Gemini) während der Entwicklung. 
Die KI wurde primär als interaktives Nachschlagewerk und zur Beratung bei der Konzeption der MVP-Softwarearchitektur genutzt und Codeprüfung und Fehlerkennung. Code-Snippets wurden nicht blind kopiert, sondern analysiert, an die spezifischen Anforderungen des Projekts angepasst und in die eigene Logik integriert. Der gesamte Quellcode wird von mir vollständig verstanden und kann im Detail erklärt werden.
