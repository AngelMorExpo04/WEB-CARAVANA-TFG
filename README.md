# Visor 3D — Caravanas, Coches Tractores y Conjunto Enganchado (TFG)

Aplicación web interactiva en **Three.js** para inspeccionar, parametrizar y acoplar en 3D modelos de **caravanas** y **coches tractores** (con interiores completos y nodos **Blender → Godot 4**), proyectando sus cotas técnicas, centros de gravedad, radios de giro y ángulos de articulación directamente sobre la escena 3D.

- **Demo online (GitHub Pages):** https://angelmorexpo04.github.io/WEB-CARAVANA-TFG/

---

## Características principales

### 1. Cuatro apartados integrados
- **Caravanas**: visualiza los modelos `.glb` originales (**Hobby 460 UFe** y **Adria Óptima 425**) y cualquier caravana personalizada guardada, con cotas 3D, arco máximo de tijera y nodos Blender → Godot 4.
- **Coches**: visualiza los vehículos tractores `.glb` originales (**Hyundai Tucson 2024** y **Nissan X-Trail T33**) — ambos con **interiores completos visibles a través de cristales transparentes** (asientos, volante, pedales, pantallas, palancas y retrovisores) — así como coches guardados. Muestra todas las cotas geométricas, el arco/radio de giro y las métricas dinámicas y de remolque.
- **Conjunto (Coche + Caravana enganchados)**:
  - Permite combinar libremente cualquier **coche tractor** y cualquier **caravana** (tanto originales `.glb` como modelos personalizados guardados en biblioteca).
  - Alinea automáticamente la bola de enganche del coche (`Hitch_Ball` / `Hitch_Pivot`) con la rótula de la caravana (`Hitch_Pivot`).
  - Incluye controles en vivo de **ángulo de tijera (articulación)** y **giro de ruedas delanteras**, botón de reseteo a `0°` y exportación de la configuración del conjunto en `.json`.
  - Calcula en tiempo real la **longitud total del conjunto** y muestra avisos automáticos de compatibilidad (diferencia de altura bola–rótula, anchura caravana vs retrovisores y proximidad al ángulo límite de tijera).
- **✦ Personalizar y Guardar**:
  - **Caravanas a medida** (base *Hobby 460 UFe* o *Adria Óptima 425*): edición en tiempo real de caja, lanza, eje/ruedas, suspensión, centro de gravedad y ángulo de tijera.
  - **Coche tractor a medida** (base *Hyundai Tucson 2024*, constructor SUV 3D detallado): edición en tiempo real de las 12 métricas clave del vehículo tractor:
    - Voladizo trasero (eje trasero → bola de enganche)
    - Batalla (distancia entre ejes)
    - Voladizo delantero y longitud total (calculada con y sin bola)
    - Altura de la bola de enganche respecto al suelo
    - Anchura total sin y con retrovisores (actualización 3D en vivo)
    - Ángulo máximo de giro de las ruedas delanteras y radio de giro exterior
    - Desmultiplicación de la dirección (vueltas de volante de tope a tope y relación)
    - Masa en orden de marcha (tara real)
    - Masa máxima remolcable (MMR con freno)
    - Carga vertical máxima admitida en la bola (*Stützlast* / valor S)
    - Tipo de tracción (`FWD` delantera, `RWD` trasera, `AWD` total)
    - Rigidez de la suspensión trasera (con estimación de hundimiento bajo *Stützlast*)
  - **Biblioteca persistente (`localStorage`)**: guarda tus caravanas y coches personalizados para volver a editarlos, verlos solos o acoplarlos en el modo **Conjunto**.
  - **Exportación**: descarga el modelo 3D generado en **`.glb` (glTF 2.0 listo para Godot 4)** o sus parámetros en **`.json`**.

### 2. Visualización e interfaz
- **Modo Claro / Modo Oscuro**: botón `☀ Modo claro / ☾ Modo oscuro` en la cabecera que cambia entre tema oscuro (negro/ámbar) y tema claro de estudio (blanco/azul), adaptando la interfaz, el fondo 3D, la cuadrícula y los colores de las cotas. La preferencia se guarda en `localStorage`.
- **Control orbital completo**: rotar (clic izquierdo), zoom hasta el interior de la cabina (`0.35 m`, rueda) y desplazar (clic derecho).
- **Vistas de cámara predefinidas**: `3D`, `Lateral`, `Planta`, `Frontal`, `Trasera` y `Eje / Enganche`.
- **Capas configurables y Modo Rayos X**: activa/oculta cotas principales, cotas de eje/CG, nodos `Empties`, arco de tijera/giro, cuadrícula métrica y transparencia Rayos X para inspeccionar el interior y el CG.
- **Unidades en tiempo real**: alterna entre milímetros (`mm`) y metros (`m`).

---

## Cómo ejecutarlo en local

Al cargar archivos `.glb` mediante `fetch`, los navegadores bloquean la apertura directa con `file://` por política CORS. Es necesario servir los archivos desde un servidor HTTP local.

### Opción 1: Usando Node.js (incluido en el proyecto)
```bash
node server.js
```
Después abre en tu navegador: **http://localhost:3000**

*(También puedes cambiar el puerto con `PORT=8080 node server.js`.)*

### Opción 2: Cualquier servidor estático (Python, VS Code Live Server, GitHub Pages)
```bash
python -m http.server 3000
```

---

## Estructura del proyecto

| Archivo | Descripción |
| :--- | :--- |
| `index.html` | Estructura del visor, barra de 4 modos, botón de tema claro/oscuro y panel técnico lateral. |
| `style.css` | Estilos de interfaz para modo oscuro (ámbar) y modo claro (blanco/azul). |
| `app.js` | Escena Three.js (`GLTFLoader`, `GLTFExporter`, `OrbitControls`, `CSS2DRenderer`), constructores paramétricos 3D, modo Conjunto y biblioteca `localStorage`. |
| `hobby_460_ufe.glb` | Modelo 3D original de la caravana **Hobby 460 UFe** (`glTF 2.0`, `+Y Up`). |
| `adria_optima_425.glb` | Modelo 3D original de la caravana **Adria Óptima 425** (`glTF 2.0`, `+Y Up`). |
| `hyundai_tucson_2024.glb` | Modelo 3D original del **Hyundai Tucson 2024** con interiores completos, cristales transparentes y nodos VR/Godot 4. |
| `nissan_xtrail_t33.glb` | Modelo 3D original del **Nissan X-Trail T33** con interiores completos, cristales transparentes y nodos VR/Godot 4. |
| `server.js` | Servidor HTTP estático local sin dependencias externas. |

---

## Referencia de modelos originales y nodos (Blender → Godot 4)

Al exportar desde Blender en formato `.glb` (`glTF 2.0` con `+Y Up`), el eje `-Y` de Blender pasa automáticamente a `-Z` en Godot 4 y Three.js. El visor extrae las cotas y posiciones directamente de los nodos de cada `.glb`:

### Caravanas originales
| Modelo | Largo total (con lanza) | Caja | Lanza | Ancho | Altura techo | Eje (rótula–eje) | Vía / Rueda | Altura rótula |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hobby 460 UFe** (`hobby_460_ufe.glb`) | `6.640 m` | `5.464 m` | `1.176 m` | `2.300 m` | `2.631 m` | `4.080 m` | `1.850 m` · `Ø 0.630 × 0.195 m` | `0.390 m` |
| **Adria Óptima 425** (`adria_optima_425.glb`) | `5.614 m` | `4.246 m` | `1.368 m` | `2.100 m` | `2.530 m` | `3.496 m` | `1.926 m` · `Ø 0.560 × 0.165 m` | `0.390 m` |

Nodos principales: `Hitch_Pivot`, `Caravan_Body`, `Axle_Center`, `Wheel_L`, `Wheel_R`, `CG_Marker`.

### Coches tractores originales (con interiores)
| Modelo | Largo carrocería | Batalla | Voladizo del. | Voladizo tras. (eje→bola) | Ancho (sin / con retrov.) | Altura | Altura bola | Tara / MMR / Valor S |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hyundai Tucson 2024** (`hyundai_tucson_2024.glb`) | `4.510 m` | `2.680 m` | `0.905 m` | `1.015 m` | `1.865 / 2.210 m` | `1.650 m` | `0.390 m` | `1.620 kg` / `1.650 kg` / `100 kg` |
| **Nissan X-Trail T33** (`nissan_xtrail_t33.glb`) | `4.680 m` | `2.705 m` | `0.935 m` | `1.130 m` | `1.840 / 2.184 m` | `1.725 m` | `0.390 m` | `1.833 kg` / `1.800 kg` / `100 kg` |

Nodos principales: `Front_Axle_Center`, `Rear_Axle_Center`, `Hitch_Pivot`, `CG_Marker`, `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`, `VR_Driver_Eye_Origin`, `Steering_Wheel`, `Seat_Driver`, `Seat_Passenger`, `Pedal_*`, `Lever_*`, `Screen_*`, `Mirror_*`.

---

## Tecnologías

- [Three.js](https://threejs.org/) (`r170`, cargado vía CDN ES Modules sin paso de compilación).
- HTML5 / CSS3 / JavaScript nativo (ES Modules) + `localStorage`.
