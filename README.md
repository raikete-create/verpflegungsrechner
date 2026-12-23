# Triathlon-Verpflegungsrechner 2.1

## Kostenlos bereitstellen (GitHub Pages)
1. ZIP entpacken. Auf github.com anmelden oder ein kostenloses Konto erstellen.
2. Unter https://github.com/new ein neues **öffentliches** Repository, z.B. `verpflegungsrechner`, erstellen. Kein kostenpflichtiges Upgrade nötig.
3. Im neuen Repository „uploading an existing file“ bzw. Add file → Upload files öffnen. Alle Dateien aus diesem Ordner (nicht den übergeordneten Ordner oder das ZIP) hochladen, inklusive index.html, manifest.webmanifest, sw.js und drei PNGs. .nojekyll ist optional.
4. Commit changes auswählen. Unter Settings → Pages → Build and deployment „Deploy from a branch“ wählen. Branch main und Ordner / (root) wählen, Save.
5. Die in Settings → Pages angezeigte HTTPS-Adresse nach erfolgreicher Veröffentlichung öffnen. Auf iPhone in Safari: Teilen → Zum Home-Bildschirm hinzufügen → Als Web-App öffnen → Hinzufügen.
6. Einmal online aufrufen und warten, bis „Offline bereit“ erscheint. Eingaben bleiben im lokalen Browser-Speicher; die installierte Web-App kann einen separaten Speicher haben. Keine Eingaben werden an den Server gesendet. Beim Löschen der Browserdaten gehen gespeicherte Werte verloren.

Der Programmcode ist öffentlich sichtbar; im Repository sind keine persönlichen Trainingsdaten enthalten. Das lokale Beispiel nutzt 75 kg. Individuelles Körpergewicht und Schweißmessungen nur im Rechner eingeben. Die App speichert diese lokal.

## Weiterentwicklung
Index, Manifest, Bilder und Service Worker gemeinsam aktualisieren. Bei jeder Veröffentlichung Cache-Konstante in sw.js hochzählen, damit veraltete Dateien ersetzt werden. Die App ist eine statische Web-App ohne Konto, Backend oder Datenübertragung der Eingaben. Die Ampeln sind keine medizinischen Freigaben.
