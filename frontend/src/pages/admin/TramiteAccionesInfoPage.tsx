import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ListChecks,
  ArrowRight,
  Inbox,
  UserPlus,
  Share2,
  Send,
  BadgeCheck,
  Ban,
  Info,
} from 'lucide-react'
import api from '@/lib/api'
import AlertBanner from '@/components/AlertBanner/AlertBanner'
import styles from './AccesosInfoPage.module.css'

// ── Response del endpoint de la matriz ─────────────────────────────────
interface ActionMeta { key: string; label: string; description?: string }
interface ActionRoleMeta { name: string; display_name: string; color: string; bg_color: string; locked: boolean }
interface ActionCargoMeta { key: string; label: string }
interface ActionPermissionsResponse {
  actions: ActionMeta[]
  roles: ActionRoleMeta[]
  cargos: ActionCargoMeta[]
  matrix: { role: Record<string, Record<string, boolean>>; cargo: Record<string, Record<string, boolean>> }
}

// ── Metadatos estáticos: icono + estados en que aparece cada acción ────
// (Refleja la lógica de DocumentActions: la matriz decide QUIÉN, el estado
//  del documento decide CUÁNDO.)
const ACTION_UI: Record<string, { icon: React.ReactNode; states: string; tone: string }> = {
  recepcionar:     { icon: <Inbox size={20} />,      tone: 'teal',   states: 'Cuando el trámite está Derivado (aceptar la recepción en el área).' },
  asignar:         { icon: <UserPlus size={20} />,   tone: 'blue',   states: 'En estados Registrado, En proceso o Derivado.' },
  derivar:         { icon: <Share2 size={20} />,     tone: 'violet', states: 'En estados Registrado, En proceso o Para despacho.' },
  enviar_despacho: { icon: <Send size={20} />,       tone: 'amber',  states: 'Cuando el trámite está En proceso.' },
  visto_bueno:     { icon: <BadgeCheck size={20} />, tone: 'teal',   states: 'Cuando el trámite está Para despacho.' },
  anular:          { icon: <Ban size={20} />,        tone: 'violet', states: 'En cualquier estado no terminal (no archivado/anulado/finalizado).' },
}

const TONE_BY_INDEX = ['violet', 'blue', 'teal', 'amber']

export default function TramiteAccionesInfoPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['action-permissions'],
    queryFn: async () => (await api.get<ActionPermissionsResponse>('/action_permissions')).data,
  })

  const actions = data?.actions ?? []
  const roles = data?.roles ?? []
  const cargos = data?.cargos ?? []

  const rolesAllowing = (actionKey: string): ActionRoleMeta[] =>
    roles.filter((r) => r.locked || data?.matrix?.role?.[r.name]?.[actionKey])
  const cargosAllowing = (actionKey: string): ActionCargoMeta[] =>
    cargos.filter((c) => data?.matrix?.cargo?.[c.key]?.[actionKey])

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <ListChecks size={22} /> Acciones de trámite — cómo funciona
          </h1>
          <p className={styles.subtitle}>
            Qué acciones se muestran en el detalle de un trámite, en qué estados aparecen y
            quién puede realizarlas según su rol de sistema o su cargo de área.
          </p>
        </div>
        <Link to="/admin/accesos?tab=acciones" className={styles.cta}>
          Editar la matriz <ArrowRight size={16} />
        </Link>
      </header>

      {/* Intro banner */}
      <AlertBanner variant="info">
        Cada acción está gobernada por dos factores independientes: <strong>QUIÉN</strong> puede
        (matriz configurable por rol de sistema <em>o</em> cargo de área) y <strong>CUÁNDO</strong>
        {' '}aparece (el estado del documento). Un usuario ve el botón solo si <em>ambos</em> se
        cumplen. La regla es de unión: basta que su rol <em>o</em> su cargo en el área del trámite
        permitan la acción.
      </AlertBanner>

      {/* Acciones */}
      <section className={styles.grid}>
        {isLoading && <p className={styles.sectionSubtitle}>Cargando acciones…</p>}
        {actions.map((a, i) => {
          const ui = ACTION_UI[a.key]
          const tone = ui?.tone ?? TONE_BY_INDEX[i % TONE_BY_INDEX.length]
          const rs = rolesAllowing(a.key)
          const cs = cargosAllowing(a.key)
          return (
            <article key={a.key} className={`${styles.card} ${styles[tone]}`}>
              <div className={styles.cardHead}>
                <span className={styles.cardIcon}>{ui?.icon ?? <ListChecks size={20} />}</span>
                <div>
                  <h2 className={styles.cardTitle}>{a.label}</h2>
                  <p className={styles.cardLead}>{a.description}</p>
                </div>
              </div>
              <ul className={styles.cardList}>
                <li><strong>Cuándo aparece:</strong> {ui?.states ?? '—'}</li>
                <li>
                  <strong>Roles que la permiten:</strong>{' '}
                  {rs.length ? rs.map((r) => r.display_name).join(', ') : 'Ninguno'}
                </li>
                <li>
                  <strong>Cargos que la permiten (en su área):</strong>{' '}
                  {cs.length ? cs.map((c) => c.label).join(', ') : 'Ninguno'}
                </li>
              </ul>
            </article>
          )
        })}
      </section>

      {/* Ejemplos basados en los datos del seed */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Info size={18} /> Ejemplos con los datos cargados
        </h2>
        <p className={styles.sectionSubtitle}>
          Escenarios reales sobre los usuarios y áreas sembrados por <code>demo:seed</code>.
        </p>

        <div className={styles.exampleList}>
          <div className={styles.exampleCard}>
            <span className={styles.exampleTag} data-tone="blue">Administrador / Gestor</span>
            <p>
              Un usuario con rol <strong>Administrador</strong> o <strong>Gestor</strong> ve todas
              las acciones de gestión disponibles según el estado: puede <em>recepcionar</em> un
              derivado, <em>asignar</em> a un miembro, <em>derivar</em> a otra área,
              {' '}<em>enviar a despacho</em> y <em>anular</em>.
            </p>
          </div>

          <div className={styles.exampleCard}>
            <span className={styles.exampleTag} data-tone="teal">Jefe / Coordinador de área</span>
            <p>
              Un <strong>Jefe</strong> o <strong>Coordinador</strong> (por ejemplo, el jefe de la
              «Oficina de Inteligencia Sanitaria») puede dar el <strong>Visto bueno</strong> a los
              trámites <em>Para despacho</em> de <strong>su</strong> área, aunque su rol de sistema
              sea «Personal». En áreas donde no es jefe/coordinador, no verá esa acción.
            </p>
          </div>

          <div className={styles.exampleCard}>
            <span className={styles.exampleTag} data-tone="violet">Operador / Soporte</span>
            <p>
              Un usuario <strong>Personal</strong> con cargo <strong>Operador de línea</strong> o
              {' '}<strong>Soporte</strong> no ve acciones de gestión por defecto: consulta el
              detalle y su bandeja, pero no puede derivar, recepcionar ni anular — salvo que un
              administrador lo habilite en la matriz.
            </p>
          </div>

          <div className={styles.exampleCard}>
            <span className={styles.exampleTag} data-tone="amber">Personalización</span>
            <p>
              ¿Necesitas que los <strong>Coordinadores</strong> también puedan <em>derivar</em> en
              su área? Actívalo en la pestaña <Link to="/admin/accesos?tab=acciones">Acciones de
              trámite</Link>: el cambio se aplica de inmediato tanto en la visibilidad del botón
              como en la autorización del backend.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
