# Guía: cómo llegar a una página web inmersiva y profesional

Resumen de lo conversado, pensado para quien empieza en programación y GitHub.
Regla del proyecto: **todo gratis y lo más automático posible**.

## 1. La referencia (el video)
Web de "Igloo Inc.": una escena 3D (iglú, cristal de hielo, anillos, partículas) por la que la cámara
viaja a medida que haces scroll. Elementos que le dan el aspecto profesional:

| Elemento | Qué es | Cómo lo hacemos aquí |
|---|---|---|
| Escena 3D en el navegador | WebGL | **Three.js** |
| Viaje de cámara con scroll | La posición de scroll (0 a 1) mueve la cámara por una curva | `CatmullRomCurve3` + scroll suavizado |
| Niebla y atmósfera | Niebla exponencial, color de fondo = color de niebla | `FogExp2` |
| Brillo (bloom) | Post-procesado | `UnrealBloomPass` |
| Bordes de colores (arcoíris) | Aberración cromática, más fuerte al scrollear rápido | Shader propio (`ShaderPass`) |
| Grano y viñeta | Textura de cine | Mismo shader |
| Tipografía "técnica" | Textos pequeños tipo HUD, mayúsculas, monoespaciada | CSS |
| Modelos detallados (iglú, rocas) | Se modelan en Blender y se exportan `.glb` | Pendiente (ver "Siguientes pasos") |

## 2. Herramientas (todas gratuitas)
- **Three.js**: dibuja el 3D. 
- **Blender**: para modelar objetos propios y exportarlos en `.glb`.
- **GSAP / Theatre.js** (opcional): para coreografías de animación más complejas.
- **esbuild**: junta Three.js en un solo archivo local. Necesario porque este sitio tiene una
  política de seguridad (CSP) que **no permite cargar código de CDNs externos**.
- **GitHub Pages**: publicación gratuita.

## 3. Ruta de aprendizaje (orden recomendado)
1. Un cubo que gira con el scroll.
2. Escena con luz, suelo y niebla.
3. Cámara que recorre una ruta (lo que hay en `_borradores/inmersivo.html`).
4. Efectos de post-procesado (bloom, aberración, grano).
5. Modelos propios desde Blender (`.glb`) en lugar de formas básicas.
6. Optimización y pruebas en celular.
7. Publicar.

## 4. Lista de verificación "nivel profesional"
**Rendimiento**
- Probar en un celular real; objetivo: 30 fps o más.
- Limitar `devicePixelRatio` (ya se hace: máx. 1,5 en móvil, 2 en escritorio).
- Menos partículas y geometría en móvil (ya se hace).
- Modelos `.glb` bajo ~2 MB cada uno; texturas comprimidas.
- Pantalla de carga con barra de progreso cuando haya modelos pesados.

**Accesibilidad (importante para AdSense y para el público)**
- Textos como HTML real encima del 3D (no dentro del canvas): ya es así.
- Respetar `prefers-reduced-motion`: ya se hace (sin rotaciones ni aberración).
- Alternativa si no hay WebGL: ya existe un aviso con enlace al sitio normal.
- Foco visible y enlace "saltar al contenido": incluidos.

**SEO**
- El 3D **no reemplaza** el contenido: el valor para buscadores y AdSense está en las guías escritas.
  Por eso `_borradores/inmersivo.html` está en `noindex` y es una **puerta de entrada de marca**, no el sitio.
- Mantener las páginas de contenido rápidas y simples.

**Seguridad y privacidad (ya aplicado en el sitio)**
- CSP estricta: `script-src 'self'`. Nada de scripts ni estilos en línea.
- Sin fuentes ni librerías de terceros: todo local.

## 5. Honestidad sobre el nivel
La web del video es trabajo de un estudio especializado, con meses de pulido y modelos hechos a mano.
Una versión con 3 o 4 escenas, estilo propio y buena atmósfera **sí es alcanzable** y se ve profesional.
Lo que más sube la calidad percibida, en orden: dirección de arte (paleta y coherencia) > modelos propios >
movimiento suave > efectos.

## 6. Qué contiene la prueba (`_borradores/inmersivo.html`)
- Terreno nevado con montañas, astrolabio de anillos con luz interior, pedestal, cristales de hielo y nieve.
- 4 capítulos de texto que aparecen de a uno según el scroll.
- Todo procedural: **no usa modelos ni imágenes externas**.

### Cómo recompilar si cambias la escena (opcional, requiere Node.js)
```
cd _herramientas/3d
npm install
npm run build
```
Genera `js/inmersivo.js`. Si no tocas la escena, no necesitas hacer nada.

## 7. Siguientes pasos sugeridos
1. Ver la prueba en tu celular y decidir la dirección de arte (¿hielo? ¿montañas de Quebec? ¿cielo estrellado?).
2. Aprender lo básico de Blender y reemplazar el astrolabio por un modelo propio.
3. Sonido ambiente opcional (apagado por defecto, como en el video).
4. Decidir si la prueba pasa a ser la portada o una página aparte enlazada desde la portada.
