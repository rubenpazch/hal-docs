# Investigación — Hospital Antonio Lorena del Cusco (HAL)

> Insumo para el diseño del Sistema de Trámite Documentario (STD) `hal-docs`.
> Recopila la documentación oficial pública del hospital y los hallazgos sobre
> cómo gestionan hoy la documentación y cómo está organizada la institución.
>
> - **Entidad:** Hospital Antonio Lorena del Cusco (HAL) — Nivel III-1.
> - **Fuentes:** Portal institucional y Portal de Transparencia Estándar del Estado.
> - **Fecha de investigación:** 2026-07-10.
> - **Estado:** documentación oficial abundante, publicada como PDF **escaneado**
>   (imagen); el texto citado aquí proviene de OCR.

---

## 1. Fuentes consultadas

| Fuente | URL |
|---|---|
| Portal institucional | https://hospitalantoniolorena.gob.pe/ |
| Documentos de gestión | https://hospitalantoniolorena.gob.pe/documentos-gestion/ |
| Portal de Transparencia Estándar (entidad 13471) | https://www.transparencia.gob.pe/enlaces/pte_transparencia_enlaces.aspx?id_entidad=13471 |

## 2. Documentos de gestión publicados

Todos están disponibles pero **escaneados como imagen** (requieren OCR para leerse).

| Documento | Contenido | Págs. |
|---|---|---|
| **ROF** — Reglamento de Organización y Funciones | Estructura orgánica y funciones por órgano/unidad | 66 |
| **MOF** — Manual de Organización y Funciones (Partes I, II, III) | Funciones por cargo específico | 320+ |
| **Organigrama** | Árbol estructural (Nivel III-1) | 1 |
| **Clasificador de Cargos 2025** | Catálogo de cargos/plazas | 102 |
| **TUPA** | Procedimientos administrativos del ciudadano | 66 |
| **Mapa de Procesos 2024** | Mapa de procesos institucional | 146 |
| **MAPRO** (Planeamiento, Logística, Calidad, Estadística, Comunicaciones, Patrimonio, Anatomía Patológica, Farmacia) | Manuales de procedimientos por oficina | — |
| **POI 2024, PEI** | Planes institucionales | — |

## 3. Hallazgos clave sobre gestión documental

### 3.1 El trámite documentario: función de Dirección con un Área operativa
El **ROF** ubica el trámite documentario como **función de la Dirección
Ejecutiva** (Art. 7°):

> «Conducir y registrar el sistema de trámite documentario interno y externo del
> hospital; y custodiar el acervo documentario de la institución.»

> «Establecer la oportunidad y seguridad en el flujo y registro de la
> documentación oficial, y dar cumplimiento a las normas pertinentes.»

El **MOF (Parte I)** sí detalla, dentro de la Dirección, un **«Área de Trámite
Documentario»** (junto a Secretaría), a cargo de un **Especialista Administrativo
II** (código P4-05-338-2). Sus funciones **calcan el diseño del STD** (OCR):

> a) «Recepcionar, verificar y registrar los documentos que ingresan por trámite
> documentario al Hospital Antonio Lorena.»
> b) «Registrar en libros de cargo los documentos… remitidos por correo o
> enviados a otras instituciones.»
> c) «Recepcionar, despachar, tramitar y distribuir la correspondencia interna y
> externa.»
> d) «Proporcionar información a los usuarios sobre el trámite, ubicación y
> situación de sus documentos.»
> e) «Llevar el archivo de registro de documentos, clasificados en activo y
> pasivo.»
> g) «Efectuar el seguimiento de todos los documentos que ingresan en el registro
> de trámite documentario.»
> k) «Conducir con recelo y reserva los documentos… confidenciales y/o de
> reserva.»

→ Este es exactamente el rol **`mesa_de_partes`** del STD: recepción, registro,
derivación, seguimiento y reserva. Hoy se hace de forma **manual** (libros de
cargo) + la Mesa de Partes Virtual por correo.

### 3.2 Ya existe una Mesa de Partes Virtual (semi-manual)
- El portal ofrece el servicio **"Mesa de Partes Virtual"** ("Presenta tus
  documentos y trámites de forma virtual").
- En el Portal de Transparencia figura el correo institucional
  **`mesadepartesvirtual@hospitalantoniolorena.gob.pe`**, a cargo de la
  responsable de acceso a la información.
- Es decir: hoy reciben documentos externos por correo/formulario, **sin flujo
  interno de derivación, asignación por actor ni trazabilidad** — exactamente el
  vacío que el STD `hal-docs` viene a cubrir.

### 3.3 La Unidad de TI está identificada (dónde vive el `admin` del sistema)
El ROF (Art. 18°) define la **Unidad de Estadística e Informática, Tecnología
Informática y Telecomunicaciones (UETIT)**, dependiente de la Oficina de
Inteligencia Sanitaria. Funciones (OCR):

> «Brindar el soporte informático y de telecomunicación para la integración de
> los sistemas organizacionales.»
> «Establecer y mantener la seguridad, integración y operatividad de las redes de
> información y bases de datos institucionales.»
> «Lograr la provisión de servicios informáticos, sistemas de información,
> telecomunicaciones… en el ámbito institucional.»

→ Es el área natural para el rol **`admin`** del STD.

### 3.4 Marco legal que rige los trámites
Del Portal de Transparencia (marco legal de la entidad):

- **Ley N.° 27444** — Ley del Procedimiento Administrativo General (TUO DS 004-2019-JUS).
- **Ley N.° 27806** — Ley de Transparencia y Acceso a la Información Pública.
- **D. Leg. N.° 1412** — Ley de Gobierno Digital.
- **D.U. N.° 007-2020** — Marco de Confianza Digital.

Implicancias para el STD: expediente electrónico, **plazos** de atención, **firma
digital** y trazabilidad son requisitos normativos, no opcionales.

## 4. Organización oficial (extraída del ROF)

Estructura hasta el **tercer nivel** organizacional (Art. 6°).

```
Dirección Ejecutiva  (Órgano de Dirección; opera el trámite documentario vía Secretaría)
├─ Comité de Gestión Institucional (CGI — órgano consultivo)
├─ Órgano de Control Interno (OCI — depende de la Contraloría)
├─ Oficina de Gestión de la Calidad
├─ Oficina de Inteligencia Sanitaria
│   ├─ Unidad de Epidemiología, Salud Ambiental y Ocupacional
│   └─ Unidad de Estadística e Informática, Tecnología Informática (UETIT) ← TI
├─ Oficina de Planeamiento y Presupuesto
│   └─ Unidad de Asesoría Legal
├─ Oficina de Administración
│   ├─ Unidad de Gestión de Recursos Humanos
│   ├─ Unidad de Economía
│   ├─ Unidad de Logística
│   ├─ Unidad de Control Patrimonial
│   └─ Unidad de Mantenimiento y Servicios Generales
├─ Oficina de Convenios, Seguros y Referencias
├─ Oficina de Investigación, Docencia y Capacitación
├─ Unidad de Comunicaciones e Imagen Institucional
└─ Órganos de Línea — Departamentos asistenciales (cada uno con sus Servicios):
   Medicina · Cirugía · Pediatría · Gineco-Obstetricia · Oncología ·
   Anestesiología, Analgesia y Reanimación · Odontoestomatología ·
   Emergencia y Cuidados Críticos · Apoyo al Diagnóstico · Apoyo al Tratamiento ·
   Enfermería · Medicina Física y Rehabilitación
```

### Autoridades (Portal de Transparencia)
- **Director Ejecutivo:** Dr. Javier Cuno Vera.
- **Responsable del Portal de Transparencia:** Ing. Katerine Huillca Apaza (UETIT).
- **Responsable de acceso a la información:** Lic. Estela Chacón Ortega
  (`mesadepartesvirtual@`).

### Cargos oficiales (Clasificador de Cargos 2025)
Grupos ocupacionales (OCR del Clasificador), que se mapean a los cargos del STD:

| Grupo | Cargos | → `position_role` |
|---|---|---|
| **EC** (Empleado de Confianza) | Director Ejecutivo, Director Adjunto | `jefe` |
| **SP-DS** (Directivo Superior) | Jefe de Departamento / Servicio / Oficina / Unidad, Jefe del OCI | `jefe` |
| **SP-ES** (Especialista) | Especialista Administrativo, Abogado, Contador, Especialista en Desarrollo Informático / Sistemas / Telecomunicación / Estadística, Asistente Profesional | `operador_linea` (o `coordinador` si supervisa) |
| **SP-AP** (Apoyo) | Técnico Administrativo I/II/III, Asistente Administrativo | `soporte` |

## 5. Conclusión

El HAL cuenta con documentación de gestión completa y **ya practica una gestión
documental semi-manual** (Mesa de Partes Virtual por correo, sin flujo interno).
El STD `hal-docs` encaja en ese vacío aportando enrutamiento inter-área,
asignación por actor (SISGEDO "elegir usuario"), visto bueno, firma digital y
expediente electrónico, respetando la Ley 27444 y Gobierno Digital.

> **Propuesta de configuración** derivada de esta investigación:
> ver [propuesta-configuracion-hal.md](propuesta-configuracion-hal.md).

## 6. Nota metodológica
Los PDFs oficiales son escaneos (imagen). El texto citado se obtuvo por OCR
(tesseract). Se procesaron por OCR: **ROF** (completo), **MOF Parte I** (sección
administrativa/trámite documentario) y **Clasificador de Cargos 2025**. Pendiente
de OCR dirigido: **Mapa de Procesos / MAPRO** (flujo documentario actual
detallado) y MOF Partes II–III (cargos asistenciales).
