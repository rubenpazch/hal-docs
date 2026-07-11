# Adecuación Técnica al Estándar de Gestión Documental del Estado Peruano

Documento técnico que traduce los hallazgos de investigación
([flujo-actores-instituciones-peru.md](flujo-actores-instituciones-peru.md) y
[reglas-sistema-tramite.md](reglas-sistema-tramite.md)) en cambios concretos de
**modelo de datos, estados, servicios y metadatos** para alinear `hal-docs` con el
estándar de facto de las instituciones públicas del Perú (MGD-SEGDI, SGD, SISGEDO).

- **Repositorio:** hal-docs
- **Alcance:** backend (Rails 8.1 + PostgreSQL) y contratos de API.
- **Estado:** propuesta de adecuación (no implementado).
- **Última actualización:** 2026-07-09

---

## Tabla de contenidos

1. [Marco de referencia y objetivo](#1-marco-de-referencia-y-objetivo)
2. [Estado actual del esquema (línea base)](#2-estado-actual-del-esquema-línea-base)
3. [Brechas técnicas vs. el estándar](#3-brechas-técnicas-vs-el-estándar)
4. [Modelo de datos objetivo](#4-modelo-de-datos-objetivo)
5. [Máquina de estados extendida](#5-máquina-de-estados-extendida)
6. [Enrutamiento intra-área (Assignment)](#6-enrutamiento-intra-área-assignment)
7. [Derivación en dos fases (Derivar → Recepcionar)](#7-derivación-en-dos-fases-derivar--recepcionar)
8. [Visto Bueno y firma (redactor ≠ firmante)](#8-visto-bueno-y-firma-redactor--firmante)
9. [Encargatura (delegación temporal)](#9-encargatura-delegación-temporal)
10. [Metadatos MGD obligatorios](#10-metadatos-mgd-obligatorios)
11. [Firma digital — requisitos técnicos (Anexo 10 MGD)](#11-firma-digital--requisitos-técnicos-anexo-10-mgd)
12. [Interoperabilidad PIDE](#12-interoperabilidad-pide)
13. [IA en gestión documental (estado del arte PE)](#13-ia-en-gestión-documental-estado-del-arte-pe)
14. [Checklist de cumplimiento](#14-checklist-de-cumplimiento)
15. [Fuentes](#15-fuentes)

---

## 1. Marco de referencia y objetivo

El estándar aplicable se compone de tres capas:

| Capa | Norma / Referencia | Qué exige |
|---|---|---|
| **Modelo** | MGD — R.S. 001-2017-PCM/SEGDI | 4 procesos: recepción, emisión, archivo, despacho; metadatos; firma |
| **Interoperabilidad** | MGD-Interoperabilidad v2.0 (PIDE) | SOAP, CUO, estados P/E/R/O/S, modelo de datos `iotdtc_*` |
| **Firma** | R.S. 002-2022-PCM/SGTD + Ley 27269 | PAdES, IOFE, SHA-256 |

**Objetivo:** que `hal-docs` sea *técnica y jurídicamente* homologable a un SGD/STD
peruano, con enrutamiento por actores dentro del área y firma válida en el marco IOFE.

---

## 2. Estado actual del esquema (línea base)

Revisión de `db/schema.rb` (versión `2026_07_08_000001`). **Ya implementado:**

| Tabla | Campos relevantes ya presentes |
|---|---|
| `documents` | `access_level`, `direction`, `folio_count`, `reference_number`, `requires_response`, `author_initials`, `received_at`, `outside_hours`, `attachment_checksum`, `status`, `area_id`, `recipient`, `sender`, `due_date`, `priority` |
| `document_flows` | bitácora: `action`, `from/to_status`, `from/to_area_id`, `performed_by_id`, `observations`, `performed_at` |
| `document_types` | `code`, `retention_years`, `is_active` |
| `area_memberships` | **`position_role`** (rol funcional dentro del área), `is_active` |
| `digital_certificates` | `expires_on`, `revoked`, `revoked_at`, `revoked_reason`, `valid_from/until`, `issuer_dn`, `subject_dn` |
| `signature_settings` | singleton: `fields` (jsonb), `show_qr`, `show_logo`, colores, tamaño |
| `versions` | PaperTrail (auditoría) |
| `document_bundles` / `bundle_archivos` | agrupación (base para "expediente contenedor") |
| `virtual_submissions` | Mesa Virtual con `tracking_number`, `to_area_id`, `status` |

> **Hallazgo positivo:** gran parte de los campos normativos de
> `reglas-sistema-tramite.md` **ya fueron implementados**. La base es sólida.

---

## 3. Brechas técnicas vs. el estándar

| # | Brecha | Evidencia del estándar | Severidad |
|---|---|---|---|
| B1 | Sin asignación a **usuario** (solo a área) | SISGEDO controla a nivel oficina **y usuario** | 🔴 Alta |
| B2 | Derivación **instantánea** (sin fase de recepción) | SISGEDO: Derivar → Recepcionar; STD IGP: "Aceptar" | 🔴 Alta |
| B3 | Sin **acción tipada / proveído** en la derivación | SISGEDO campo "Acciones"; Quipux "acciones" | 🔴 Alta |
| B4 | Sin estado **`para_despacho`** ni acción **Visto Bueno** | SGD: VB solo en "PARA DESPACHO" | 🟠 Media |
| B5 | Firmante = redactor (implícito) | SGD: emisión personal vs institucional | 🟠 Media |
| B6 | Sin **Encargatura** (delegación temporal) | SGD: Encargatura/Titulares | 🟠 Media |
| B7 | Sin acción **Revertir / Devolver a En Proceso** | SISGEDO: "Devolver a En Proceso" | 🟡 Baja |
| B8 | Metadatos **MGD** incompletos para interoperar | MGD Interoperabilidad (Anexo II) | 🟠 Media |
| B9 | Sin capa **PIDE** (CUO, `iotdtc_*`, SOAP) | MGD Interoperabilidad v2.0 | 🟡 Baja (futuro) |

---

## 4. Modelo de datos objetivo

```mermaid
erDiagram
  AREA ||--o{ AREA_MEMBERSHIP : tiene
  USER ||--o{ AREA_MEMBERSHIP : pertenece
  DOCUMENT ||--o{ DOCUMENT_ASSIGNMENT : "asignado a"
  DOCUMENT ||--o{ DOCUMENT_FLOW : bitácora
  USER ||--o{ DOCUMENT_ASSIGNMENT : "assignee"
  USER ||--o{ DELEGATION : "titular/encargado"

  AREA_MEMBERSHIP {
    int position_role "jefe|coordinador|operador|mesa"
    bool can_sign
    bool receives_auto_assignment
  }
  DOCUMENT_ASSIGNMENT {
    bigint document_id
    bigint assignee_id
    bigint area_id
    string task_type "revisar|vb|firmar|atender|conocimiento"
    string status "por_recepcionar|en_proceso|completado|devuelto"
    int step_order
    datetime assigned_at
    datetime accepted_at
    datetime completed_at
  }
  DELEGATION {
    bigint titular_id
    bigint encargado_id
    datetime starts_at
    datetime ends_at
    bool can_sign
  }
```

Tres piezas nuevas:
1. **`document_assignments`** — asignación a persona (resuelve B1, B2, B3, B7).
2. **`delegations`** — encargatura (resuelve B6).
3. Campos nuevos en `documents` / `area_memberships` (resuelve B4, B5).

### 4.1 Migración: `document_assignments`

```ruby
create_table :document_assignments do |t|
  t.references :document,  null: false, foreign_key: true
  t.references :assignee,  null: false, foreign_key: { to_table: :users }
  t.references :area,      null: false, foreign_key: true
  t.references :assigned_by, foreign_key: { to_table: :users }
  t.string   :task_type,  null: false, default: "atender"
  # revisar | vb | firmar | atender | conocimiento | subsanar
  t.integer  :status,     null: false, default: 0
  # 0 por_recepcionar | 1 en_proceso | 2 completado | 3 devuelto
  t.integer  :step_order, null: false, default: 1
  t.datetime :assigned_at, null: false
  t.datetime :accepted_at
  t.datetime :completed_at
  t.text     :notes
  t.timestamps
end
add_index :document_assignments, [:assignee_id, :status]
add_index :document_assignments, [:document_id, :status]
```

### 4.2 Campos nuevos en `area_memberships`

```ruby
add_column :area_memberships, :can_sign, :boolean, default: false, null: false
add_column :area_memberships, :receives_auto_assignment, :boolean, default: false, null: false
# position_role ya existe (0 jefe, 1 coordinador, 2 operador, 3 miembro/mesa)
```

### 4.3 Campos nuevos en `documents`

```ruby
add_reference :documents, :current_assignee, foreign_key: { to_table: :users }
add_reference :documents, :drafted_by,      foreign_key: { to_table: :users } # redactor
add_reference :documents, :signed_by,       foreign_key: { to_table: :users } # firmante
add_column    :documents, :accepted_at, :datetime  # recepción (fase 2)
```

---

## 5. Máquina de estados extendida

Estados actuales (`Documents::TransitionRules`): `registrado`, `en_proceso`,
`derivado`, `respondido`, `devuelto`, `finalizado`, `archivado`, `anulado`.

**Añadir** dos estados del estándar peruano:

| Estado nuevo | Origen | Descripción |
|---|---|---|
| `por_recepcionar` | SISGEDO / STD IGP | Derivado, pendiente de aceptación por el receptor |
| `para_despacho` | SGD | Listo, pendiente de VB y/o firma antes de despachar |

```mermaid
stateDiagram-v2
  [*] --> registrado
  registrado --> en_proceso: aceptar/atender
  en_proceso --> para_despacho: proyectar
  para_despacho --> para_despacho: dar VB (coordinador)
  para_despacho --> en_proceso: observar/devolver
  para_despacho --> derivado: firmar + despachar (jefe)
  derivado --> por_recepcionar: enviar
  por_recepcionar --> en_proceso: recepcionar (aceptar)
  por_recepcionar --> derivado: eliminar derivación (revertir)
  en_proceso --> respondido
  respondido --> finalizado
  finalizado --> [*]
  en_proceso --> anulado
  archivado --> en_proceso: devolver a en proceso
```

Reglas nuevas:
- `derivado → por_recepcionar` requiere `to_area_id` (ya existe la validación de área).
- `por_recepcionar → en_proceso` crea/actualiza el `document_assignment` del receptor.
- `para_despacho → derivado` requiere que exista `signed_by` (firma aplicada).

---

## 6. Enrutamiento intra-área (Assignment)

Servicio de asignación (patrón *Strategy*), invocado al recepcionar en un área:

```ruby
# app/services/assignments/resolve_service.rb
module Assignments
  class ResolveService
    STRATEGIES = %i[fixed direct_role round_robin least_loaded manual].freeze

    def call(document:, area:)
      case strategy_for(area, document)
      when :fixed        then only_member(area)
      when :direct_role  then member_with_role(area, document.directed_role)
      when :least_loaded then least_loaded_operator(area)
      else                    nil # queda en bandeja de área para asignación manual
      end
    end
  end
end
```

Regla de autorización (replicando SISGEDO):
- **Ver**: todos los miembros del área.
- **Operar**: solo `document.current_assignee` (quien lo tiene "en su poder").
- **Editar metadatos**: solo `document.created_by` o `drafted_by`.

---

## 7. Derivación en dos fases (Derivar → Recepcionar)

Cambia el `TransitionService` actual (que hoy hace `update(area_id:)` inmediato):

```
Fase 1 — DERIVAR (emisor)
  1. valida transición → por_recepcionar
  2. crea DocumentFlow(action: "derivado", to_area, task_type)
  3. document.update(status: :por_recepcionar, area_id: to_area_id)
  4. NO asigna assignee todavía

Fase 2 — RECEPCIONAR (receptor)
  1. valida que el usuario pertenece al área destino
  2. document.update(status: :en_proceso, accepted_at: now)
  3. Assignments::ResolveService (auto o manual)
  4. crea DocumentAssignment(status: en_proceso)
  5. DocumentFlow(action: "recepcionado")
```

Acción **Eliminar Derivación** (revertir antes de recepción): permitida solo
mientras `status == por_recepcionar` y por el emisor.

---

## 8. Visto Bueno y firma (redactor ≠ firmante)

- **VB** = `DocumentAssignment(task_type: "vb")` completado por un `coordinador`.
  No aplica firma; solo marca aprobación y avanza `step_order`.
- **Firma** = `DocumentAssignment(task_type: "firmar")` por un miembro con
  `can_sign = true` (jefe/titular). Al firmar:
  - `document.signed_by = current_user`
  - se invoca `PadesSigningService`
  - transición `para_despacho → derivado`.
- **Emisión personal vs institucional**: `drafted_by` (operador) puede diferir de
  `signed_by` (jefe). El PDF se firma con el certificado del `signed_by`.

---

## 9. Encargatura (delegación temporal)

```ruby
create_table :delegations do |t|
  t.references :titular,   null: false, foreign_key: { to_table: :users }
  t.references :encargado, null: false, foreign_key: { to_table: :users }
  t.datetime :starts_at, null: false
  t.datetime :ends_at,   null: false
  t.boolean  :can_sign,  default: false, null: false
  t.text     :reason
  t.timestamps
end
```

Efecto: durante `[starts_at, ends_at]`, el `encargado` ve la bandeja del `titular`
y, si `can_sign`, puede firmar en su representación (registrado en la bitácora).

---

## 10. Metadatos MGD obligatorios

Para interoperar y para habilitar IA (ver §13), cada documento debe portar los
metadatos mínimos del MGD. Mapeo a `documents`:

| Metadato MGD | Campo hal-docs | Estado |
|---|---|---|
| Tipo documental | `document_type_id` | ✅ |
| Número / correlativo | `document_number` | ✅ |
| Fecha del documento | `received_at` / `created_at` | ✅ |
| Unidad orgánica origen | `area_id` (origen en flow) | ✅ |
| Remitente / destinatario | `sender` / `recipient` | ✅ |
| Asunto | `subject` | ✅ |
| Folios | `folio_count` | ✅ |
| Nivel de acceso | `access_level` | ✅ |
| **CUO** (código único operación) | — | ❌ (para PIDE) |
| **Firma(s)** (info Anexo 10) | vía `archivos` + `signature_settings` | Parcial |

---

## 11. Firma digital — requisitos técnicos (Anexo 10 MGD)

Verificar que `PadesSigningService` cumpla (según Anexo 10 del MGD):

| Requisito | Valor exigido | Verificar |
|---|---|---|
| Formato | PDF v1.7 (ISO 32000-1) | ⬜ |
| Página | A4 vertical | ⬜ |
| Firma | válida en marco IOFE | ⬜ |
| Formatos de firma | **PAdES-B y PAdES-T** (mínimo) | ⬜ |
| Algoritmo de resumen | **SHA-256** | ⬜ |
| Algoritmo de firma | SHA2withRSA | ⬜ |
| Tipo de firma | Approval (actualización incremental) | ⬜ |
| PDF no cifrado, sin adjuntos embebidos | sí | ⬜ |
| Leyenda de copia auténtica imprimible + URL verificación | sí (Art. 25 DS 070-2013-PCM) | ⬜ |

La `signature_settings` (singleton con `show_qr`) ya permite el QR de verificación
que exige la leyenda de copia auténtica.

---

## 12. Interoperabilidad PIDE

Fuera del alcance inmediato, pero para homologación plena (MGD-Interoperabilidad v2.0):

- Tablas `iotdtc_despacho`, `iotdtc_recepcion`, `iotdtm_doc_externo`,
  `iotdtd_doc_principal`, `iotdtd_anexo`.
- **CUO** (Código Único de Operación) para trazabilidad interinstitucional.
- Estados MGD: `P` pendiente, `E` enviado, `R` recepcionado, `O` observado, `S` subsanado.
- Cliente/servidor SOAP (`wsiotramite`) con IP pública.
- Endpoint público de descarga de anexos por CUO (`vurldocanx`).

Mapeo de estados internos → MGD para despacho interinstitucional:

| hal-docs | MGD |
|---|---|
| `para_despacho` / `derivado` | `P` / `E` |
| `en_proceso` (recepcionado) | `R` |
| `devuelto` / observado | `O` |
| subsanado | `S` |

---

## 13. IA en gestión documental (estado del arte PE)

La adopción de IA en el Estado peruano **depende de la estandarización documental y
de metadatos** (por eso este documento es prerequisito de cualquier IA). Casos reales:

| Iniciativa | Entidad | Uso de IA |
|---|---|---|
| **Proyecto ModServ / MODSERV** (desde 2023) | Tribunal del Servicio Civil — SERVIR | Modelos de lenguaje (LLM) para automatizar la gestión documentaria (clasificación, apoyo a la resolución) |
| **"¿Cumple o no cumple?"** (2025) | SERVIR | IA para asistir la revisión documental y contractual (Ley 32069) |
| **Catálogo de Aplicaciones con IA en el Estado Peruano** (2026) | PCM-SGTD | Registro oficial de iniciativas de IA por entidad |
| **SISVAP** (2025) | Sector agrario | IA para planificación y seguridad alimentaria |
| Tesis "Gestión documental basada en IA para gobiernos locales" | Academia (UCV) | Clasificación automática de documentos |
| OCR + clasificación automática | Proveedores privados | Digitalización masiva, extracción de datos |

**Lecciones (artículo ENAP/SERVIR, Garfias 2025):** los mayores desafíos no son el
modelo, sino la **estandarización documental**, la **integración con sistemas
existentes** y el **factor humano**.

### Oportunidades de IA en hal-docs (habilitadas por la estandarización)

| Función | Dónde encaja |
|---|---|
| **Clasificación automática** de tipo documental y área destino | al registrar / en Mesa Virtual |
| **Sugerencia de asignación** (assignee) por carga y especialidad | `Assignments::ResolveService` |
| **Extracción de metadatos** (OCR + NER) de PDFs escaneados | al adjuntar `archivos` |
| **Resumen / sumilla automática** del asunto | registro de documento |
| **Detección de duplicados** y expedientes relacionados | `document_bundles` |
| **Asistente de redacción** de proyectos de respuesta | emisión |

> Nota de gobernanza: cualquier IA debe respetar la **Política Nacional de
> Transformación Digital al 2030** y la normativa de protección de datos; la
> decisión final (firma, resolución) permanece en el servidor público (human-in-the-loop).

---

## 14. Checklist de cumplimiento

- [ ] `document_assignments` (asignación a usuario) — B1
- [ ] Derivación en dos fases + estado `por_recepcionar` — B2
- [ ] `task_type` / proveído en asignación y flow — B3
- [ ] Estado `para_despacho` + acción Visto Bueno — B4
- [ ] `drafted_by` / `signed_by` (redactor ≠ firmante) — B5
- [ ] `delegations` (encargatura) — B6
- [ ] Acciones "Eliminar Derivación" y "Devolver a En Proceso" — B7
- [ ] Metadatos MGD completos (+ CUO futuro) — B8
- [ ] Verificar firma PAdES-B/T + SHA-256 + leyenda copia auténtica — §11
- [ ] (Futuro) Capa PIDE `iotdtc_*` + CUO + SOAP — B9

---

## 15. Fuentes

- MGD — R.S. 001-2017-PCM/SEGDI y MGD-Interoperabilidad v2.0 (SEGDI/PCM).
- R.S. 002-2022-PCM/SGTD — firma de documentos administrativos.
- Manuales SISGEDO (GORE Lambayeque) y SGD (SERVIR/Contraloría/INS) — ver
  [flujo-actores-instituciones-peru.md](flujo-actores-instituciones-peru.md).
- PCM — Catálogo de Aplicaciones con IA en el Estado Peruano (2026):
  https://www.gob.pe/institucion/pcm/informes-publicaciones/6879780-catalogo-de-aplicaciones-con-inteligencia-artificial-en-el-estado-peruano
- Garfias Dávila, M. (2025). *La inteligencia artificial en la gestión pública: una
  experiencia de implementación progresiva en el Tribunal del Servicio Civil.* Saber
  Servir (ENAP-SERVIR), N.º 14: https://revista.enap.edu.pe/index.php/ss/article/view/209
- Política Nacional de Transformación Digital al 2030 (PCM).
- Esquema base: `db/schema.rb` (versión 2026_07_08_000001).
