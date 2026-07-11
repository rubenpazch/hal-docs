// Catálogo compartido de roles de sistema y cargos de área.
//
// Fuente única de verdad para la guía "Cómo funciona", el drawer de ayuda del
// formulario de usuarios y cualquier otra vista que documente qué hace cada
// rol/cargo. Basado en docs/roles-y-permisos.md y la investigación del HAL
// (docs/hospital-antonio-lorena-investigacion.md).

export interface RoleInfo {
  /** Identificador interno del rol (users.role) */
  name: string
  /** Nombre visible */
  label: string
  color: string
  bg: string
  /** Resumen de una línea */
  summary: string
  /** Qué hace y qué acceso otorga */
  detail: string
  /** Qué páginas del menú ve */
  access: string
  /** Ejemplo de quién lo tendría en el hospital */
  who: string
  /** true → rol protegido del sistema (no se elimina ni renombra) */
  system: boolean
}

export interface CargoInfo {
  /** Identificador interno (area_memberships.position_role) */
  value: string
  label: string
  summary: string
  detail: string
}

// ── Roles de sistema (controlan el acceso al menú) ─────────────────────
export const ROLE_CATALOG: RoleInfo[] = [
  {
    name: 'admin',
    label: 'Administrador',
    color: '#9d174d',
    bg: '#fce7f3',
    summary: 'Administra el sistema. Acceso total.',
    detail:
      'Configura todo el sistema: tipos de documento, áreas, roles, permisos y la firma. No representa un área asistencial.',
    access: 'Todas las páginas del menú.',
    who: 'Personal de TI (Unidad de Estadística e Informática).',
    system: true,
  },
  {
    name: 'mesa_de_partes',
    label: 'Mesa de Partes',
    color: '#0369a1',
    bg: '#e0f2fe',
    summary: 'Recepción del ingreso documentario externo.',
    detail:
      'Registra, clasifica y deriva todo lo que ingresa de fuera (oficios, expedientes, cartas). Es la ventanilla única de entrada, atada al área por defecto.',
    access: 'Trámites, documentos, pendientes, archivo, mesa virtual y su bandeja.',
    who: 'Secretaría / Área de Trámite Documentario de la Dirección.',
    system: true,
  },
  {
    name: 'manager',
    label: 'Gestor',
    color: '#9a3412',
    bg: '#ffedd5',
    summary: 'Gestiona su ámbito. No configura el sistema.',
    detail:
      'Dirige su oficina o departamento: gestiona usuarios, áreas, reportes y trámites. No accede a la configuración global ni a los tipos de documento.',
    access: 'Todas las páginas excepto Tipos de documento y Configuración.',
    who: 'Jefes de Oficina o Departamento.',
    system: false,
  },
  {
    name: 'staff',
    label: 'Personal',
    color: '#1e40af',
    bg: '#dbeafe',
    summary: 'Opera documentos en su bandeja.',
    detail:
      'Personal operativo que trabaja los documentos que le llegan: recibe, atiende, adjunta, elabora respuestas y deriva. Acceso a lo suyo, sin administración.',
    access: 'Trámites, documentos, pendientes, archivo, certificados y su bandeja.',
    who: 'Médicos, enfermeras, técnicos, asistentes administrativos.',
    system: false,
  },
  {
    name: 'auditor',
    label: 'Auditor',
    color: '#334155',
    bg: '#e2e8f0',
    summary: 'Consulta y control, solo lectura.',
    detail:
      'Perfil de control que necesita consultar la información sin poder gestionarla. Ve trámites, documentos, archivo y reportes; no crea ni modifica.',
    access: 'Dashboard, trámites, documentos, archivo y reportes (solo lectura).',
    who: 'Órgano de Control Interno (OCI).',
    system: false,
  },
]

// ── Cargos por área (definen la función en el flujo documentario) ──────
export const CARGO_CATALOG: CargoInfo[] = [
  {
    value: 'jefe',
    label: 'Jefe',
    summary: 'Firma final y recibe escalamientos.',
    detail:
      'Firma el documento final y recibe lo dirigido a la jefatura. Es el último paso de aprobación del área. Equivale a Director, Jefe de Departamento/Oficina/Unidad.',
  },
  {
    value: 'coordinador',
    label: 'Coordinador',
    summary: 'Recepciona, asigna y da Visto Bueno.',
    detail:
      'Recepciona los documentos que llegan al área, los asigna a un operador y da el Visto Bueno (VB) antes de la firma del jefe.',
  },
  {
    value: 'operador_linea',
    label: 'Operador de línea',
    summary: 'Atiende y prepara los documentos.',
    detail:
      'Recibe las asignaciones, atiende el documento, adjunta y elabora la respuesta, y lo escala para Visto Bueno o firma. Es quien hace el trabajo operativo.',
  },
  {
    value: 'soporte',
    label: 'Soporte',
    summary: 'Apoyo administrativo, sin firma.',
    detail:
      'Apoya en la gestión y consulta del área. No tiene capacidad de firma ni de aprobación.',
  },
]

export const roleByName = (name: string): RoleInfo | undefined =>
  ROLE_CATALOG.find((r) => r.name === name)

export const cargoByValue = (value: string): CargoInfo | undefined =>
  CARGO_CATALOG.find((c) => c.value === value)
