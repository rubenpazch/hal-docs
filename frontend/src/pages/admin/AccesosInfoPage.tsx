import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Users,
  Building2,
  ListChecks,
  KeyRound,
  ArrowRight,
  Lock,
  UserCog,
} from 'lucide-react'
import { ROLE_CATALOG, CARGO_CATALOG } from '@/lib/catalogos'
import AlertBanner from '@/components/AlertBanner/AlertBanner'
import styles from './AccesosInfoPage.module.css'

// ── The four management tabs ───────────────────────────────────────────
const CONCEPTS = [
  {
    icon: <ShieldCheck size={20} />,
    title: 'Roles',
    tone: 'violet',
    lead: 'Definen qué puede ver y hacer un usuario.',
    points: [
      'Hay dos roles inmutables del sistema (Administrador y Mesa de Partes) que no se pueden eliminar ni renombrar.',
      'Gestor, Personal y Auditor son presets editables: se pueden renombrar, recolorear o eliminar (si no tienen usuarios).',
      'Los administradores pueden crear roles personalizados adicionales.',
      'Un rol nuevo empieza sin acceso a ninguna página: se habilita desde Permisos de menú.',
    ],
  },
  {
    icon: <Users size={20} />,
    title: 'Usuarios',
    tone: 'blue',
    lead: 'Cada usuario tiene exactamente un rol de sistema.',
    points: [
      'El rol determina a qué secciones del menú accede el usuario.',
      'El rol siempre debe existir en el catálogo de roles.',
      'Cambiar el rol de un usuario actualiza sus accesos de inmediato.',
    ],
  },
  {
    icon: <Building2 size={20} />,
    title: 'Membresías por área',
    tone: 'teal',
    lead: 'Relacionan usuarios con áreas de la organización.',
    points: [
      'Un usuario puede pertenecer a varias áreas, cada una con un cargo.',
      'El área principal se usa para derivaciones y bandejas de trabajo.',
      'Las membresías son independientes del rol de sistema: uno controla el acceso al menú, la otra la pertenencia organizacional.',
    ],
  },
  {
    icon: <ListChecks size={20} />,
    title: 'Permisos de menú',
    tone: 'amber',
    lead: 'Matriz que cruza cada rol con cada página.',
    points: [
      'Cada celda indica si el rol puede ver esa página del menú.',
      'Los cambios se guardan al instante (un toggle por celda).',
      'El frontend usa estos permisos para mostrar u ocultar las opciones del menú lateral.',
    ],
  },
]

export default function AccesosInfoPage() {
  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <KeyRound size={22} /> Accesos y Permisos — Cómo funciona
          </h1>
          <p className={styles.subtitle}>
            Guía del modelo de control de acceso: roles, usuarios, membresías de área y
            permisos de menú.
          </p>
        </div>
        <Link to="/admin/accesos" className={styles.cta}>
          Ir a la gestión <ArrowRight size={16} />
        </Link>
      </header>

      {/* Intro banner */}
      <AlertBanner variant="info">
        El acceso a cada sección del sistema se controla con <strong>roles</strong>. Cada
        usuario tiene un rol y cada rol tiene habilitadas ciertas páginas del menú. Las{' '}
        <strong>membresías de área</strong> son una capa aparte que define a qué áreas
        pertenece el usuario dentro de la organización.
      </AlertBanner>

      {/* Concept cards */}
      <section className={styles.grid}>
        {CONCEPTS.map((c) => (
          <article key={c.title} className={`${styles.card} ${styles[c.tone]}`}>
            <div className={styles.cardHead}>
              <span className={styles.cardIcon}>{c.icon}</span>
              <div>
                <h2 className={styles.cardTitle}>{c.title}</h2>
                <p className={styles.cardLead}>{c.lead}</p>
              </div>
            </div>
            <ul className={styles.cardList}>
              {c.points.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      {/* System roles */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Lock size={18} /> Roles del sistema — qué hace cada uno
        </h2>
        <p className={styles.sectionSubtitle}>
          El rol define a qué páginas del menú accede el usuario. Los marcados como
          «Sistema» no pueden eliminarse ni renombrarse.
        </p>
        <div className={styles.roles}>
          {ROLE_CATALOG.map((r) => (
            <div key={r.name} className={styles.roleCard}>
              <div className={styles.roleCardTop}>
                <span className={styles.roleBadge} style={{ color: r.color, background: r.bg }}>
                  {r.label}
                </span>
                {r.system && <span className={styles.roleSystemTag}>Sistema</span>}
              </div>
              <code className={styles.roleName}>{r.name}</code>
              <p className={styles.roleAccess}>{r.detail}</p>
              <p className={styles.roleMeta}><strong>Acceso:</strong> {r.access}</p>
              <p className={styles.roleMeta}><strong>Ejemplo:</strong> {r.who}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cargos por área */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <UserCog size={18} /> Cargos por área — función en el flujo
        </h2>
        <p className={styles.sectionSubtitle}>
          El cargo define qué puede hacer la persona con los documentos que llegan al
          área, independientemente de su rol de sistema.
        </p>
        <div className={styles.roles}>
          {CARGO_CATALOG.map((c) => (
            <div key={c.value} className={styles.roleCard}>
              <span className={styles.roleBadge} style={{ color: '#3730a3', background: '#e0e7ff' }}>
                {c.label}
              </span>
              <code className={styles.roleName}>{c.value}</code>
              <p className={styles.roleAccess}>{c.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Flow */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Cómo se relacionan</h2>
        <div className={styles.flow}>
          <span className={styles.flowNode}><Users size={15} /> Usuario</span>
          <ArrowRight size={16} className={styles.flowArrow} />
          <span className={styles.flowNode}><ShieldCheck size={15} /> Rol</span>
          <ArrowRight size={16} className={styles.flowArrow} />
          <span className={styles.flowNode}><ListChecks size={15} /> Permisos de menú</span>
          <ArrowRight size={16} className={styles.flowArrow} />
          <span className={styles.flowNode}>Páginas visibles</span>
        </div>
        <p className={styles.flowHint}>
          En paralelo, las <strong>membresías de área</strong> vinculan al usuario con una o
          más áreas y su cargo, sin afectar el acceso al menú.
        </p>
      </section>
    </div>
  )
}
