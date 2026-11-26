# Visor 3D — Caravana Hobby 460 UFe (TFG)

Aplicación web ligera e interactiva para inspeccionar en 3D el modelo de la caravana **Hobby 460 UFe** (`hobby_460_ufe.glb`) junto con todas sus **cotas técnicas** y **nodos de referencia (Blender → Godot 4)** proyectados directamente sobre el modelo 3D.

---

## Características

- **Editor paramétrico 3D en tiempo real**: modifica con sliders o valores numéricos exactos el largo de caja, ancho, altura de techo y suelo, inclinación frontal, largo de lanza, altura de rótula, posición del eje, vía, tamaño de rueda, suspensión, ángulo de tijera y centro de gravedad; el modelo 3D, las cotas y los nodos se reconstruyen al instante.
- **Presets incluidos**: alterna con un clic entre **Hobby 460 UFe**, **Adria Óptima 425 (años 90)** o cualquier configuración a medida, además de poder mostrar la malla `.glb` original de la Hobby 460 UFe.
- **Exportación directa a `.glb` (Godot 4) y `.json`**: descarga tu caravana parametrizada en formato glTF 2.0 binario (`.glb`) con todos los nodos (`Hitch_Pivot`, `Caravan_Body`, `Axle_Center`, `Wheel_L`, `Wheel_R`, `CG_Marker`) en sus coordenadas exactas para importarla directamente en Godot 4.
- **Control orbital completo**: rotar (clic izquierdo), zoom (rueda) y desplazar (clic derecho).
- **Vistas de cámara predefinidas**: `3D`, `Lateral`, `Planta`, `Frontal`, `Trasera` y `Eje / CG`.
- **Cotas 3D sobre el modelo**:
  - **Línea blanca sólida** → Cotas principales / caja.
  - **Línea ámbar discontinua** → Eje, centro de gravedad y referencias.
  - **Marcadores cian** → Nodos técnicos (`Empties`) Blender → Godot 4.
- **Modo Rayos X**: hace semitransparente la carrocería (`Caravan_Body`) para visualizar internamente el centro de gravedad (`CG_Marker`), el eje (`Axle_Center`) y la vía entre ruedas.
- **Cambio de unidades en tiempo real**: alterna entre milímetros (`mm`) y metros (`m`).
- **Panel técnico interactivo**: al hacer clic en cualquier medida o nodo de la pestaña *Cotas y Nodos*, se resalta su etiqueta 3D y la cámara enfoca esa zona automáticamente.

---

## Cómo ejecutarlo en local

Al cargar un archivo `.glb` mediante `fetch`, los navegadores bloquean la apertura directa con `file://` por política CORS. Es necesario servir los archivos desde un servidor HTTP local.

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
O activa **GitHub Pages** en la configuración del repositorio (rama `main`, carpeta `/ (root)`) para verlo directamente online sin instalar nada.

---

## Estructura del proyecto

| Archivo | Descripción |
| :--- | :--- |
| `index.html` | Estructura del visor, barra de vistas rápidas y panel técnico lateral. |
| `style.css` | Estilos de interfaz en tema oscuro tipo plano técnico. |
| `app.js` | Escena Three.js (`GLTFLoader`, `OrbitControls`, `CSS2DRenderer`), cotas 3D y nodos. |
| `hobby_460_ufe.glb` | Modelo 3D en formato glTF 2.0 (`+Y Up`) exportado desde Blender. |
| `server.js` | Servidor HTTP estático local sin dependencias externas. |

---

## Especificación de nodos y medidas (Blender → Godot 4)

Al exportar desde Blender en formato `.glb` (glTF 2.0 con `+Y Up`), el eje `-Y` de Blender se convierte automáticamente en `-Z` en Godot 4 y Three.js. Situando el origen mundial `(0, 0, 0)` en el suelo justo debajo de la punta de la lanza (rótula), todas las piezas encajan sin rotaciones ni desfases:

| Elemento / Nodo en Blender | Coordenadas `(X, Y, Z)` en m | Dimensiones y notas técnicas |
| :--- | :--- | :--- |
| **Origen de escena / Suelo bajo rótula** | `(0.000, 0.000, 0.000)` | `X`: derecha (+) / izquierda (-), `-Y`: delante, `+Z`: arriba. |
| **`Hitch_Pivot`** (Empty de enganche) | `(0.000, 0.000, 0.390)` | Punto exacto donde ancla el `HingeJoint3D` en Godot (norma `0,35–0,42 m`). |
| **Lanza en V (A-Frame)** | `Y` de `0.000` a `+1.176` | Largo `1.176 m`, altura `0.390 m`, rueda jockey retráctil en `Y = +0.45 m`. |
| **`Caravan_Body`** (Caja principal) | `X: [-1.150, +1.150]`<br>`Y: [+1.176, +6.640]`<br>`Z: [0.580, 2.631]` | Ancho `2.300 m`, largo caja `5.464 m` (total con lanza `6.640 m`), altura suelo `0.580 m`, techo `2.631 m`. Frontal superior inclinado ~`0.35 m` desde `Z = 1.45 m` hasta `2.631 m`. |
| **`Axle_Center`** (Eje trasero) | `(0.000, +4.080, 0.315)` | Situado a `4.080 m` detrás de la rótula (voladizo trasero = `2.560 m`). |
| **`Wheel_L`** (Rueda izquierda) | `(-0.925, +4.080, 0.315)` | Objeto separado con origen en su centro. Radio `0.315 m` (`Ø 0.630 m`), ancho `0.195 m` (`195/70 R14`). |
| **`Wheel_R`** (Rueda derecha) | `(+0.925, +4.080, 0.315)` | Objeto separado con origen en su centro. Vía total `1.850 m`. |
| **`CG_Marker`** (Centro de gravedad) | `(0.000, +3.800, 1.100)` | `0.280 m` por delante del eje y `1.100 m` de altura sobre el asfalto. |

### Otros parámetros de referencia visualizados
- **Ángulo máximo de tijera**: `75° – 80°` (arco proyectado sobre el suelo en la rótula).
- **Recorrido de suspensión estimado**: `60 mm`.

---

## Tecnologías

- [Three.js](https://threejs.org/) (`r170`, cargado vía CDN ES Modules sin paso de compilación).
- HTML5 / CSS3 / JavaScript nativo (ES Modules).
