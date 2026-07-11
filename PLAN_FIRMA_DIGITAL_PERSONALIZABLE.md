# Plan: Firma digital personalizable (backend + frontend)

Documento de diseño para rediseñar el recuadro de firma digital y añadir una
interfaz que permita personalizar su apariencia, con vista previa en vivo.

- **Repositorio:** hal-docs
- **Estado:** Propuesta / pendiente de implementación
- **Fecha:** 2026-07-08

---

## 1. Contexto y situación actual

Hoy el sistema ya firma PDFs (PAdES) y puede dibujar un recuadro visible en la
parte inferior del documento. El diseño está centralizado, pero es muy básico.

### Dónde vive el diseño actual

- **Backend (dibujo real en el PDF):**
  [`app/services/pades_signing_service.rb`](app/services/pades_signing_service.rb)
  - `SIG_WIDTH = 220.0`, `SIG_HEIGHT = 60.0` (constantes fijas, en puntos PDF).
  - `attach_appearance` dibuja un rectángulo negro con 3 líneas de texto
    Helvetica: `"Firmado digitalmente por:"`, el `CN` del certificado y la fecha.
  - `positioned?`, `pdf_coordinates` convierten porcentajes (0–100 desde arriba)
    a coordenadas PDF (origen abajo-izquierda).
- **Endpoint de firma:**
  [`app/controllers/api/v1/archivos_controller.rb`](app/controllers/api/v1/archivos_controller.rb)
  método `sign` — recibe `password`, `signature_page`, `signature_x`, `signature_y`.
- **Frontend (posicionamiento):**
  [`frontend/src/components/archivos/SignModal.tsx`](frontend/src/components/archivos/SignModal.tsx)
  - Muestra un "sello" placeholder con la etiqueta `FIRMA` para posicionar.
  - **No** refleja el diseño real ni permite personalizarlo.
- **Persistencia de posición:** columnas `signature_page`, `signature_x`,
  `signature_y` en `archivos`
  (migración `20260621000005_add_signature_position_to_archivos.rb`).

### Limitaciones actuales

- Diseño fijo: borde negro, sin color, sin logo, sin QR.
- Solo muestra `CN` + fecha (no cargo, área, DNI formateado, motivo).
- El usuario no puede personalizar nada.
- La vista previa del `SignModal` no coincide con el resultado real.

---

## 2. Objetivo

1. **Mejorar** el diseño del recuadro de firma (tipografía, colores, logo, QR).
2. **Permitir personalizarlo** mediante una interfaz con **vista previa en vivo**.
3. Que la vista previa del frontend coincida con lo que se dibuja en el PDF.

---

## 3. Arquitectura general

```mermaid
flowchart LR
  UI[Editor de plantilla + SignModal preview] -->|config JSON| API[/archivos/:id/sign/]
  API --> SVC[PadesSigningService]
  SVC --> APP[SignatureAppearance renderer]
  APP --> PDF[(PDF firmado)]
  DB[(signature_templates)] --> UI
  DB --> API
```

Concepto: una **configuración global de firma** (`SignatureSetting`, patrón
*singleton*: una sola fila para toda la institución) con colores, campos visibles,
logo, QR y tamaño. Un admin la configura con vista previa; al firmar, la config se
carga y un renderizador dedicado dibuja el recuadro en el PDF.

> **QR:** es **opcional**. Solo tiene sentido si apunta a una URL pública de
> verificación del documento. Si no se necesita, se puede omitir sin afectar el
> resto del diseño.

---

## 4. Backend

### 4.1. Modelo `SignatureSetting` (configuración global, singleton)

Una sola configuración para toda la institución (no por usuario).

**Migración `create_signature_settings`:**

| Columna | Tipo | Notas |
|---|---|---|
| `accent_color` | string | color de acento, ej. `#1e3a8a` |
| `text_color` | string | color del texto |
| `bg_color` | string | color de fondo |
| `show_border` | boolean | mostrar borde |
| `width` | integer | ancho del recuadro (pt) |
| `height` | integer | alto del recuadro (pt) |
| `show_logo` | boolean | incrustar logo |
| `show_qr` | boolean | incrustar QR de verificación (opcional) |
| `fields` | jsonb | campos visibles y orden, ej. `["nombre","dni","cargo","area","motivo","fecha"]` |
| `reason_text` | string | motivo por defecto |

- `has_one_attached :logo`
- Patrón *singleton*: método `SignatureSetting.instance` que devuelve
  (o crea) el único registro (ej. `first_or_create!`).
- **Sin** `user_id`, **sin** `is_default`, **sin** relación con `User`.

### 4.2. Renderizador `SignatureAppearance`

Nuevo objeto `app/services/signature_appearance.rb` que aísla el dibujo (testeable
por separado). Recibe: `canvas`, `cert`, config global (`SignatureSetting`), datos
del firmante.

Responsabilidades:

- Fondo + borde con colores configurables.
- Logo (imagen incrustada) si `show_logo`.
- Texto por campos ordenados (nombre en negrita, DNI, cargo, área, motivo, fecha).
- QR de verificación (gem `rqrcode` → PNG → incrustar) si `show_qr`.
- Layout adaptable a `width`/`height`.

### 4.3. Refactor de `PadesSigningService`

- `initialize` acepta `appearance:` (hash de config) además de la posición.
- `SIG_WIDTH`/`SIG_HEIGHT` dejan de ser constantes fijas → vienen de la config global.
- `attach_appearance` delega en `SignatureAppearance.new(...).render(canvas)`.
- Mantener el fallback actual (firma invisible si el appearance falla).

### 4.4. Controlador y rutas

- `Api::V1::SignatureSettingController` (singular): `show` (leer la config global)
  y `update` (editar). **Solo admin** puede editar (Pundit).
- Rutas: `GET /signature_setting`, `PATCH /signature_setting`.
- `ArchivosController#sign`: ya **no** recibe id de plantilla; el servicio carga
  `SignatureSetting.instance` internamente.
- `SignatureSettingSerializer`.

### 4.5. Datos del firmante

- Hoy solo se usa el `CN` del certificado.
- Para cargo/área usar `current_user` (`full_name`, `dni`, `cargo`, `area`).
- El DNI se puede seguir extrayendo del subject del certificado.

### 4.6. Gems y tests

- Agregar `rqrcode` (y/o `chunky_png`) al `Gemfile` para el QR.
- Specs:
  - `spec/services/signature_appearance_spec.rb` (render sin errores, respeta config).
  - Extender `spec/services/pades_signing_service_spec.rb`.
  - Request specs del nuevo controlador (incluye que solo admin puede editar).
  - Factory `signature_setting`.

---

## 5. Frontend

### 5.1. Tipos y API

- `frontend/src/types/signatureSetting.ts`.
- Hooks React Query: `useSignatureSetting` (leer) y `useUpdateSignatureSetting`
  (guardar). Sin CRUD múltiple ni lógica de "predeterminada".

### 5.2. Editor "Diseño de firma" (global, solo admin)

Página de configuración global (accesible solo para admin) con dos columnas:

- **Izquierda — controles:** selectores de color (accent/texto/fondo), toggle
  borde, subir logo, toggles QR / campos visibles (checkboxes reordenables),
  tamaño (ancho/alto), motivo.
- **Derecha — vista previa en vivo:** componente `SignaturePreview` que dibuja el
  recuadro **exactamente** como saldrá en el PDF (mismo layout, escala en px).

### 5.3. Componente compartido `SignaturePreview`

Recibe config + datos del usuario y renderiza el sello. Se usa en:

- El editor (preview grande).
- El `SignModal`, reemplazando el placeholder `FIRMA` actual
  ([`SignModal.tsx`](frontend/src/components/archivos/SignModal.tsx)) por el diseño
  real, escalado dentro de la hoja A4.

### 5.4. Integración en `SignModal`

- Carga la config global (`useSignatureSetting`) — **sin** selector de plantilla.
- El "sello" arrastrable muestra el diseño real según la config global.
- La mutación de firma sigue enviando solo `password` + posición (la config la
  resuelve el backend).

### 5.5. Estilos

- `SignatureSettingEditor.module.css` + `SignaturePreview.module.css`, siguiendo
  los patrones de `SignModal.module.css`.

---

## 6. Orden de implementación sugerido

1. Migración + modelo `SignatureSetting` (singleton) + serializer + factory + seed.
2. `SignatureAppearance` + refactor de `PadesSigningService` + specs
   (el diseño mejorado ya funciona aquí, aunque la UI no exista).
3. Controlador `signature_setting` (show/update, solo admin) + rutas + request specs.
4. Frontend: tipos/hooks → `SignaturePreview` → editor global → integración en `SignModal`.
5. (Opcional) QR de verificación: gem + endpoint/página de validación por URL.

---

## 7. Decisiones

- **Alcance:** ✅ **Global** (una configuración para toda la institución, patrón
  singleton). Editable solo por admin. — *Decidido.*
- **Logo:** institucional único global (subible desde el editor).
- **QR de verificación:** *pendiente / opcional.* Solo se implementa si debe
  apuntar a una URL pública de verificación del documento (requiere endpoint +
  página de verificación). Si no, se omite.

---

## 8. Archivos afectados (resumen)

### Nuevos

- `db/migrate/XXXX_create_signature_settings.rb`
- `app/models/signature_setting.rb`
- `app/services/signature_appearance.rb`
- `app/controllers/api/v1/signature_settings_controller.rb`
- `app/policies/signature_setting_policy.rb` (solo admin edita)
- `app/serializers/signature_setting_serializer.rb`
- `spec/services/signature_appearance_spec.rb`
- `spec/factories/signature_settings.rb`
- `frontend/src/types/signatureSetting.ts`
- `frontend/src/components/signature/SignatureSettingEditor.tsx` (+ `.module.css`)
- `frontend/src/components/signature/SignaturePreview.tsx` (+ `.module.css`)

### Modificados

- `app/services/pades_signing_service.rb`
- `app/controllers/api/v1/archivos_controller.rb`
- `config/routes.rb`
- `db/seeds.rb` (crear el registro singleton por defecto)
- `Gemfile` (solo si se implementa QR)
- `frontend/src/components/archivos/SignModal.tsx`
- `spec/services/pades_signing_service_spec.rb`
