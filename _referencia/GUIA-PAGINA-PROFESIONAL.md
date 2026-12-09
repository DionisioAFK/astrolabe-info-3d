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
3. Cámara que recorre una ruta (lo que hay en `inmersivo.html`).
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
  Por eso `inmersivo.html` es una **puerta de entrada de marca**, no el sitio.
- Mantener las páginas de contenido rápidas y simples.

**Seguridad y privacidad (ya aplicado en el sitio)**
- CSP estricta: `script-src 'self'`. Nada de scripts ni estilos en línea.
- Sin fuentes ni librerías de terceros: todo local.

## 5. Honestidad sobre el nivel
La web del video es trabajo de un estudio especializado, con meses de pulido y modelos hechos a mano.
Una versión con 3 o 4 escenas, estilo propio y buena atmósfera **sí es alcanzable** y se ve profesional.
Lo que más sube la calidad percibida, en orden: dirección de arte (paleta y coherencia) > modelos propios >
movimiento suave > efectos.

## 6. Qué contiene el recorrido 3D (`inmersivo.html`)
Seis escenas con significado, unidas por una cámara que viaja con el scroll:

| Sección | Escena 3D | Qué significa |
|---|---|---|
| Portada | Astrolabio sobre pedestal, aguja roja del logo | La marca: una brújula |
| Inmigración | Puerta con portal de luz, 4 marcadores, avión de papel | Los 4 pasos hacia la llegada |
| Vivir en Quebec | Pueblo con casas, iglesia, farolas y lago helado | El primer mes en Quebec |
| Pausa 1 | Plano viajero entre escenas + espacio de publicidad | Respiro |
| Dinero y vivienda | Torres de cristal con línea de tendencia y monedas | Datos clave con fuente |
| Aprende | Cristales bajo una aurora con luciérnagas de ideas | Entender con calma |
| Pausa 2 | Plano viajero + espacio de publicidad | Respiro |
| Cierre | El astrolabio al amanecer | Empieza por donde estés |

### Lenguaje de cámara (cómo se logra el aspecto "cine")
- **Dos planos por sección** (inicio y fin): la cámara avanza lento mientras lees, y entre secciones hace una pequeña grúa.
- **Lente**: teleobjetivo en la portada (28–34°, imagen "comprimida"), gran angular al acercarse (hasta 46°).
- **Enfoque**: profundidad de campo; el foco siempre cae sobre el sujeto de la escena y el fondo se desenfoca.
- **Luz**: cada sección tiene su "hora" (azul, dorado, atardecer, noche, aurora, amanecer) que se mezcla suavemente.
- **Composición**: el sujeto se desplaza a un lado para dejar sitio al panel (y hacia arriba en el celular).
- **Acabado**: sombras suaves, reflejos, brillo (bloom), grano fino, viñeta ligera, aberración cromática solo al scrollear rápido, balanceo de mano casi imperceptible.
- **Calidad adaptable**: si el equipo va lento, baja solo el enfoque y la resolución, luego sombras y brillo.

### Archivos
- `inmersivo.html` y `inmersivo.css`: la página (HTML real, accesible, con paneles y opciones).
- `js/inmersivo.js`: el motor ya compilado (no editar a mano).
- `_herramientas/3d/src/`: código fuente (`mundo.js`, `escenas.js`, `main.js`, `util.js`).
- Prueba de calidad: añade `?calidad=max` a la URL para forzar todos los efectos.

### Cómo recompilar si cambias la escena (opcional, requiere Node.js)
```
cd _herramientas/3d
npm install
npm run build
```

## 7. Siguientes pasos sugeridos
1. Verlo en tu celular y decidir ajustes de arte (colores de cada hora, ritmo del scroll).
2. Reemplazar formas procedurales por modelos propios de Blender (`.glb`) donde más importe (astrolabio, casas).
3. Sonido ambiente opcional (apagado por defecto).
4. Activar AdSense siguiendo `ADSENSE-ACTIVAR.md`.
5. Decidir si el recorrido pasa a ser la portada del sitio o una puerta de entrada enlazada.
