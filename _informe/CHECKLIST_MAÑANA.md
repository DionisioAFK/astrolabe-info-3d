# Checklist para mañana (paso a paso)

Nada se publica hasta el paso 6. Ve con calma.

1. **Lee** `_informe/INFORME.md` y `_informe/PREGUNTAS.md`.
2. **Mira los cambios en GitHub**: entra al repo `DionisioAFK/astrolabe-info`, pestaña *Pull requests* → *New pull request* → base `main`, compare `diseno-3d` (esta rama ya incluye todo lo de `mejoras-nocturnas` más el diseño nuevo). Revisa la lista de archivos (no hace falta entender el código; fíjate que no haya nada raro como claves o contraseñas).
3. **Mira el diseño**: descomprime el ZIP que te envié en el chat y abre `index.html`, o usa la vista previa del chat. Prueba el botón del sol (tema claro/oscuro y movimiento reducido), el cubo y el juego. Si algo no te gusta, dime antes de publicar.
   **Pruébalo localmente (opcional)**: descarga el repo, abre `index.html` en tu navegador y navega por las páginas.
4. **Completa los [PENDIENTE]** en `contacto.html`, `privacidad.html`, `quienes-somos.html` (correo, editor, responsable de privacidad).
5. **Ejecuta el verificador** en una terminal dentro de la carpeta del proyecto:
   `python3 _herramientas/verificar.py --publicar --externos`
   Debe decir 0 errores.
6. **Publica**: en el Pull request pulsa *Merge pull request*. GitHub Pages actualiza el sitio en 1–3 minutos. Abre el sitio y recorre cada página.
7. **Borradores**: revisa la lista "Por verificar" de cada uno con las fuentes oficiales; luego muévelo de `_borradores/` a `guias/`, quita `noindex` y el banner BORRADOR, agrégalo a `sitemap.xml`, `index.html` y `novedades.json`.
8. **Antes de AdSense**:
   - Decide el dominio (PREGUNTAS 1) y, si cambia, ejecuta `python3 _herramientas/cambiar-dominio.py https://tudominio --aplicar`.
   - Asegura que haya varias guías propias, originales y útiles publicadas (idealmente 15–20 o más).
   - Verifica que Privacidad, Contacto y Quiénes somos estén completas.
9. **Solicita AdSense** en adsense.google.com con tu dominio. Cuando te den tu número `pub-…`, crea `ads.txt` en la raíz usando `_herramientas/ads.txt.ejemplo`.
10. **Cuando aprueben**: actualiza la CSP para permitir los scripts de Google y activa el mensaje de consentimiento. Pídeme que lo haga y lo probamos antes.
11. **Si algo sale mal**: en GitHub, abre el PR fusionado y pulsa *Revert*; el sitio vuelve a como estaba.

## Seguridad de tu cuenta de GitHub (una sola vez, gratis)
1. Activa la verificación en dos pasos en GitHub (Settings → Password and authentication). Es lo que más protege tu sitio.
2. En el repo: Settings → Pages → marca «Enforce HTTPS».
3. En el repo: Settings → Branches → agrega una regla para `main` que exija un Pull request antes de fusionar. Así nada llega al sitio sin que lo revises.
4. En Settings → Code security, activa las alertas gratuitas de secretos (secret scanning) si te las ofrece.
5. No pongas contraseñas ni claves dentro del repositorio; este sitio no las necesita.

## Cuando quieras publicar un borrador
1. Revisa su lista «Por verificar» con las fuentes oficiales.
2. En una terminal dentro de la carpeta: `python3 _herramientas/publicar-borrador.py nombre-del-borrador` (simulación). Si todo se ve bien, repite con `--ya-verifique`.
3. Enlázalo desde `index.html`, donde hoy dice «En preparación», y corre `python3 _herramientas/verificar.py --publicar`.
