# Informe de la noche — Astrolabe Info

Rama de trabajo: `mejoras-nocturnas`. **No se tocó `main`**: nada de esto está publicado todavía.

## Resumen en una frase
El sitio ahora tiene la base técnica, legal y de seguridad que AdSense y los buscadores esperan, y hay 3 guías nuevas en borrador listas para que las revises. No se publicó nada solo.

## Qué se hizo
1. **Privacidad y seguridad**
   - Se quitó Google Fonts; las tipografías ahora están dentro del sitio (licencia libre SIL OFL). Ya no se envían datos de tus visitantes a Google solo por abrir una página.
   - Política de seguridad de contenido (CSP) estricta en todas las páginas: ningún script ni estilo en línea, solo archivos propios.
   - Se movió todo el JavaScript a archivos (`js/`), se agregaron `referrer` restrictivo y `noopener` en enlaces externos.
2. **Páginas que AdSense pide**: Quiénes somos, Contacto, Privacidad, Aviso legal, Mapa del sitio, página 404, `robots.txt`, `sitemap.xml` (9 URLs) y favicon.
3. **SEO**: título, descripción, canonical, Open Graph/Twitter y datos estructurados (JSON-LD) en cada página; descripciones acortadas al largo recomendado.
4. **Accesibilidad**: enlace "saltar al contenido", zonas (landmarks), orden de títulos, contraste en modo claro y oscuro. Resultado de axe-core: **0 violaciones**.
5. **Corrección de contenido**: el texto sobre aumento de alquiler en la guía "primer mes" estaba incompleto; ahora explica las tres opciones del inquilino, que el silencio cuenta como aceptación y que el TAL fija el aumento si lo rechazas.
6. **Borradores nuevos** (en `_borradores/`, no se publican, marcados BORRADOR y noindex, con lista "Por verificar"):
   - Cursos de francés gratis en Quebec
   - Cómo responder a un aumento de arriendo
   - Historial de crédito en Canadá desde cero
7. **Herramientas** (`_herramientas/`): `verificar.py` (revisa enlaces, metadatos, sitemap, borradores) y `cambiar-dominio.py` (cambia la URL base si compras un dominio).

## Qué se probó y resultado
| Prueba | Resultado |
|---|---|
| `verificar.py` | 0 errores, 4 avisos (campos [PENDIENTE] y un título largo en borrador) |
| Navegador Chrome (Playwright) a 390, 768 y 1280 px, claro y oscuro | Sin errores de consola, sin bloqueos de CSP, sin desbordes horizontales, sin peticiones a sitios externos |
| axe-core (WCAG 2/2.1 A y AA) | 0 violaciones |
| Datos verificados contra fuentes oficiales | Express Entry (3 nov 2026: puntos por experiencia canadiense, sin LMIA), TAL (3,1 % base; 4,5 % en 2025), RAMQ (espera de hasta 3 meses) coinciden |

## Confianza y límites (sin exagerar)
- **No puedo garantizar que sea "perfecto" ni "sin errores".** Confianza alta en lo técnico (probado); confianza media en el contenido, porque las leyes cambian.
- **No pude verificar** los enlaces externos en masa (mi entorno bloquea sitios no autorizados); se revisaron a mano solo algunos. Ejecuta `python3 _herramientas/verificar.py --publicar --externos` en tu computador.
- **No pude verificar** si AdSense acepta un sitio en `github.io`. Mi lectura es que no es seguro; ver PREGUNTAS.md.
- La conformidad con la Ley 25 de Quebec y la redacción legal **necesitan revisión profesional**; las páginas legales son una base razonable, no asesoría legal.
- Los borradores citan fuentes oficiales pero cada punto de su lista "Por verificar" debe revisarse antes de publicar.
- No pude controlar la app de escritorio de Claude; no afectó el trabajo.

## Pendiente
- Completar los campos [PENDIENTE] (correo de contacto, nombre del editor, responsable de privacidad).
- Decidir dominio propio y mensaje de consentimiento (ver PREGUNTAS.md).
- Verificar y publicar los borradores.
- Cuando se agregue AdSense, ajustar la CSP (hoy bloquearía los anuncios, a propósito).

## Errores que aparecieron y cómo se resolvieron
Formulario con evento en línea bloqueado por CSP (se movió a JS); contraste insuficiente en etiquetas y botones en modo oscuro (colores corregidos); tabla cortada en móvil (diseño apilado); fuentes en conflicto sobre el 5 % de mejoras en alquiler (texto suavizado y marcado para verificar).

## Añadido después (rama `diseno-3d`, incluye todo lo anterior)
- Diseño con color y movimiento 3D, paisaje grande ilustrado, cubo 3D de temas, juego «¿Mito o realidad?» y paisajes de fondo que cambian por sección (tarjetas limpias para leer bien).
- Botón del sol para elegir tema claro/oscuro/automático y movimiento reducido (pensado para personas sensibles a la luz). La política de privacidad ya lo menciona.
- Borradores actualizados con verificación contra fuentes oficiales (TAL, quebec.ca, FCAC), el 7 de diciembre de 2026. Siguen siendo borradores: revisa la lista «Por verificar» de cada uno antes de publicar.
- Revisión semanal gratuita programada (domingos, 8:07 p. m., hora de Montréal): solo lee, no cambia nada.
- Pendiente: Graphify solo tiene indexado otro repositorio (`prueba-graphify`); para usarlo con este sitio hay que conectar y activar `astrolabe-info` desde su configuración.

## Auditoría final (7 de diciembre de 2026, noche)
**Resultados**: 36 combinaciones de página/tamaño/tema sin errores; axe-core 0 violaciones; sin JavaScript el contenido se lee; a 320 px no hay desbordes (se corrigió el menú de las páginas internas); el teclado muestra el foco en todo y el primer foco es «Saltar al contenido»; una página inexistente devuelve 404; la CSP bloquea de verdad una petición externa de prueba. Los datos de Express Entry (3 de nov. de 2026, 150/140, sin LMIA) se volvieron a confirmar en la página oficial de IRCC.
**Añadido**: imagen para compartir en redes (`og-image.png`), `SECURITY.md`, revisión automática gratuita en GitHub (`.github/workflows/revision.yml`: corre el verificador en cada cambio y cada lunes) y la herramienta `_herramientas/publicar-borrador.py`, que pasa un borrador a `guias/` y lo agrega al mapa, al sitemap y a las novedades.
**Lo único que bloquea publicar** (`verificar.py --publicar` lo marca como error): los campos [PENDIENTE] de contacto, privacidad y quiénes somos.
**Limitaciones que sigo sin poder resolver**:
- GitHub Pages no permite poner cabeceras de seguridad (por ejemplo contra clickjacking); la CSP por meta cubre el resto. Un dominio con Cloudflare gratuito permitiría añadirlas.
- No pude revisar los 19 enlaces externos en masa desde mi entorno; confirmé a mano los más importantes. La revisión automática de los lunes no los comprueba tampoco: hazlo con `python3 _herramientas/verificar.py --publicar --externos` en tu computador.
- Para AdSense hoy hay pocas páginas de contenido propio (2 guías y 1 página de ayuda, más 3 borradores). Es el mayor riesgo de rechazo, más que lo técnico.
