# Flujo Documentario por Actores — Investigación de Sistemas Públicos del Perú

Investigación de cómo los sistemas de trámite documentario usados en instituciones
públicas peruanas resuelven el **enrutamiento de documentos por actores internos**
dentro de un área (operador de línea, coordinador, jefatura), la asignación
automática/manual, el visto bueno, la firma delegada y la continuidad por
encargatura.

- **Repositorio:** hal-docs
- **Propósito:** fundamentar el diseño de la capa intra-área (asignación a
  personas, no solo a áreas) con evidencia de sistemas reales en producción.
- **Estado:** investigación en curso.
- **Última actualización:** 2026-07-09

---

## Tabla de contenidos

1. [Problema que motiva la investigación](#1-problema-que-motiva-la-investigación)
2. [Sistemas identificados (en uso real)](#2-sistemas-identificados-en-uso-real)
3. [Conceptos peruanos clave](#3-conceptos-peruanos-clave)
4. [Modelo SISGEDO en detalle](#4-modelo-sisgedo-en-detalle)
5. [Modelo SGD en detalle](#5-modelo-sgd-en-detalle)
6. [Roles reales dentro de un área](#6-roles-reales-dentro-de-un-área)
7. [Escenarios ↔ mecanismo peruano equivalente](#7-escenarios--mecanismo-peruano-equivalente)
8. [Firma digital — hallazgos](#8-firma-digital--hallazgos)
9. [Marco normativo](#9-marco-normativo)
10. [Diferencia estructural con hal-docs](#10-diferencia-estructural-con-hal-docs)
11. [Recomendaciones para hal-docs](#11-recomendaciones-para-hal-docs)
12. [Fuentes](#12-fuentes)

---

## 1. Problema que motiva la investigación

Hoy `hal-docs` **deriva a áreas, no a personas**. `Document#area_id` y
`VirtualSubmission#to_area_id` apuntan a un `Area`. Cuando un documento llega a
"Contabilidad", queda en una bandeja de área — pero nadie decide *qué actor*
dentro del área lo trabaja.

Lo que se requiere son **dos niveles de enrutamiento**:

```mermaid
flowchart LR
  A[Otra área] -->|INTER-área: to_area_id, ya existe| C[Área Contabilidad]
  C -->|INTRA-área: NO existe todavía| O[Operador de línea]
  O --> K[Coordinador]
  K --> J[Jefatura]
```

El nivel inter-área ya existe. Falta **todo el nivel intra-área**: asignación a un
actor, roles funcionales dentro del área y flujos de aprobación por pasos.

### Escenarios a resolver

| # | Escenario | Asignación | Pasos | Firma |
|---|---|---|---|---|
| 1 | Área con 1 solo actor | fija | 1 | ese actor |
| 2 | Asignación automática al llegar | automática/semi-auto | 1 | asignado |
| 3 | Dirigido directo a jefatura | dirigida (rol jefe) | 1 | jefe |
| 4 | Operador → coordinador (VB) → jefatura | secuencial por roles | 3 | jefe |
| 5 | Operador valida/adjunta, jefe firma | operador prepara, escala | 2 | jefe |

---

## 2. Sistemas identificados (en uso real)

| Sistema | Origen / Quién lo usa | Notas |
|---|---|---|
| **SGD** (Sistema de Gestión Documental) | SERVIR, Contraloría (CGR), INS, universidades (UNAC, UNAP, UNAJ) | Estándar en Poder Ejecutivo / organismos |
| **SISGEDO** (Sistema de Gestión Documentaria) | GORE Lambayeque (creador); cedido a GORE Áncash, municipalidades, UGELs, SATH Tacna, UNH | Estándar de facto en gobiernos regionales y locales |
| **SGD Cero Papel** | Universidades públicas (UNAJ) | Variante universitaria |
| **STD IGP** | Instituto Geofísico del Perú | Ya referenciado en `reglas-sistema-tramite.md` |

> **Dato clave:** SISGEDO es el patrón más replicado a nivel subnacional (regiones,
> municipios, UGELs). SGD es el estándar en el Ejecutivo y organismos autónomos.

---

## 3. Conceptos peruanos clave

Estos conceptos ya resuelven el problema de enrutamiento por actores:

### 3.1 Recepción con selección de usuario (SISGEDO)
El documento llega **al área**, pero al recepcionarlo se **elige el usuario** que
lo atenderá. Enrutamiento inter-área + **asignación intra-área en la recepción**
(patrón *pull*: alguien del área toma y asigna).

> *"recepcionar los documentos que están llegando... debemos ingresar el Reg. de
> Documento y/o elegir el usuario que corresponda"* — Manual SISGEDO (SATH)

### 3.2 Encargatura / Titular (SGD)
Mecanismo para **delegar temporalmente** la bandeja y funciones de un actor
(ej. jefe de vacaciones → un encargado recibe su bandeja y su capacidad de firma).
Resuelve la continuidad cuando el firmante no está.

### 3.3 Emisión Personal vs Institucional (SGD)
- **Emisión personal** → el actor firma con su propio certificado digital;
  numeración propia + iniciales del servidor.
- **Emisión institucional** → sale a nombre del área/jefatura.

Mapea el escenario 5 (operador prepara, jefe firma): **firmante distinto del
redactor**.

### 3.4 Visto Bueno (VB) — el paso del coordinador (SGD)
El **VB es una acción/estado intermedio** entre elaboración y firma final. Aparece
cuando el documento está en estado **"PARA DESPACHO"**. Es exactamente el flujo
`operador → coordinador (da VB) → jefe (firma)`. El VB **no es la firma** — es la
aprobación previa.

### 3.5 Estado "PARA DESPACHO"
Estado intermedio: el documento está listo pero **aún no despachado/firmado**. Es
el buffer donde ocurren el VB y la firma. `hal-docs` no tiene este estado.

### 3.6 Bandejas (SGD)
| Bandeja | Contenido |
|---|---|
| **Recepción** | Documentos que llegan al actor/área para atender |
| **Emisión** | Documentos que el actor produce/despacha |
| **Personal** | Documentos emitidos a título personal del servidor |

### 3.7 Verbos operativos (SISGEDO)
Ciclo canónico: **recepcionar, registrar, clasificar, derivar, atender, archivar**.
Nota: **"derivar" ≠ "atender"** (derivar = mandar a otro; atender = trabajar/responder).

---

## 4. Modelo SISGEDO en detalle

> Fuente: Manual de Usuario SISGEDO 1.5 / 2.0 (Gobierno Regional Lambayeque / OFTI).
> Es el sistema más replicado en gobiernos regionales, municipios y UGELs del Perú.

### 4.1 Concepción del sistema — tres estados operativos

El documento (llamado **expediente**) vive en tres estados que el sistema controla
**a nivel de oficina Y a nivel de usuario** simultáneamente:

| Estado | Definición (textual del manual) |
|---|---|
| **En Proceso** | Expedientes registrados o recibidos en una oficina, a la espera de ser atendidos |
| **Por Recepcionar** | Expedientes derivados de una oficina a otra, **pendientes de ser recibidos** por la última. Al recibirlos pasan a *En Proceso* |
| **Archivados / Procesados** | Expedientes ya atendidos y archivados |

> *"Esta estructura es controlada por el sistema tanto **a nivel de oficina como de
> usuario**. Es decir controla cuáles y cuántos son los documentos que un usuario u
> oficina tiene en proceso, por recibir y archivados."*

**Hallazgo central:** SISGEDO **ya modela el enrutamiento a nivel de usuario**, no
solo de oficina. Cada usuario tiene su propia bandeja de "En Proceso", "Por
Recepcionar" y "Archivados", *dentro* de la bandeja de su oficina.

### 4.2 Modelo de dos fases: Derivar → Recepcionar

La diferencia estructural más importante con `hal-docs`: la transferencia es en
**dos fases con confirmación explícita del receptor**, no instantánea.

```mermaid
sequenceDiagram
  participant O1 as Oficina/Usuario A
  participant SYS as SISGEDO
  participant O2 as Oficina/Usuario B
  O1->>SYS: Derivar (Añadir destinos) + Grabar Derivaciones
  Note over SYS,O2: Estado "POR RECEPCIONAR" (se muestra en verde)
  O2->>SYS: Recepcionar + Grabar Recepción
  Note over O2: Pasa a "EN PROCESO" del receptor
```

- Mientras no se recepciona, el documento aparece **en verde** (derivado pero no
  recibido). El emisor puede **Eliminar Derivación** si se equivocó.
- Solo tras **Grabar Recepción** el documento entra a *En Proceso* del receptor y
  este puede operarlo.
- Esto equivale a la acción **Aceptar** del STD IGP (ver `reglas-sistema-tramite.md` §5).

### 4.3 Regla de propiedad ("en su poder")

> *"El sistema solo le permitirá efectuar alguna operación con estos documentos
> siempre y cuando estén en su poder; es decir sólo podrá **visualizar** qué
> documentos tienen en proceso otros usuarios de su misma oficina, pero **no podrá
> efectuar ninguna operación** con estos."*

Regla clave de autorización intra-oficina:
- **Visibilidad** = todos los de la oficina.
- **Operación** = solo quien lo tiene "en su poder" (asignado).
- **Editar** = solo el usuario que registró el documento.

### 4.4 Operaciones sobre un expediente (barra de acciones)

| Acción | Descripción | ¿Existe en hal-docs? |
|---|---|---|
| **Nuevo Documento** | Registrar; puede derivarse en el mismo acto | ✅ (registrar) |
| **Editar** | Corregir datos — solo el registrador | Parcial |
| **Detalle** | Ver todos los campos | ✅ |
| **Derivar** | Enviar a oficina(s) destino; original o copia; con *acciones* | ✅ (a área, sin fases) |
| **Recepcionar** | Confirmar recepción de lo derivado | ❌ |
| **Eliminar Derivación** | Revertir derivación antes de recepción | ❌ |
| **Adjuntar** | Agrupar expedientes en un contenedor | Parcial (attachments) |
| **Archivar** | Cerrar a un *archivador* (catálogo) | ✅ (archivado) |
| **Devolver a En Proceso** | Reabrir un archivado | ❌ (falta "revertir") |

### 4.5 Derivación con "Acciones" (proveído)

> *"Finalmente en el campo **Acciones** debe indicar las acciones que deberá
> efectuar con el documento la oficina destino a la cual deriva."*

Cada derivación lleva:
- **Forma**: original o copia.
- **Destino**: dependencia/oficina (uno o varios).
- **Detalle**: nota de destino.
- **Acciones**: instrucción tipada para el receptor (equivale al *proveído* /
  "acción" de Quipux: *por revisión, para atención, para conocimiento, para VB…*).
- Flujo transaccional: **Añadir** (lista temporal) → **Grabar Derivaciones** (persiste).

Esto es exactamente el `task_type` que discutimos: la instrucción viaja con la
derivación y le dice al actor destino **qué hacer**.

### 4.6 Adjuntar / expediente contenedor

> *"Esta opción le sirve cuando desea adjuntar uno o varios expedientes en otro…
> permitiendo que se efectúen las operaciones sólo ya en el expediente contenedor."*

Modelo de **agrupación**: varios expedientes se adjuntan a un **contenedor**; a
partir de ahí se opera solo el contenedor, pero con el check *"Ver adjuntados"* se
puede procesar cada uno por separado. `hal-docs` tiene `document_bundle` /
`bundle_archivo` — mismo concepto, formalizarlo como "expediente contenedor".

### 4.7 Numeración y origen

- **Correlativo automático por tipo de documento**; la primera vez se puede fijar
  el número inicial, luego es **inmutable** (coincide con Ley 25323 art. 5°-b).
- **Origen**: `Interno` / `Externo`. Para externo pide Unidad Orgánica, Detalle,
  quién **Firma** y **Cargo** del firmante.
- **Tipo**: documento **personal** vs **institucional**.

---

## 5. Modelo SGD en detalle

> Fuente: SGD SERVIR / Contraloría / INS (8 módulos).

### 5.1 Bandejas

| Bandeja | Contenido |
|---|---|
| **Recepción** | Documentos que llegan al actor/área |
| **Emisión** | Documentos que el actor produce/despacha |
| **Personal** | Documentos emitidos a título personal del servidor (certificado propio) |

### 5.2 Ciclo de emisión con Visto Bueno y firma

```mermaid
flowchart LR
  E[Elaborar/Proyectar] --> PD[Estado: PARA DESPACHO]
  PD --> VB[Visto Bueno - coordinador]
  VB --> F[Firma digital - jefe/titular]
  F --> D[Despacho / Deriva]
```

- El **ícono VB aparece solo en estado "PARA DESPACHO"** → el VB es un paso
  intermedio explícito, distinto de la firma.
- **Emisión personal**: numeración propia + iniciales del servidor + su firma digital.
- **Referencias**: un documento puede referenciar al que lo origina.
- **Anexos**: se anexan y **se firman por separado**; el anexo firmado se re-sube.
- **Seguimiento**: trazabilidad completa del documento.

### 5.3 Encargatura / Titulares

Mecanismo formal de **delegación temporal**: cuando el titular no está, un
encargado asume su bandeja y su capacidad de firma. Es un requisito operativo real
de las instituciones públicas, no opcional.

### 5.4 Firma

- **ReFirma PDF (RENIEC)** — herramienta gratuita estándar.
- Componente de firma en navegador (**ClickOnce / plugin Logalty**, Edge/IE) —
  arquitectura legacy. `hal-docs` con PAdES server-side es más moderno.
- Regulado por **R.S. N° 002-2022-PCM/SGTD**.

---

## 6. Roles reales dentro de un área

| Rol | Función real | ¿Firma? |
|---|---|---|
| **Jefe / Titular** | Firma institucional, VB final, designa suscriptores | ✅ |
| **Encargado** | Suplente temporal del titular (encargatura) | ✅ (delegado) |
| **Coordinador** | Da Visto Bueno intermedio antes de la jefatura | VB (no firma) |
| **Especialista / Operador de línea** | Elabora, revisa validez, adjunta, proyecta | Emisión personal |
| **Secretaria / Mesa de partes** | Recibe, recepciona y asigna al usuario que corresponda | ❌ |
| **Solo lectura** | Consulta / seguimiento | ❌ |

---

## 7. Escenarios ↔ mecanismo peruano equivalente

| Escenario hal-docs | Mecanismo peruano equivalente |
|---|---|
| 1. Área con 1 actor | Recepción auto-asigna al único usuario |
| 2. Asignación automática al llegar | Recepción SISGEDO: mesa/secretaria "elige el usuario" (semi-auto) |
| 3. Dirigido a jefatura directa | Documento con destino = titular; entra a su bandeja de recepción |
| 4. Operador → coordinador (VB) → jefe | Flujo de VB en estado PARA DESPACHO |
| 5. Operador prepara, jefe firma | Emisión con firmante ≠ redactor |
| Continuidad (jefe ausente) | Encargatura |
| Adjuntar en cada paso | Anexos + referencias por derivación/atención; expediente contenedor |

---

## 8. Firma digital — hallazgos

- **ReFirma PDF (RENIEC)** — herramienta gratuita estándar para firmar PDFs.
  `hal-docs` usa `PadesSigningService` (server-side), enfoque más moderno.
- Los SGD firman en el navegador vía **componente ClickOnce / plugin Logalty**
  (Edge/IE) — arquitectura legacy.
- Se firman también **anexos** por separado; el anexo firmado se sube al repositorio.
- **R.S. N° 002-2022-PCM/SGTD** regula la firma de documentos administrativos en el SGD.

---

## 9. Marco normativo

Adicional a lo listado en `reglas-sistema-tramite.md`:

- **R.S. N° 002-2022-PCM/SGTD** — firma de documentos administrativos en el SGD.
- **Modelo de Gestión Documental (MGD) — SEGDI** — define la gestión documental
  como *"recepción, emisión, despacho y archivo"* (4 procesos).
- Las universidades usan directivas internas que replican el MGD.

---

## 10. Diferencia estructural con hal-docs

```mermaid
flowchart LR
  subgraph PE[Sistemas peruanos SGD/SISGEDO]
    A1[Llega al ÁREA] --> A2[Recepción: elige USUARIO]
    A2 --> A3[Usuario atiende/proyecta]
    A3 --> A4[Coordinador da VB]
    A4 --> A5[Jefe firma: PARA DESPACHO]
    A5 --> A6[Despacho/deriva]
  end
  subgraph HAL[hal-docs actual]
    B1[Llega al ÁREA] --> B2[Cambia estado/deriva a otra área]
  end
```

Falta la capa **Recepción → Asignación a usuario → VB → Firma** dentro del área.
En los sistemas peruanos es el núcleo, no un extra.

### Brechas concretas confirmadas por la investigación

| Brecha | Evidencia | Impacto |
|---|---|---|
| Derivación instantánea (sin fase de recepción) | SISGEDO usa 2 fases: Derivar → Recepcionar | El receptor no confirma; no hay estado "por recibir" |
| Enrutamiento solo a área (no a usuario) | SISGEDO controla a nivel oficina **y usuario** | No se puede asignar a un actor concreto |
| Sin estado `para_despacho` | SGD: el VB solo aparece en "PARA DESPACHO" | No hay buffer para VB + firma |
| Sin acción tipada (proveído) en la derivación | SISGEDO: campo "Acciones"; Quipux: acciones | El destino no sabe *qué hacer* |
| Sin encargatura | SGD: Encargatura/Titulares | No hay continuidad si el firmante falta |
| Sin "devolver a en proceso" / revertir | SISGEDO: "Devolver a En Proceso" | No se puede reabrir un archivado |
| Firmante = redactor (implícito) | SGD: emisión personal vs institucional | No modela "operador prepara, jefe firma" |

---

## 11. Recomendaciones para hal-docs

1. **Adoptar el modelo de dos fases** `derivar → recepcionar` con estado
   intermedio "por recepcionar" (confirmación explícita del receptor). Es el patrón
   dominante en el Estado peruano (SISGEDO + STD IGP "Aceptar").
2. **Enrutar a nivel usuario dentro del área** (modelo `Assignment`), replicando la
   regla SISGEDO: *visibilidad de toda la oficina, operación solo del que lo tiene
   "en su poder"*.
3. **Añadir estado `para_despacho`** entre elaboración y firma (buffer para VB + firma).
4. **Derivación con "acción" tipada** (proveído): `por_revision`, `para_atencion`,
   `para_vb`, `para_firma`, `para_conocimiento`. Viaja con cada derivación.
5. **VB como acción distinta de la firma** (`task_type: visto_bueno` vs `firma`).
6. **Separar redactor de firmante** (emisión personal vs institucional).
7. **Implementar Encargatura** (delegación temporal de bandeja + capacidad de firma).
8. **Acción "Eliminar Derivación"** (revertir antes de recepción) y **"Devolver a
   En Proceso"** (reabrir archivado).
9. **Formalizar "expediente contenedor"** sobre `document_bundle` para agrupar y
   operar en bloque, con opción de procesar adjuntos por separado.
10. **Adoptar el vocabulario peruano**: `recepcionar`, `derivar`, `atender`,
    `dar VB`, `despachar` — facilita adopción por usuarios que ya conocen SGD/SISGEDO.

---

## 12. Fuentes

- SGD — Contraloría General de la República: https://infosgd.contraloria.gob.pe/
- Manuales SGD — Instituto Nacional de Salud (8 módulos): https://www.gob.pe/institucion/ins/informes-publicaciones/6553162-manuales-del-sistema-de-gestion-documental-sgd
- SGD — SERVIR (manuales y videotutoriales): https://sites.google.com/servir.gob.pe/sgd-manules/
- Manual SISGEDO V3.0 — Municipalidad de José Leonardo Ortiz: https://munijlo.gob.pe/web/archives_load/manuales/MANUAL-SISGEDO-V3.0-MDJLO.pdf
- Manual SISGEDO — SATH Tacna: https://www.sath.gob.pe/pdf/manual_sisgedo_sath.pdf
- Manual SISGEDO — UGEL Recuay: https://www.ugelrecuay.edu.pe/documentos/MANUAL%20SISGEDO%20-%20UGEL%20RECUAY.pdf
- SGD Cero Papel — UNAJ: https://portal.unaj.edu.pe/sites/default/files/2025-06/SGD_Cero-Papel_2025_v1.pdf
- Manual SISGEDO 2.0 — GORE Lambayeque/OFTI (texto completo vía Studocu): https://www.studocu.com/pe/document/universidad-tecnologica-del-peru/psicologia-organizacional/manual-de-usuario-sisgedo-200-guia-practica-para-usuarios/149051265
- Manual SISGEDO 1.5 — GORE Lambayeque (texto completo vía Studocu): https://www.studocu.com/pe/document/universidad-alas-peruanas/marketing-administrativa/manual-de-usuario-sisgedo-1/13352925
- ReFirma PDF — RENIEC: https://dsp.reniec.gob.pe/refirma_suite/pdf/web/main.jsf
