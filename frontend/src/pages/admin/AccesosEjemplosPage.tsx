import { Link } from 'react-router-dom'
import {
  Layers,
  Users,
  Building2,
  ShieldCheck,
  ListChecks,
  KeyRound,
  ArrowRight,
  Crown,
  ClipboardCheck,
  UserCog,
  PenTool,
  Repeat,
  Eye,
  Inbox,
  CheckCircle2,
} from 'lucide-react'
import AlertBanner from '@/components/AlertBanner/AlertBanner'
import styles from './AccesosEjemplosPage.module.css'

// ── Building blocks (piezas de configuración) ──────────────────────────
const BLOCKS = [
  {
    icon: <ShieldCheck size={18} />,
    tone: 'violet',
    title: 'Rol de sistema',
    desc: 'Controla qué páginas del menú ve el usuario. Cada usuario tiene exactamente uno.',
    items: ['Administrador', 'Gestor', 'Personal', 'Roles personalizados'],
  },
  {
    icon: <ListChecks size={18} />,
    tone: 'amber',
    title: 'Permisos de menú',
    desc: 'Matriz rol × página. Un toggle por celda decide si el rol accede a esa sección.',
    items: ['dashboard', 'tramites', 'usuarios', 'areas', 'accesos', '…14 páginas'],
  },
  {
    icon: <Building2 size={18} />,
    tone: 'teal',
    title: 'Área',
    desc: 'Unidad organizacional a la que llegan los documentos. Puede anidarse en jerarquía.',
    items: ['Gerencia', 'Departamento', 'Equipo', 'Unidad'],
  },
  {
    icon: <UserCog size={18} />,
    tone: 'blue',
    title: 'Membresía + cargo',
    desc: 'Vincula al usuario con un área y define su función dentro del flujo documentario.',
    items: ['Jefe', 'Coordinador', 'Operador de línea', 'Soporte'],
  },
]

// ── Cargos dentro del área ─────────────────────────────────────────────
const CARGOS = [
  {
    icon: <Crown size={16} />,
    name: 'Jefe',
    key: 'jefe',
    role: 'Firma final y recibe escalamientos',
    can: 'Firmar, dar el visto bueno final, recibir derivaciones dirigidas a jefatura.',
  },
  {
    icon: <ClipboardCheck size={16} />,
    name: 'Coordinador',
    key: 'coordinador',
    role: 'Revisa y da visto bueno (VB)',
    can: 'Recepcionar para el área, asignar a operadores, dar VB antes de la firma.',
  },
  {
    icon: <UserCog size={16} />,
    name: 'Operador de línea',
    key: 'operador_linea',
    role: 'Atiende y prepara documentos',
    can: 'Recibir asignaciones, atender, adjuntar y elaborar respuestas; escalar para VB/firma.',
  },
  {
    icon: <Users size={16} />,
    name: 'Soporte',
    key: 'soporte',
    role: 'Apoyo administrativo',
    can: 'Consultar y apoyar en la gestión; sin capacidad de firma.',
  },
]

// ── Escenarios de configuración de referencia ──────────────────────────
type Scenario = {
  icon: React.ReactNode
  tag: string
  tone: string
  title: string
  context: string
  config: { label: string; value: string }[]
  result: string
}

const SCENARIOS: Scenario[] = [
  {
    icon: <Users size={18} />,
    tag: 'Área unipersonal',
    tone: 'blue',
    title: 'Un área con un solo actor',
    context:
      'Áreas pequeñas (p. ej. una unidad de una sola persona) donde quien recibe también atiende y firma.',
    config: [
      { label: 'Rol de sistema', value: 'Personal' },
      { label: 'Área', value: 'Unidad de Prensa (tipo Unidad)' },
      { label: 'Cargo', value: 'Jefe (único miembro)' },
      { label: 'Permisos', value: 'tramites, documentos, mis_derivados' },
    ],
    result:
      'El documento derivado al área queda directamente en la bandeja de ese usuario, que lo recepciona, atiende y firma sin pasos intermedios.',
  },
  {
    icon: <Inbox size={18} />,
    tag: 'Asignación',
    tone: 'teal',
    title: 'Asignación automática al recepcionar',
    context:
      'Un área con varios operadores donde el coordinador reparte el trabajo al momento de recibir.',
    config: [
      { label: 'Rol de sistema', value: 'Personal (todos)' },
      { label: 'Área', value: 'Contabilidad (tipo Departamento)' },
      { label: 'Cargos', value: '1 Coordinador + N Operadores de línea' },
      { label: 'Permisos', value: 'tramites, mis_derivados' },
    ],
    result:
      'El coordinador recepciona el documento y lo asigna a un operador. La asignación queda visible en la bandeja "Asignados a mí" del operador.',
  },
  {
    icon: <Crown size={18} />,
    tag: 'Dirigido a jefatura',
    tone: 'violet',
    title: 'Documento dirigido directo a jefatura',
    context:
      'Trámites sensibles que deben llegar a la jefatura sin pasar por operadores.',
    config: [
      { label: 'Rol de sistema', value: 'Gestor (jefe) / Personal' },
      { label: 'Área', value: 'Gerencia General (tipo Gerencia)' },
      { label: 'Cargo', value: 'Jefe' },
      { label: 'Permisos', value: 'tramites, documentos, mis_derivados, reportes' },
    ],
    result:
      'El documento aparece en la bandeja del jefe para recepción y firma directa, sin asignación intermedia.',
  },
  {
    icon: <ClipboardCheck size={18} />,
    tag: 'Con visto bueno',
    tone: 'amber',
    title: 'Operador → Coordinador (VB) → Jefe (firma)',
    context:
      'Flujo de aprobación en tres pasos: el más común para documentos que salen firmados por la jefatura.',
    config: [
      { label: 'Rol de sistema', value: 'Personal (todos)' },
      { label: 'Área', value: 'Asesoría Legal (tipo Departamento)' },
      { label: 'Cargos', value: 'Operador de línea → Coordinador → Jefe' },
      { label: 'Permisos', value: 'tramites, documentos, mis_derivados' },
    ],
    result:
      'El operador prepara y escala; el coordinador da el visto bueno (estado "Para despacho"); el jefe firma. Cada paso queda registrado en el flujo del documento.',
  },
  {
    icon: <PenTool size={18} />,
    tag: 'Emisión institucional',
    tone: 'violet',
    title: 'El operador prepara, el jefe firma',
    context:
      'El redactor y el firmante son distintos: el operador elabora el documento y el jefe lo firma a nombre del área.',
    config: [
      { label: 'Rol de sistema', value: 'Personal + Gestor (jefe)' },
      { label: 'Área', value: 'Logística (tipo Departamento)' },
      { label: 'Cargos', value: 'Operador de línea (prepara) + Jefe (firma)' },
      { label: 'Permisos', value: 'tramites, documentos, mis_certificados' },
    ],
    result:
      'El operador adjunta y valida; el documento se escala a la jefatura, que firma con su certificado. Sale a nombre de la institución.',
  },
  {
    icon: <Repeat size={18} />,
    tag: 'Encargatura',
    tone: 'teal',
    title: 'Delegación temporal (jefe de vacaciones)',
    context:
      'Continuidad cuando el firmante no está: un encargado recibe temporalmente la bandeja y capacidad de firma del titular.',
    config: [
      { label: 'Rol de sistema', value: 'Gestor (titular y encargado)' },
      { label: 'Área', value: 'Gerencia General' },
      { label: 'Configuración', value: 'Encargatura desde "Mi Bandeja → Encargaturas"' },
      { label: 'Vigencia', value: 'Fechas de inicio y fin de la delegación' },
    ],
    result:
      'Durante el periodo, el encargado ve los documentos del titular en su bandeja y puede firmar por él. Al vencer, la bandeja vuelve al titular.',
  },
  {
    icon: <Eye size={18} />,
    tag: 'Rol personalizado',
    tone: 'blue',
    title: 'Auditor de solo lectura',
    context:
      'Un perfil que necesita consultar todo sin poder modificar ni gestionar usuarios.',
    config: [
      { label: 'Rol de sistema', value: 'Auditor (personalizado, is_system=false)' },
      { label: 'Área', value: 'Órgano de Control (tipo Departamento)' },
      { label: 'Cargo', value: 'Soporte' },
      { label: 'Permisos', value: 'dashboard, tramites, documentos, reportes' },
    ],
    result:
      'El administrador crea el rol (nace sin accesos) y habilita solo las páginas de consulta. El auditor navega pero no gestiona.',
  },
  {
    icon: <KeyRound size={18} />,
    tag: 'Mesa de Partes',
    tone: 'amber',
    title: 'Recepción de trámites externos',
    context:
      'El punto de entrada de todos los documentos externos y trámites virtuales de ciudadanos.',
    config: [
      { label: 'Rol de sistema', value: 'Personal / Mesa de Partes' },
      { label: 'Área', value: 'Mesa de Partes (área por defecto)' },
      { label: 'Cargo', value: 'Operador de línea' },
      { label: 'Permisos', value: 'tramites, mesa_virtual_admin, mis_derivados' },
    ],
    result:
      'Los trámites virtuales llegan al área por defecto; el operador los registra, clasifica y deriva al área competente.',
  },
]

// ── Ejemplo de matriz de permisos (rol Auditor) ────────────────────────
const MATRIX_PAGES = ['dashboard', 'tramites', 'documentos', 'reportes', 'usuarios', 'areas', 'accesos']
const MATRIX_ROWS = [
  { role: 'Administrador', values: [true, true, true, true, true, true, true] },
  { role: 'Gestor', values: [true, true, true, true, true, true, true] },
  { role: 'Personal', values: [true, true, true, false, false, false, false] },
  { role: 'Auditor (ejemplo)', values: [true, true, true, true, false, false, false] },
]

// ── Receta paso a paso ─────────────────────────────────────────────────
const RECIPE = [
  'Crear el área en Áreas, eligiendo su tipo (Gerencia, Departamento, Equipo o Unidad) y su área padre si corresponde.',
  'Crear o ubicar a los usuarios y asignarles su rol de sistema (Administrador, Gestor, Personal o uno personalizado).',
  'Agregar a cada usuario como miembro del área con su cargo (Jefe, Coordinador, Operador de línea o Soporte).',
  'Ajustar los permisos de menú del rol en Accesos y Permisos → Gestión (pestaña Permisos).',
  'Verificar el flujo: derivar un documento de prueba al área y confirmar que aparece en la bandeja correcta.',
]

export default function AccesosEjemplosPage() {
  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <Layers size={22} /> Ejemplos de configuración
          </h1>
          <p className={styles.subtitle}>
            Catálogo de configuraciones posibles combinando usuarios, roles, permisos y áreas.
            Úsalo como referencia para levantar los accesos y la estructura de tu organización.
          </p>
        </div>
        <div className={styles.ctaRow}>
          <Link to="/admin/accesos/como-funciona" className={styles.ctaGhost}>
            Cómo funciona
          </Link>
          <Link to="/admin/accesos" className={styles.cta}>
            Ir a la gestión <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      {/* Intro banner */}
      <AlertBanner variant="info">
        Hay <strong>dos capas independientes</strong>: el <strong>rol de sistema</strong> decide
        qué páginas del menú ve el usuario, mientras que la <strong>membresía de área y su cargo</strong>{' '}
        definen su función en el flujo documentario. Un usuario puede tener el rol "Personal" y a la
        vez ser "Jefe" de un área.
      </AlertBanner>

      {/* Building blocks */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Layers size={18} /> Las cuatro piezas de configuración
        </h2>
        <div className={styles.grid}>
          {BLOCKS.map((b) => (
            <article key={b.title} className={`${styles.card} ${styles[b.tone]}`}>
              <div className={styles.cardHead}>
                <span className={styles.cardIcon}>{b.icon}</span>
                <h3 className={styles.cardTitle}>{b.title}</h3>
              </div>
              <p className={styles.cardDesc}>{b.desc}</p>
              <div className={styles.tags}>
                {b.items.map((it) => (
                  <span key={it} className={styles.tag}>
                    {it}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Cargos */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <UserCog size={18} /> Cargos dentro de un área
        </h2>
        <p className={styles.sectionSubtitle}>
          Definen qué puede hacer cada persona con los documentos que llegan al área
          (independiente del rol de sistema).
        </p>
        <div className={styles.cargos}>
          {CARGOS.map((c) => (
            <div key={c.key} className={styles.cargoCard}>
              <div className={styles.cargoHead}>
                <span className={styles.cargoIcon}>{c.icon}</span>
                <div>
                  <span className={styles.cargoName}>{c.name}</span>
                  <code className={styles.cargoKey}>{c.key}</code>
                </div>
              </div>
              <p className={styles.cargoRole}>{c.role}</p>
              <p className={styles.cargoCan}>{c.can}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Scenarios */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <CheckCircle2 size={18} /> Escenarios de referencia
        </h2>
        <p className={styles.sectionSubtitle}>
          Configuraciones completas de extremo a extremo. Cada tarjeta muestra las piezas que hay
          que combinar y cómo se comporta el flujo resultante.
        </p>
        <div className={styles.scenarios}>
          {SCENARIOS.map((s) => (
            <article key={s.title} className={`${styles.scenario} ${styles[s.tone]}`}>
              <div className={styles.scenarioHead}>
                <span className={styles.scenarioIcon}>{s.icon}</span>
                <div>
                  <span className={styles.scenarioTag}>{s.tag}</span>
                  <h3 className={styles.scenarioTitle}>{s.title}</h3>
                </div>
              </div>
              <p className={styles.scenarioContext}>{s.context}</p>
              <dl className={styles.configList}>
                {s.config.map((row) => (
                  <div key={row.label} className={styles.configRow}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
              <div className={styles.scenarioResult}>
                <ArrowRight size={14} className={styles.resultIcon} />
                <span>{s.result}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Permission matrix example */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <ListChecks size={18} /> Ejemplo de matriz de permisos
        </h2>
        <p className={styles.sectionSubtitle}>
          Así se ve la habilitación de páginas por rol. El rol "Auditor" es un ejemplo de rol
          personalizado de solo consulta.
        </p>
        <div className={styles.tableWrap}>
          <table className={styles.matrix}>
            <thead>
              <tr>
                <th>Rol \ Página</th>
                {MATRIX_PAGES.map((p) => (
                  <th key={p}>
                    <code>{p}</code>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((r) => (
                <tr key={r.role}>
                  <td className={styles.matrixRole}>{r.role}</td>
                  {r.values.map((v, i) => (
                    <td key={i} className={styles.matrixCell}>
                      {v ? (
                        <span className={styles.yes} aria-label="permitido">
                          ✓
                        </span>
                      ) : (
                        <span className={styles.no} aria-label="denegado">
                          —
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recipe */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Building2 size={18} /> Receta: levantar un área desde cero
        </h2>
        <ol className={styles.recipe}>
          {RECIPE.map((step, i) => (
            <li key={i}>
              <span className={styles.recipeNum}>{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
