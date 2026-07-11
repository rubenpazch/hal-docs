# Propuesta de configuración — Roles, Usuarios, Membresías y Permisos (HAL)

> Propuesta de cómo configurar el STD `hal-docs` para el **Hospital Antonio
> Lorena del Cusco**, derivada de [hospital-antonio-lorena-investigacion.md](hospital-antonio-lorena-investigacion.md).
> Cubre las cuatro piezas de configuración del sistema: **áreas, roles de
> sistema, usuarios/membresías y permisos de menú**.

---

## 0. Principio de diseño: dos capas independientes

| Capa | Qué define | Construcción en el sistema |
|---|---|---|
| **Rol de sistema** | Qué páginas del menú ve el usuario | `users.role` + `role_permissions` |
| **Membresía + cargo** | Qué función cumple en el flujo del documento | `area_memberships.position_role` |

Un usuario tiene **un** rol de sistema y **una membresía por área** (con su cargo).
Ej.: la jefa de Oncología es rol de sistema `manager` y cargo `jefe` en el área
Oncología.

---

## 1. Áreas (estructura del ROF)

Tipos disponibles: `gerencia`, `departamento`, `equipo`, `unidad`.

| Área | Tipo | Área padre |
|---|---|---|
| Dirección Ejecutiva | `gerencia` | — |
| Mesa de Partes / Área de Trámite Documentario | `unidad` | Dirección Ejecutiva |
| Órgano de Control Interno (OCI) | `departamento` | Dirección Ejecutiva |
| Oficina de Gestión de la Calidad | `departamento` | Dirección Ejecutiva |
| Oficina de Inteligencia Sanitaria | `departamento` | Dirección Ejecutiva |
| Unidad de Epidemiología | `unidad` | Of. Inteligencia Sanitaria |
| Unidad de Estadística e Informática (UETIT / TI) | `unidad` | Of. Inteligencia Sanitaria |
| Oficina de Planeamiento y Presupuesto | `departamento` | Dirección Ejecutiva |
| Unidad de Asesoría Legal | `unidad` | Of. Planeamiento y Presupuesto |
| Oficina de Administración | `departamento` | Dirección Ejecutiva |
| Unidad de Gestión de Recursos Humanos | `unidad` | Of. Administración |
| Unidad de Economía | `unidad` | Of. Administración |
| Unidad de Logística | `unidad` | Of. Administración |
| Unidad de Control Patrimonial | `unidad` | Of. Administración |
| Unidad de Mantenimiento y Servicios Generales | `unidad` | Of. Administración |
| Oficina de Convenios, Seguros y Referencias | `departamento` | Dirección Ejecutiva |
| Oficina de Investigación, Docencia y Capacitación | `departamento` | Dirección Ejecutiva |
| Unidad de Comunicaciones e Imagen Institucional | `unidad` | Dirección Ejecutiva |
| Departamento de Medicina | `departamento` | Dirección Ejecutiva |
| Departamento de Cirugía | `departamento` | Dirección Ejecutiva |
| Departamento de Pediatría | `departamento` | Dirección Ejecutiva |
| Departamento de Gineco-Obstetricia | `departamento` | Dirección Ejecutiva |
| Departamento de Oncología | `departamento` | Dirección Ejecutiva |
| Departamento de Anestesiología | `departamento` | Dirección Ejecutiva |
| Departamento de Odontoestomatología | `departamento` | Dirección Ejecutiva |
| Departamento de Emergencia y Cuidados Críticos | `departamento` | Dirección Ejecutiva |
| Departamento de Apoyo al Diagnóstico | `departamento` | Dirección Ejecutiva |
| Departamento de Apoyo al Tratamiento | `departamento` | Dirección Ejecutiva |
| Departamento de Enfermería | `departamento` | Dirección Ejecutiva |
| Departamento de Medicina Física y Rehabilitación | `departamento` | Dirección Ejecutiva |

> Los **Servicios** de cada departamento (ej. Servicio de Medicina Interna,
> Servicio de Radioterapia Oncológica) se modelan como sub-áreas tipo `equipo`
> colgando de su departamento, cuando se requiera enrutamiento a ese nivel.

---

## 2. Roles de sistema

Dos roles **inmutables** (`is_system: true`) y presets/personalizados editables.

| Rol | `name` | Sistema | Propósito en el HAL |
|---|---|---|---|
| Administrador | `admin` | ✅ | Administración del STD → personal de **UETIT / TI**. |
| Mesa de Partes | `mesa_de_partes` | ✅ | Recepción de ingreso externo → **Secretaría de la Dirección**. |
| Gestor | `manager` | ❌ (preset) | **Jefes de Oficina/Departamento** y funcionarios de gestión. |
| Personal | `staff` | ❌ (preset) | **Personal operativo** (asistencial y administrativo). |
| Auditor *(propuesto)* | `auditor` | ❌ (personalizado) | **OCI**: consulta y control, solo lectura. |

---

## 3. Permisos de menú (matriz `page_key` × rol)

`page_keys`: `dashboard, tramites, documentos, pendientes, archivo, usuarios,
areas, tipos_doc, mis_certificados, mis_derivados, mesa_virtual_admin, accesos,
reportes, configuracion`.

| Página \ Rol | admin | manager | staff | mesa_de_partes | auditor |
|---|:--:|:--:|:--:|:--:|:--:|
| dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| tramites | ✓ | ✓ | ✓ | ✓ | ✓ |
| documentos | ✓ | ✓ | ✓ | ✓ | ✓ |
| pendientes | ✓ | ✓ | ✓ | ✓ | — |
| archivo | ✓ | ✓ | ✓ | ✓ | ✓ |
| usuarios | ✓ | ✓ | — | — | — |
| areas | ✓ | ✓ | — | — | — |
| tipos_doc | ✓ | — | — | — | — |
| mis_certificados | ✓ | ✓ | ✓ | ✓ | — |
| mis_derivados | ✓ | ✓ | ✓ | ✓ | — |
| mesa_virtual_admin | ✓ | ✓ | ✓ | ✓ | — |
| accesos | ✓ | ✓ | — | — | — |
| reportes | ✓ | ✓ | — | — | ✓ |
| configuracion | ✓ | — | — | — | — |

> `admin` = todo; `manager` = todo excepto `tipos_doc` y `configuracion`;
> `staff` y `mesa_de_partes` = operación documentaria + su bandeja; `auditor` =
> solo consulta (dashboard, trámites, documentos, archivo, reportes).

---

## 4. Cargos por área (`position_role`)

Definen la función en el flujo, independiente del rol de sistema.

| Cargo | `position_role` | Rol en el trámite |
|---|---|---|
| Jefe | `jefe` | Firma final; recibe lo dirigido a jefatura. |
| Coordinador | `coordinador` | Recepciona para el área, asigna, da Visto Bueno. |
| Operador de línea | `operador_linea` | Atiende y prepara documentos; escala. |
| Soporte | `soporte` | Apoyo administrativo; sin firma. |

### 4.1 Mapeo de cargos reales del HAL (Clasificador de Cargos 2025)

Los cargos oficiales del hospital se reducen a los cuatro `position_role` del STD:

| Grupo ocupacional | Cargos oficiales | `position_role` |
|---|---|---|
| **EC** — Empleado de Confianza | Director Ejecutivo, Director Adjunto | `jefe` |
| **SP-DS** — Directivo Superior | Jefe de Departamento / Servicio / Oficina / Unidad, Jefe del OCI | `jefe` |
| **SP-ES** — Especialista (supervisa) | Coordinadores, Responsables, Supervisores | `coordinador` |
| **SP-ES** — Especialista (atiende) | Especialista Administrativo, Abogado, Contador, Especialista en Sistemas/Estadística, Asistente Profesional | `operador_linea` |
| **SP-AP** — Apoyo | Técnico Administrativo I/II/III, Asistente Administrativo | `soporte` |

> El **Área de Trámite Documentario** (MOF Parte I) está a cargo de un
> *Especialista Administrativo II* → en el STD es el usuario con rol
> `mesa_de_partes` y cargo `operador_linea`.

Ejemplos representativos (nombres ilustrativos salvo autoridades públicas).

| Usuario | Área principal | Rol de sistema | Cargo (`position_role`) |
|---|---|---|---|
| Dr. Javier Cuno Vera (Director) | Dirección Ejecutiva | `admin` | `jefe` |
| Secretaría de Dirección | Mesa de Partes / Secretaría | `mesa_de_partes` | `operador_linea` |
| Ing. Katerine Huillca (UETIT) | Unidad de Estadística e Informática | `admin` | `jefe` |
| Jefe OCI | Órgano de Control Interno | `auditor` | `jefe` |
| Jefe de Administración | Oficina de Administración | `manager` | `jefe` |
| Analista de Logística | Unidad de Logística | `staff` | `operador_linea` |
| Coordinador de RR.HH. | Unidad de Gestión de RR.HH. | `staff` | `coordinador` |
| Asesor Legal | Unidad de Asesoría Legal | `manager` | `jefe` |
| Jefe de Oncología | Departamento de Oncología | `manager` | `jefe` |
| Coordinador Serv. Radioterapia | Departamento de Oncología | `staff` | `coordinador` |
| Médico oncólogo | Departamento de Oncología | `staff` | `operador_linea` |
| Secretaria de Oncología | Departamento de Oncología | `staff` | `soporte` |

> Un usuario puede tener **varias membresías** (ej. un jefe que también coordina
> un servicio). El **área principal** (`users.area_id`) es la que gobierna su
> bandeja por defecto.

---

## 6. Ejemplo de flujo completo (extremo a extremo)

Oficio externo de la DIRESA Cusco solicitando un informe a Oncología:

```mermaid
flowchart LR
  EXT[Oficio DIRESA] --> MP["Secretaría / Mesa de Partes<br/>rol mesa_de_partes · operador_linea"]
  MP -->|deriva al área| ONC["Depto. Oncología"]
  ONC -->|coordinador recepciona y asigna| OP["Médico oncólogo<br/>staff · operador_linea"]
  OP -->|prepara informe y escala| COORD["Coordinador de Servicio<br/>staff · coordinador → da V.B."]
  COORD -->|para firma| JEFE["Jefe de Oncología<br/>manager · jefe → firma"]
  JEFE -->|despacho| SAL[Respuesta firmada]
```

1. **Secretaría** (rol `mesa_de_partes`) registra y deriva al Departamento de Oncología.
2. El **coordinador** (cargo `coordinador`) recepciona y **asigna** al médico (`operador_linea`).
3. El médico prepara el informe y lo escala ("Para despacho").
4. El **coordinador da Visto Bueno**; el **jefe** (cargo `jefe`, rol `manager`) **firma**.
5. Trazabilidad completa en el flujo del documento, cumpliendo Ley 27444 y Gobierno Digital.

---

## 7. Plan de implementación sugerido

1. **Seed de áreas** con la estructura del ROF (jerárquica, sección 1).
2. **Roles**: `admin` y `mesa_de_partes` ya existen; `manager`/`staff` como presets;
   crear el rol personalizado `auditor` para el OCI.
3. **Permisos de menú** según la matriz de la sección 3.
4. **Usuarios y membresías** por área con su cargo (sección 5).
5. **Validación**: derivar un documento de prueba y verificar bandejas y flujo.

> **Ya implementado como seed ejecutable:** `bin/rails demo:seed` crea las
> áreas jerárquicas, el rol `auditor` con sus permisos y los usuarios/membresías
> de ejemplo (también trámites, documentos y certificados demo). Tareas por
> feature: `demo:areas`, `demo:users`, `demo:documentos`, `demo:tramites`,
> `demo:certificados`. Para revertir todo lo demo: `bin/rails demo:clear`.

> Referencia conceptual de roles y permisos: [roles-y-permisos.md](roles-y-permisos.md).
