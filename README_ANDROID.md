# ÉTERIA — Empaquetado para Android (Capacitor)

Proyecto 100 % offline: todo el arte y el audio se generan por código; `dist/index.html` es un único archivo.

## Pasos
```bash
npm install
npm run build                       # genera dist/index.html
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android                 # usa capacitor.config.json (webDir = dist)
npx cap sync android
npx cap open android                # Android Studio → Build > Generate Signed Bundle (AAB)
```

## Orientación vertical bloqueada
En `android/app/src/main/AndroidManifest.xml`, dentro de `<activity ...>` añade:
```xml
android:screenOrientation="portrait"
```
(Además la web intenta `screen.orientation.lock('portrait')` y muestra un aviso si se gira.)

## Recomendado
- `minSdkVersion 24`, `targetSdkVersion` el exigido por Google Play.
- Sin permisos adicionales (no hay red). Sección "Seguridad de los datos": *No se recopilan datos*.
- Icono/splash: `npx @capacitor/assets generate` con un PNG propio.
- Antes de publicar: búsqueda de marcas del nombre "ÉTERIA" y de los nombres de criaturas.

## Estructura del código del juego (`src/game/`)
engine · renderer · sprites · tiles · audio · monsters · items · battle · overworld · menus · save · lore · maps_act1 · main
Para nuevos actos: crear `maps_act2.js` (mismo formato que `maps_act1.js`), registrar sus mapas en `overworld.js` (objeto MAPS) y añadir especies en `monsters.js`.
