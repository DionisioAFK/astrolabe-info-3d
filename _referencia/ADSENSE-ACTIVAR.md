# Cómo activar Google AdSense en el recorrido 3D

En `inmersivo.html` hay **4 espacios reservados** (una sección "Un respiro" por tema: inmigración, Quebec, dinero y aprende), con tamaño fijo para que
la página no "salte" al cargar el anuncio. Hoy muestran un recuadro punteado: **no se carga ningún
anuncio todavía** (el sitio no envía datos a Google).

## Por qué no está activado ya
1. Faltan tus datos de AdSense (ID de editor `ca-pub-…` y los ID de cada bloque).
2. La política de seguridad (CSP) del sitio bloquea scripts externos a propósito. Hay que ampliarla
   **solo cuando decidas activar los anuncios**.
3. En Quebec (Ley 25) hace falta **aviso de cookies y consentimiento** antes de cargar publicidad
   personalizada. Las páginas legales actuales son una base, no asesoría legal.
4. Antes, cierra los campos `[PENDIENTE]` de Contacto, Privacidad y Quiénes somos.
5. AdSense pide contenido propio suficiente; este recorrido es una puerta de entrada, el valor está en las guías.

## Pasos (cuando estés listo)
1. En `inmersivo.html`, dentro de cada `<div class="ad" data-ad-slot="PENDIENTE-1 … PENDIENTE-4">`, reemplaza el
   `<div class="ad-caja">…</div>` por el bloque que te entrega AdSense (`<ins class="adsbygoogle" …>`).
2. Agrega, antes de `js/inmersivo.js`, el script de AdSense. Como la CSP no permite scripts en línea,
   la llamada `(adsbygoogle = window.adsbygoogle || []).push({})` va en un archivo propio (`js/ads.js`).
3. Amplía la CSP **solo en esta página** (meta `Content-Security-Policy`) con los dominios de Google:
   `script-src` (pagead2.googlesyndication.com, googleads.g.doubleclick.net),
   `frame-src` (googleads.g.doubleclick.net, tpc.googlesyndication.com),
   `img-src` y `connect-src` (https:). Confirma la lista vigente en la ayuda de AdSense.
4. Añade el aviso de consentimiento y no cargues el script hasta que el visitante acepte.
5. Quita el texto "Espacio reservado · Google AdSense".

## Diseño pensado para no ensuciar la imagen
- Solo 2 anuncios, dentro de pausas con la cámara viajando entre escenas; nunca sobre las escenas ni los paneles de contenido.
- Etiqueta "Publicidad" visible y tamaño rectangular estándar (336 × 280).
- Dentro de un panel de vidrio con el mismo estilo que el resto.
