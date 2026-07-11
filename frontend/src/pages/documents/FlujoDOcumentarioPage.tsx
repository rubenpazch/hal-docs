import {
  FileText,
  ArrowRight,
  CheckCircle,
  XCircle,
  RotateCcw,
  Forward,
  Archive,
  Flag,
  AlertTriangle,
  Users,
  ShieldCheck,
  Send,
  UserCog,
  Lock,
  Layers,
} from 'lucide-react'
import AlertBanner from '@/components/AlertBanner/AlertBanner'
import styles from './FlujoDOcumentarioPage.module.css'

// ── Status definitions ─────────────────────────────────────────────────
const STATUSES = [
  {
    key: 'registrado',
    label: 'Registrado',
    color: 'blue',
    icon: <FileText size={16} />,
    description: 'Documento ingresado al sistema con número correlativo automático (ej. OFI-2026-00042). Es el punto de partida de todo trámite interno.',
  },
  {
    key: 'en_proceso',
    label: 'En Proceso',
    color: 'amber',
    icon: <ArrowRight size={16} />,
    description: 'El área responsable ha tomado el documento y está siendo atendido. Pueden registrarse avances y notas de progreso.',
  },
  {
    key: 'derivado',
    label: 'Derivado',
    color: 'purple',
    icon: <Forward size={16} />,
    description: 'El documento fue redirigido a otra área. Queda «por recepcionar» en la bandeja del área destino hasta que alguien lo acepte (derivación en dos fases).',
  },
  {
    key: 'para_despacho',
    label: 'Para Despacho',
    color: 'teal',
    icon: <Send size={16} />,
    description: 'El documento está listo pero aún no despachado/firmado. Es el buffer donde el coordinador da el Visto Bueno y el jefe firma antes de la salida.',
  },
  {
    key: 'respondido',
    label: 'Respondido',
    color: 'teal',
    icon: <CheckCircle size={16} />,
    description: 'El área receptora ha emitido respuesta al documento. Puede proceder a su archivado o cierre final.',
  },
  {
    key: 'devuelto',
    label: 'Devuelto',
    color: 'orange',
    icon: <RotateCcw size={16} />,
    description: 'El receptor devolvió el documento al área de origen, generalmente por falta de firma digital válida u omisiones formales.',
  },
  {
    key: 'archivado',
    label: 'Archivado',
    color: 'gray',
    icon: <Archive size={16} />,
    description: 'Expediente cerrado y archivado. Estado terminal: no admite nuevas transiciones.',
  },
  {
    key: 'finalizado',
    label: 'Finalizado',
    color: 'green',
    icon: <Flag size={16} />,
    description: 'Trámite resuelto y cerrado formalmente. Estado terminal: no admite nuevas transiciones.',
  },
  {
    key: 'anulado',
    label: 'Anulado',
    color: 'red',
    icon: <XCircle size={16} />,
    description: 'Documento cancelado por un administrador o gestor. Solo disponible desde estados activos. Estado terminal.',
  },
]

// ── Transition table (from TransitionRules) ────────────────────────────
const TRANSITIONS = [
  { from: 'registrado',  to: 'en_proceso',  action: 'avance',     note: 'El área acepta el documento y comienza a procesarlo.' },
  { from: 'registrado',  to: 'derivado',    action: 'derivado',   note: 'Se redirige directamente a otra área sin procesarlo localmente. Requiere área destino.' },
  { from: 'registrado',  to: 'anulado',     action: 'anulado',    note: 'Solo admin/gestor.' },
  { from: 'en_proceso',  to: 'derivado',    action: 'derivado',   note: 'Durante el proceso se decide derivar a otra área. Requiere área destino.' },
  { from: 'en_proceso',  to: 'para_despacho', action: 'avance',   note: 'El operador escala el documento para Visto Bueno / firma.' },
  { from: 'en_proceso',  to: 'respondido',  action: 'avance',     note: 'El área emite respuesta al documento.' },
  { from: 'en_proceso',  to: 'devuelto',    action: 'devuelto',   note: 'Se detecta un problema formal y se devuelve al origen.' },
  { from: 'en_proceso',  to: 'finalizado',  action: 'finalizado', note: 'El trámite se cierra directamente desde procesamiento.' },
  { from: 'en_proceso',  to: 'anulado',     action: 'anulado',    note: 'Solo admin/gestor.' },
  { from: 'para_despacho', to: 'en_proceso', action: 'avance',    note: 'Vuelve a proceso (p. ej. tras el Visto Bueno del coordinador).' },
  { from: 'para_despacho', to: 'derivado',  action: 'derivado',   note: 'Se despacha derivando a otra área. Requiere área destino.' },
  { from: 'para_despacho', to: 'devuelto',  action: 'devuelto',   note: 'Se devuelve para subsanar antes de la firma.' },
  { from: 'para_despacho', to: 'anulado',   action: 'anulado',    note: 'Solo admin/gestor.' },
  { from: 'derivado',    to: 'en_proceso',  action: 'recepcionado', note: 'El área destino acepta (recepciona) y comienza a procesar. Segunda fase de la derivación.' },
  { from: 'derivado',    to: 'devuelto',    action: 'devuelto',   note: 'El área destino rechaza y devuelve.' },
  { from: 'derivado',    to: 'finalizado',  action: 'finalizado', note: 'El área destino cierra el trámite directamente.' },
  { from: 'derivado',    to: 'anulado',     action: 'anulado',    note: 'Solo admin/gestor.' },
  { from: 'respondido',  to: 'finalizado',  action: 'finalizado', note: 'Cierre formal tras respuesta.' },
  { from: 'respondido',  to: 'archivado',   action: 'avance',     note: 'El expediente se archiva.' },
  { from: 'respondido',  to: 'anulado',     action: 'anulado',    note: 'Solo admin/gestor.' },
  { from: 'devuelto',    to: 'en_proceso',  action: 'avance',     note: 'Se subsanaron los problemas y se retoma el proceso.' },
  { from: 'devuelto',    to: 'anulado',     action: 'anulado',    note: 'Solo admin/gestor.' },
]

// ── Flow actions ────────────────────────────────────────────────────────
const FLOW_ACTIONS = [
  {
    key: 'registrado',
    label: 'registrado',
    color: 'blue',
    description: 'Acción inicial al crear el documento. Queda registrado con número correlativo, timestamp oficial y datos del registrador.',
  },
  {
    key: 'avance',
    label: 'avance',
    color: 'amber',
    description: 'Registra progreso: cambios de estado hacia procesamiento, respuesta o archivado. Puede incluir notas de avance.',
  },
  {
    key: 'derivado',
    label: 'derivado',
    color: 'purple',
    description: 'Documenta el envío del trámite a otra área. Almacena el área de origen, el área de destino y la fecha del movimiento.',
  },
  {
    key: 'recepcionado',
    label: 'recepcionado',
    color: 'teal',
    description: 'El área destino acepta el documento derivado (segunda fase). Recién ahí pasa a «En Proceso» y puede asignarse a un actor.',
  },
  {
    key: 'visto_bueno',
    label: 'visto_bueno',
    color: 'green',
    description: 'El coordinador o jefe aprueba el documento en «Para Despacho» antes de la firma. No cambia el estado; es la aprobación previa.',
  },
  {
    key: 'delegado',
    label: 'delegado',
    color: 'purple',
    description: 'Registra la actuación por encargatura: un encargado trabaja o firma en nombre del titular durante el periodo de delegación.',
  },
  {
    key: 'devuelto',
    label: 'devuelto',
    color: 'orange',
    description: 'El receptor rechaza formalmente el documento, normalmente por incumplimiento de requisitos de firma digital (INDECOPI).',
  },
  {
    key: 'finalizado',
    label: 'finalizado',
    color: 'green',
    description: 'Cierre definitivo del trámite. El flujo queda sellado y no puede reabrirse.',
  },
  {
    key: 'anulado',
    label: 'anulado',
    color: 'red',
    description: 'Cancelación por parte de un administrador o gestor. Requiere permiso de rol y se aplica solo desde estados activos.',
  },
]

// ── Roles ──────────────────────────────────────────────────────────────
const ROLES = [
  {
    role: 'admin',
    label: 'Administrador',
    color: 'red',
    icon: <ShieldCheck size={18} />,
    actions: ['Configura el sistema', 'Cambia cualquier estado', 'Deriva y asigna', 'Anula documentos', 'Edita cualquier documento'],
  },
  {
    role: 'mesa_de_partes',
    label: 'Mesa de Partes',
    color: 'teal',
    icon: <Send size={18} />,
    actions: ['Registra el ingreso externo', 'Clasifica y deriva', 'Da seguimiento al trámite'],
  },
  {
    role: 'manager',
    label: 'Gestor',
    color: 'purple',
    icon: <Users size={18} />,
    actions: ['Crea documentos', 'Cambia estados', 'Deriva y asigna', 'Anula documentos', 'Da Visto Bueno / firma (si es jefe del área)'],
  },
  {
    role: 'staff',
    label: 'Personal',
    color: 'blue',
    icon: <FileText size={18} />,
    actions: ['Recepciona en su área', 'Atiende y prepara', 'Da Visto Bueno (si es coordinador/jefe)', 'Escala para firma'],
  },
  {
    role: 'auditor',
    label: 'Auditor',
    color: 'gray',
    icon: <Lock size={18} />,
    actions: ['Consulta trámites y documentos', 'Ve reportes', 'Solo lectura — no modifica'],
  },
]

// ── Niveles de acceso (visibilidad del documento) ──────────────────────
const ACCESS_LEVELS = [
  { key: 'publico',      label: 'Público',      description: 'Visible para cualquier usuario del sistema.' },
  { key: 'interno_area', label: 'Interno de área', description: 'Visible solo para los miembros del área responsable.' },
  { key: 'reservado',    label: 'Reservado',    description: 'Visible solo para las áreas y actores involucrados en el flujo. Uso típico en trámites sensibles.' },
  { key: 'confidencial', label: 'Confidencial', description: 'Máxima restricción: solo emisor, jefatura destino y firmantes. Para información sensible dirigida a jefatura.' },
]

// ── Cargos (función dentro del área, define el paso del flujo) ─────────
const CARGOS = [
  { key: 'jefe',           label: 'Jefe',              description: 'Firma final y recibe lo dirigido a jefatura.' },
  { key: 'coordinador',    label: 'Coordinador',       description: 'Recepciona para el área, asigna y da Visto Bueno.' },
  { key: 'operador_linea', label: 'Operador de línea', description: 'Atiende y prepara el documento; escala.' },
  { key: 'soporte',        label: 'Soporte',           description: 'Apoyo administrativo, sin firma.' },
]

// ── Flujos documentarios posibles (escenarios) ─────────────────────────
const SCENARIOS = [
  {
    title: 'Área con un solo actor',
    context: 'Unidades pequeñas donde quien recibe también atiende y firma.',
    steps: ['Registrado', 'Recepcionado', 'En Proceso', 'Finalizado'],
    roles: 'Personal · cargo Jefe (único miembro)',
    proveido: 'para_atencion',
    visibility: 'interno_area',
  },
  {
    title: 'Asignación al recepcionar',
    context: 'El coordinador recibe el documento del área y lo reparte a un operador.',
    steps: ['Derivado', 'Recepcionado', 'En Proceso'],
    roles: 'Coordinador asigna → Operador de línea atiende',
    proveido: 'para_atencion',
    visibility: 'interno_area',
  },
  {
    title: 'Dirigido a jefatura (sensible)',
    context: 'Gerencia → Jefatura con información reservada: visibilidad limitada, llega directo al jefe.',
    steps: ['Registrado', 'Derivado', 'Recepcionado', 'Finalizado'],
    roles: 'Gestor (gerencia) → Jefe (jefatura destino)',
    proveido: 'para_conocimiento',
    visibility: 'confidencial',
  },
  {
    title: 'Con Visto Bueno (3 pasos)',
    context: 'El flujo más común para documentos que salen firmados por la jefatura.',
    steps: ['En Proceso', 'Para Despacho', 'En Proceso', 'Finalizado'],
    roles: 'Operador prepara → Coordinador da V.B. → Jefe firma',
    proveido: 'para_vb → para_firma',
    visibility: 'interno_area',
  },
  {
    title: 'Operador prepara, jefe firma',
    context: 'Redactor y firmante distintos: emisión a nombre de la institución.',
    steps: ['En Proceso', 'Para Despacho', 'Finalizado'],
    roles: 'Operador de línea prepara → Jefe firma',
    proveido: 'para_firma',
    visibility: 'interno_area',
  },
  {
    title: 'A toda el área + asignación interna',
    context: 'El trámite se dirige al área; luego alguien internamente elige al responsable.',
    steps: ['Derivado', 'Recepcionado', 'En Proceso'],
    roles: 'Deriva a Área → Coordinador/Jefe asigna a un actor',
    proveido: 'por_revision',
    visibility: 'interno_area',
  },
  {
    title: 'Derivación inter-área (dos fases)',
    context: 'Transferencia entre áreas con confirmación explícita del receptor.',
    steps: ['En Proceso', 'Derivado', 'Recepcionado', 'En Proceso'],
    roles: 'Área A deriva → Área B recepciona',
    proveido: 'para_atencion',
    visibility: 'interno_area',
  },
  {
    title: 'Encargatura (delegación temporal)',
    context: 'Continuidad cuando el firmante no está: un encargado recibe su bandeja y firma.',
    steps: ['En Proceso', 'Para Despacho', 'Finalizado'],
    roles: 'Titular ausente → Encargado actúa/firma (acción delegado)',
    proveido: 'para_firma',
    visibility: 'interno_area',
  },
]

export default function FlujoDOcumentarioPage() {
  return (
    <div className={styles.page}>

      {/* ── Page header ───────────────────────────────────────── */}
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>Flujo Documentario Interno</h1>
          <p className={styles.pageSubtitle}>
            Ciclo de vida y transiciones de estado para documentos internos (Ley N° 25323 · STD IGP Manual)
          </p>
        </div>
      </div>

      {/* ── Info banner ───────────────────────────────────────── */}
      <AlertBanner variant="info">
        Cada cambio de estado genera automáticamente un registro en el <strong>historial de flujo</strong> del
        documento, con el usuario responsable, las áreas involucradas, la fecha y las observaciones.
        Ningún cambio puede revertirse manualmente — el historial es inmutable.
      </AlertBanner>

      {/* ── Status grid ───────────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Estados del documento</h2>
        <div className={styles.statusGrid}>
          {STATUSES.map((s) => (
            <div key={s.key} className={styles.statusCard}>
              <span className={styles.statusBadge} data-color={s.color}>
                {s.icon}
                {s.label}
              </span>
              <p className={styles.statusDesc}>{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── State machine diagram ─────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Diagrama de transiciones</h2>
        <p className={styles.sectionSubtitle}>
          Los estados <strong>archivado</strong>, <strong>finalizado</strong> y <strong>anulado</strong> son
          terminales: no admiten transiciones de salida.
        </p>

        <div className={styles.diagram}>
          {/* Main path */}
          <div className={styles.mainPath}>
            {['registrado', 'en_proceso', 'derivado', 'respondido'].map((s, i, arr) => {
              const status = STATUSES.find(st => st.key === s)!
              return (
                <div key={s} className={styles.mainPathNode}>
                  <div className={styles.mainBubble} data-color={status.color}>
                    {status.icon}
                    <span>{status.label}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <div className={styles.mainArrow}>
                      <ArrowRight size={18} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Terminal states row */}
          <div className={styles.terminalRow}>
            <div className={styles.terminalLabel}>
              <AlertTriangle size={13} />
              Estados terminales
            </div>
            <div className={styles.terminalNodes}>
              {['archivado', 'finalizado', 'anulado', 'devuelto'].map((s) => {
                const status = STATUSES.find(st => st.key === s)!
                return (
                  <span key={s} className={styles.terminalBadge} data-color={status.color}>
                    {status.icon}
                    {status.label}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Transition table ──────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Tabla de transiciones permitidas</h2>
        <p className={styles.sectionSubtitle}>
          Solo las combinaciones listadas aquí son válidas. Cualquier otra transición es
          rechazada por el sistema con un error <code>422</code>.
        </p>

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Desde</th>
                <th>Hacia</th>
                <th>Acción registrada</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {TRANSITIONS.map((t, i) => {
                const fromS = STATUSES.find(s => s.key === t.from)!
                const toS   = STATUSES.find(s => s.key === t.to)!
                const act   = FLOW_ACTIONS.find(a => a.key === t.action)!
                return (
                  <tr key={i}>
                    <td>
                      <span className={styles.tableBadge} data-color={fromS.color}>
                        {fromS.icon}{fromS.label}
                      </span>
                    </td>
                    <td>
                      <span className={styles.tableBadge} data-color={toS.color}>
                        {toS.icon}{toS.label}
                      </span>
                    </td>
                    <td>
                      <code className={styles.actionCode} data-color={act.color}>
                        {act.label}
                      </code>
                    </td>
                    <td className={styles.tableNote}>{t.note}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Flow actions ──────────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Acciones de flujo (DocumentFlow)</h2>
        <p className={styles.sectionSubtitle}>
          Cada transición genera un registro de flujo con una de las siguientes acciones.
          El historial es ordenado cronológicamente y muestra el usuario, áreas y observaciones.
        </p>
        <div className={styles.actionsGrid}>
          {FLOW_ACTIONS.map((a) => (
            <div key={a.key} className={styles.actionCard}>
              <code className={styles.actionBadge} data-color={a.color}>{a.label}</code>
              <p className={styles.actionDesc}>{a.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Roles ─────────────────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Permisos por rol</h2>
        <p className={styles.sectionSubtitle}>
          Derivar, asignar y anular requieren rol <strong>admin</strong> o <strong>gestor</strong>.
          Recepcionar y dar <strong>Visto Bueno</strong> también los puede hacer el
          <strong> coordinador o jefe</strong> del área (según su cargo).
        </p>
        <div className={styles.rolesGrid}>
          {ROLES.map((r) => (
            <div key={r.role} className={styles.roleCard}>
              <div className={styles.roleHeader}>
                <span className={styles.roleBadge} data-color={r.color}>
                  {r.icon}
                  {r.label}
                </span>
              </div>
              <ul className={styles.roleActions}>
                {r.actions.map((action, i) => (
                  <li key={i} className={styles.roleAction}>
                    <CheckCircle size={13} className={styles.roleCheck} />
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Cargos por área ───────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <UserCog size={18} /> Cargos por área — el paso intra-área
        </h2>
        <p className={styles.sectionSubtitle}>
          El <strong>rol</strong> define el acceso al menú; el <strong>cargo</strong> define
          qué paso del flujo ejecuta la persona dentro de su área.
        </p>
        <div className={styles.statusGrid}>
          {CARGOS.map((c) => (
            <div key={c.key} className={styles.statusCard}>
              <span className={styles.statusBadge} data-color="purple">
                <UserCog size={15} />
                {c.label}
              </span>
              <p className={styles.statusDesc}>{c.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Visibilidad / niveles de acceso ────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Lock size={18} /> Visibilidad — niveles de acceso
        </h2>
        <p className={styles.sectionSubtitle}>
          Cada documento tiene un nivel de acceso que limita quién puede verlo. Para
          información sensible dirigida a jefatura se usan <strong>Reservado</strong> o
          <strong> Confidencial</strong>.
        </p>
        <div className={styles.statusGrid}>
          {ACCESS_LEVELS.map((a) => (
            <div key={a.key} className={styles.statusCard}>
              <span className={styles.statusBadge} data-color={a.key === 'confidencial' ? 'red' : a.key === 'reservado' ? 'orange' : a.key === 'interno_area' ? 'amber' : 'blue'}>
                <Lock size={14} />
                {a.label}
              </span>
              <p className={styles.statusDesc}>{a.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Flujos documentarios (escenarios) ────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Layers size={18} /> Flujos documentarios posibles
        </h2>
        <p className={styles.sectionSubtitle}>
          Estos son los flujos que el sistema soporta con el mismo formulario. El tipo de
          flujo lo determinan el <strong>proveído</strong> (acción), la <strong>visibilidad</strong>
          y los <strong>cargos</strong> del área — no formularios distintos.
        </p>
        <div className={styles.scenarioGrid}>
          {SCENARIOS.map((s) => (
            <div key={s.title} className={styles.scenarioCard}>
              <h3 className={styles.scenarioTitle}>{s.title}</h3>
              <p className={styles.statusDesc}>{s.context}</p>
              <div className={styles.scenarioSteps}>
                {s.steps.map((step, i) => (
                  <span key={i} className={styles.scenarioStep}>
                    {step}
                    {i < s.steps.length - 1 && <ArrowRight size={12} className={styles.scenarioArrow} />}
                  </span>
                ))}
              </div>
              <dl className={styles.scenarioMeta}>
                <div><dt>Actores</dt><dd>{s.roles}</dd></div>
                <div><dt>Proveído</dt><dd><code>{s.proveido}</code></dd></div>
                <div><dt>Visibilidad</dt><dd><code>{s.visibility}</code></dd></div>
              </dl>
            </div>
          ))}
        </div>
      </section>

    </div>
  )
}
