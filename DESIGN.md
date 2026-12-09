# TallerPro — Design System (`DESIGN.md`)

> **Fuente:** Proyecto Stitch **`tallerPro`** (`projects/1862157987504575200`) · Design System **TallerPro Industrial** (`assets/canvas_node_node_2723602331649920758`)  
> **Enfoque:** PWA industrial de alto contraste en modo oscuro para asesores de servicio y técnicos automotrices en piso de taller (tablets, smartphones y escritorio).

---

## 1. Principios de Diseño

- **Modo oscuro industrial anti-reflejo:** Superficies en gris pizarra profundo (`#0F141B` → `#30353D`) para evitar deslumbramiento bajo iluminación fuerte de taller o bahías con poca luz.
- **Acento naranja técnico (`#FF6B1A`):** Reservado estrictamente para acciones primarias (CTAs), disparadores de escaneo, estados de foco activo e identificadores clave.
- **Objetivos táctiles generosos (uso con guantes):** Mínimo `48px` (`h-12`) en controles/íconos y `56px` (`min-h-14`) en acciones primarias y barras de búsqueda.
- **Profundidad por capas tonales y bordes nítidos:** Separación visual mediante niveles de superficie + bordes estructurales de `1px` (`#30353D`), evitando sombras pesadas o *glassmorphism*.
- **Voz y tono:** Copy en español, directo y orientado a la acción (*"Cargar ficha e historial"*, *"Registrar vehículo nuevo"*, *"Escanear placa"*). Métricas técnicas con formato consistente (`84,520 km`, `ABC-482-M`, `#OT-2026-089`).

---

## 2. Paleta de Colores

### 2.1 Modo Oscuro (Predeterminado)

| Token | Hex | Uso principal |
| :--- | :--- | :--- |
| `dark-surface-container-lowest` | `#090E15` | Fondos más profundos / pozos visuales |
| `dark-surface` | `#0F141B` | Fondo base de página (`body`) |
| `dark-surface-container-low` | `#171C23` | Header sticky, barras de búsqueda, inputs |
| `dark-surface-container` | `#1B2027` | Tarjetas (*cards*), paneles, listas desplegables |
| `dark-surface-container-high` | `#252A32` | Superficies elevadas interactivas, botones secundarios (`dark-secondary`) |
| `dark-surface-container-highest` | `#30353D` | Hover de botones secundarios, badges de placa, botones deshabilitados |
| `dark-primary` / `accent` | `#FF6B1A` | CTA primario, foco activo, íconos destacados, selección de texto |
| `dark-on-primary` | `#171C23` | Texto/ícono sobre `dark-primary` |
| `dark-primary-container` | `#CC4F00` | Contenedor primario alterno / estado presionado |
| `dark-on-primary-container` | `#060606` | Texto sobre `dark-primary-container` |
| `dark-on-surface` | `#FFFFFF` | Texto principal de alto contraste |
| `dark-on-surface-variant` | `#C2C6D0` | Texto secundario, subtítulos, metadatos |
| `dark-outline` | `#8C919A` | Placeholders, texto deshabilitado, bordes de énfasis |
| `dark-outline-variant` | `#30353D` | Bordes estructurales de `1px` y divisores |

### 2.2 Colores Semánticos y de Estado

| Token | Hex | Texto sobre color (`on-*`) | Uso |
| :--- | :--- | :--- | :--- |
| `success` | `#22C55E` | `#052E16` (`on-success`) | Estado en línea / sincronizado, aprobaciones, completado |
| `warning` | `#F59E0B` | `#171C23` (`on-warning`) | Cola offline, stock bajo, advertencias operativas |
| `dark-error` | `#FFB4AB` | `#690005` (`dark-on-error`) | Errores de validación, daños críticos, alertas |

### 2.3 Modo Claro (Paridad de Tokens)

| Token | Hex | Token | Hex |
| :--- | :--- | :--- | :--- |
| `light-surface` | `#F8F9FF` | `light-primary` | `#A43E00` |
| `light-surface-container-lowest` | `#FFFFFF` | `light-on-primary` | `#FFFFFF` |
| `light-surface-container-low` | `#F0F4FE` | `light-primary-container` | `#FF6B1A` |
| `light-surface-container` | `#EAEEF8` | `light-on-primary-container` | `#591E00` |
| `light-surface-container-high` | `#E4E8F2` | `light-secondary` | `#2C3138` |
| `light-surface-container-highest` | `#DEE2ED` | `light-error` | `#BA1A1A` |
| `light-on-surface` | `#171C23` | `light-outline` | `#727780` |
| `light-on-surface-variant` | `#42474F` | `light-outline-variant` | `#C2C6D0` |

---

## 3. Tipografía e Iconografía

### 3.1 Familias Tipográficas (Google Fonts)

- **Display / Headline / Title:** `"Red Hat Display", sans-serif` — pesos `600`, `700` (títulos de pantalla, encabezados de tarjeta, nombres de vehículo).
- **Body / Label:** `"Commissioner", sans-serif` — pesos `400`, `600` (controles UI, descripciones, datos del cliente, etiquetas).
- **Monospace:** `"Reddit Mono", monospace` — pesos `500`, `700` con `tabular-nums` (placas/matrículas, kilometraje, números de orden `#OT-...`, precios y códigos de diagnóstico).
- **Iconografía:** `Material Symbols Outlined` (`wght,FILL@100..700,0..1`).

```html
<link href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;600&family=Red+Hat+Display:wght@600;700&family=Reddit+Mono:wght@500;700&display=swap" rel="stylesheet" />
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block" rel="stylesheet" />
```

### 3.2 Escala Tipográfica

| Token | Familia | Tamaño | Peso | Line Height | Letter Spacing | Uso |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `display-md` | Red Hat Display | `36px` | `700` | `44px` | `-0.5px` | Título hero en tablet/desktop |
| `display-md-mobile` | Red Hat Display | `28px` | `700` | `34px` | `-0.25px` | Título hero en móvil |
| `headline-lg` | Red Hat Display | `28px` | `700` | `34px` | `-0.25px` | Encabezado principal de sección |
| `headline-md` | Red Hat Display | `22px` | `600` | `28px` | `0px` | Títulos de tarjeta destacada / vehículo |
| `title-lg` | Red Hat Display | `18px` | `600` | `24px` | `0px` | Subtítulos y títulos de tarjeta estándar |
| `body-lg` | Commissioner | `16px` | `400` | `24px` | `0px` | Inputs de búsqueda, texto destacado |
| `body-md` | Commissioner | `14px` | `400` | `20px` | `0px` | Texto descriptivo, metadatos |
| `label-lg` | Commissioner | `16px` | `600` | `20px` | `0.1px` | Texto de botones primarios y secundarios |
| `label-md` | Commissioner | `14px` | `600` | `18px` | `0.1px` | Badges, etiquetas de formulario, tabs |
| `label-sm` | Commissioner | `12px` | `600` | `16px` | `0.25px` | Micro-etiquetas, estados compactos |
| `mono-lg` | Reddit Mono | `20px` | `700` | `26px` | `0.5px` | Placas destacadas, totales monetarios |
| `mono-md` | Reddit Mono | `15px` | `500` | `20px` | `0.25px` | Placas en lista, kilometrajes, IDs de OT |

---

## 4. Espaciado y Layout

### 4.1 Grilla Espacial (Base 8px)

| Token | Valor | Uso |
| :--- | :---: | :--- |
| `gutter-xs` | `4px` | Separación mínima (título/subtítulo, padding vertical de badges) |
| `gutter-sm` | `8px` | Gaps internos de botones, ícono + etiqueta, listas compactas |
| `gutter-md` | `16px` | Padding estándar de inputs/items, gap entre elementos de tarjeta |
| `gutter-lg` | `24px` | Padding de tarjetas (`p-gutter-lg`), gap entre bloques principales |
| `gutter-xl` | `32px` | Separación vertical entre secciones en tablet/desktop |
| `section` | `40px` | Separación de secciones mayores |
| `page-margin` | `20px` | Margen horizontal de página (`px-page-margin`) |

### 4.2 Contenedores por Tipo de Vista

Observados a lo largo de las 11 pantallas de Stitch:
- **Flujos de recepción y operación en tablet:** `max-w-3xl mx-auto px-page-margin`
- **Catálogos e inventario:** `max-w-4xl mx-auto px-page-margin`
- **Dashboard operativo y reportes financieros (desktop):** `max-w-7xl mx-auto px-page-margin`

---

## 5. Bordes, Radios y Elevación

### 5.1 Radios de Borde (`borderRadius`)

| Token | Valor | Uso |
| :--- | :---: | :--- |
| `sm` | `6px` | Tags de matrícula/placa, chips compactos |
| `DEFAULT` | `10px` | Botones primarios, secundarios, icon buttons, imágenes internas |
| `md` | `12px` | Tarjetas estándar, barras de búsqueda, inputs, dropdowns |
| `lg` | `16px` | Tarjetas de acción destacadas (*Action Cards*) |
| `xl` | `20px` | Modales, paneles contenedores grandes |
| `full` | `9999px` | Pills de estado (En línea / Offline / En servicio) |

### 5.2 Reglas de Borde y Elevación

- **Borde estructural estándar:** `1px solid #30353D` (`border border-dark-outline-variant`).
- **Borde interactivo (hover / activo / foco):** `border-dark-primary` (`#FF6B1A`) con anillo `ring-2 ring-dark-primary/30` en inputs o `focus-visible:ring-2 focus-visible:ring-dark-primary` en botones.
- **Elevación:** Solo contraste tonal (`#0F141B` → `#171C23` → `#1B2027` → `#252A32`) + borde de `1px`. Sin `drop-shadow` difuso ni `backdrop-blur` pesado.

---

## 6. Movimiento y Micro-interacciones

| Token | Duración | Curva | Uso |
| :--- | :---: | :--- | :--- |
| `state-change` | `100ms` | `ease-out` | Hover, focus, active (`active:scale-[0.99]`), cambios de borde/color |
| `surface-enter` | `200ms` | `cubic-bezier(0.2, 0, 0, 1)` | Aparición de tarjetas de vista previa, listas de sugerencias y paneles |

---

## 7. Estilo de Componentes Canónicos

### 7.1 Header Sticky
- `sticky top-0 z-20 bg-dark-surface-container-low border-b border-dark-outline-variant`
- Contiene marca **TallerPro**, navegación/retorno, e indicador de estado de red (`En línea · Sincronizado` con punto `#22C55E` o `Offline` con `#F59E0B`).

### 7.2 Botones
- **Primario (`button-primary`):** `min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-primary text-dark-on-primary font-label text-label-lg hover:bg-accent/90 active:scale-[0.99] transition-colors duration-state-change`
- **Primario Deshabilitado:** `bg-dark-surface-container-highest text-dark-outline cursor-not-allowed opacity-60`
- **Secundario (`button-secondary`):** `min-h-14 px-gutter-lg py-gutter-md rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-highest`
- **Con Ícono (`button-with-icon`):** Igual al secundario + ícono Material Symbol en `text-accent` (`#FF6B1A`).
- **Icon Button (`button-icon`):** `w-12 h-12 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-highest`

### 7.3 Tarjetas (*Cards*)
- **Elevated / Base:** `rounded-md bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md`
- **Action Card:** `rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-lg` (con header vehículo + badge de placa + CTA full-width en footer).
- **Interactive Card:** Igual a base + `hover:border-dark-primary cursor-pointer transition-colors duration-state-change`.

### 7.4 Barra de Búsqueda e Inputs
- Contenedor: `min-h-14 px-gutter-md py-gutter-sm rounded-md bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-dark-primary/30`
- Input interno: `bg-transparent border-none text-body-lg font-body text-dark-on-surface placeholder:text-dark-outline focus:ring-0 p-0`
- Botón de acción interno: `w-11 h-11 rounded` (`bg-dark-surface-container-high` en reposo, `bg-dark-primary text-dark-on-primary` cuando está activo).
- Sugerencias: `mt-gutter-sm rounded-md bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant`.

### 7.5 Badges de Placa y Estado
- **Placa / Matrícula:** `font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-highest text-dark-on-surface border border-dark-outline-variant tabular-nums`
- **Pill de estado:** `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm font-label` usando fondos translúcidos suaves (`bg-success/15 text-success`, `bg-warning/15 text-warning`, `bg-dark-error/15 text-dark-error`).

### 7.6 Tablas y Footers Fijos
- **Tablas (Reportes / Inventario):** Contenedor `rounded-md bg-dark-surface-container border border-dark-outline-variant overflow-hidden`, filas separadas con `divide-y divide-dark-outline-variant`, métricas en `font-mono tabular-nums`.
- **Footer de acción:** Barra inferior con separación `border-t border-dark-outline-variant` y fondo `bg-dark-surface-container-low` para acciones de confirmación (aprobación, cobro, registro).

---

## 8. Inventario de Pantallas en Stitch (11 Pantallas)

| # | Pantalla en Stitch | ID de Pantalla | Dispositivo | Dimensiones | Ruta sugerida |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | Recepción de Vehículos | `node_9137125615313554538` | Tablet | `768×1024` | `/` |
| 2 | Expediente y Recepción Activa | `node_3965806509140944480` | Tablet | `768×1358` | `/recepcion/:id` |
| 3 | Registro Rápido de Vehículo Nuevo | `node_11074092480483366898` | Tablet | `768×1370` | `/vehiculos/nuevo` |
| 4 | Inspección Visual y Daños | `node_5430308208673780812` | Tablet | `768×1051` | `/inspeccion/:id` |
| 5 | Orden de Trabajo Activa (`#OT-2026-089`) | `node_68201441499575695` | Tablet | `768×1188` | `/ordenes/:id` |
| 6 | Presupuesto y Aprobación del Cliente | `node_1251993063730374110` | Tablet | `768×1647` | `/presupuesto/:id` |
| 7 | Entrega Final y Cobro | `node_837331188410719625` | Tablet | `768×1165` | `/entrega/:id` |
| 8 | Control del Taller (Dashboard Operativo) | `node_2067213506882875793` | Desktop | `1280×1024` | `/dashboard` |
| 9 | Configuración de Catálogo de Servicios | `node_3917689836679294610` | Tablet | `768×1024` | `/servicios` |
| 10 | Inventario de Repuestos y Materiales | `node_9862452918636567584` | Tablet | `768×1024` | `/inventario` |
| 11 | Reportes y Rentabilidad del Taller | `node_9996897199271603511` | Desktop | `1280×1024` | `/reportes` |
