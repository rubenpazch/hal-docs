import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Plus, Pencil, RotateCcw, Trash2, Users, ArrowUp, ArrowDown, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/lib/api'
import ConfirmInline from '@/components/ConfirmInline/ConfirmInline'
import Select from '@/components/Select/Select'
import Combobox from '@/components/Combobox/Combobox'
import Drawer from '@/components/Drawer/Drawer'
import Pagination from '@/components/Pagination/Pagination'
import type { PaginationMeta } from '@/types/document'
import type { SystemRole } from '@/types/role'
import styles from './UsersPage.module.css'

// ── Types ──────────────────────────────────────────────────────────────
interface ApiUser {
  id: number
  nombre: string
  apellido: string
  full_name: string
  email: string
  dni: string
  telefono?: string
  role: string
  area_id?: number
  area_name?: string
  is_active: boolean
  cargo?: string
}

// ── Helpers ────────────────────────────────────────────────────────────
const ROLE_BADGE: Record<string, string> = {
  admin:   styles.badgeAdmin,
  manager: styles.badgeManager,
  staff:   styles.badgeStaff,
}

const ROLE_LABEL: Record<string, string> = {
  admin:          'Admin',
  manager:        'Gestor',
  staff:          'Personal',
  mesa_de_partes: 'Mesa de Partes',
  auditor:        'Auditor',
}

const POSITION_LABEL: Record<string, string> = {
  jefe:           'Jefe',
  coordinador:    'Coordinador',
  operador_linea: 'Op. de Línea',
  soporte:        'Soporte',
}

// ── Skeleton row ───────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <tr>
      <td><div className={styles.skeletonLine} style={{ width: '70%' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '60px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '80px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '70px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '50px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '50px' }} /></td>
      <td />
    </tr>
  )
}

// ── Main ───────────────────────────────────────────────────────────────
export default function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [confirmingId, setConfirmingId] = useState<number | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const perPage = 15

  // Estado derivado de la URL (fuente de verdad para paginación / filtros / orden)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const filterArea = searchParams.get('area') ?? ''
  const filterCargo = searchParams.get('cargo') ?? ''
  const filterRole = searchParams.get('role') ?? ''
  const filterEstado = searchParams.get('estado') ?? ''
  const sortDir: 'asc' | 'desc' = searchParams.get('sort') === 'desc' ? 'desc' : 'asc'
  const urlSearch = searchParams.get('q') ?? ''

  const queryClient = useQueryClient()

  // Actualiza los query params de la URL (elimina los vacíos; por defecto vuelve a page 1)
  const patchParams = useCallback(
    (updates: Record<string, string | number | null>, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          Object.entries(updates).forEach(([k, v]) => {
            if (v === null || v === '' || v === undefined) next.delete(k)
            else next.set(k, String(v))
          })
          if (resetPage) next.delete('page')
          return next
        },
        { replace: false },
      )
    },
    [setSearchParams],
  )

  // Búsqueda con debounce → URL (?q=)
  const [search, setSearch] = useState(urlSearch)
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== urlSearch) patchParams({ q: search || null })
    }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  // Sincroniza el input si la URL cambia por navegación (atrás/adelante)
  useEffect(() => {
    setSearch(urlSearch)
  }, [urlSearch])

  // Áreas y roles para los filtros (opciones)
  const { data: areasData } = useQuery({
    queryKey: ['areas', 'options'],
    queryFn: async () =>
      (await api.get<{ areas: { id: number; name: string }[] }>('/areas')).data.areas,
  })
  const { data: rolesData } = useQuery({
    queryKey: ['system-roles'],
    queryFn: async () => (await api.get<SystemRole[]>('/system_roles')).data,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['users', urlSearch, filterArea, filterCargo, filterRole, filterEstado, sortDir, page],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage, sort_dir: sortDir }
      if (urlSearch) params.q = { nombre_or_apellido_or_email_cont: urlSearch }
      if (filterArea) params.area_id = filterArea
      if (filterCargo) params.cargo = filterCargo
      if (filterRole) params.role = filterRole
      if (filterEstado) params.estado = filterEstado
      const res = await api.get<{ users: ApiUser[]; meta: PaginationMeta }>('/users', { params })
      return res.data
    },
    placeholderData: (prev) => prev,
  })

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/users/${id}`),
    onSuccess: () => {
      toast.success('Usuario desactivado')
      setConfirmingId(null)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: () => toast.error('No se pudo desactivar el usuario'),
  })

  const restoreMutation = useMutation({
    mutationFn: (id: number) => api.patch(`/users/${id}/restore`),
    onSuccess: () => {
      toast.success('Usuario reactivado')
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: () => toast.error('No se pudo reactivar el usuario'),
  })

  const users = data?.users ?? []
  const meta = data?.meta
  const total = meta?.total ?? 0

  // Opciones de filtro
  const areaOptions = (Array.isArray(areasData) ? areasData : []).map((a) => ({ value: String(a.id), label: a.name }))
  const roleOptions = (Array.isArray(rolesData) ? rolesData : []).map((r) => ({ value: r.name, label: r.display_name }))

  const activeFilterCount = [filterArea, filterCargo, filterRole, filterEstado].filter(Boolean).length
  const hasFilters = activeFilterCount > 0
  const clearFilters = () => patchParams({ area: null, cargo: null, role: null, estado: null })

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Gestión de Usuarios</h1>
          <p>
            {isLoading
              ? 'Cargando...'
              : `${total} usuario${total !== 1 ? 's' : ''}${hasFilters || urlSearch ? ' (filtrados)' : ' registrados'}`}
          </p>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.searchBar}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Buscar usuarios..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={styles.filterBtn}
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={15} />
            Filtros y orden
            {activeFilterCount > 0 && <span className={styles.filterCount}>{activeFilterCount}</span>}
          </button>

          <Link to="/gestion/usuarios/nuevo" className={styles.btnPrimary}>
            <Plus size={16} />
            Nuevo Usuario
          </Link>
        </div>
      </div>

      {/* Filtros y orden (drawer) */}
      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtros y orden">
        <div className={styles.drawerFilters}>
          <div className={styles.drawerField}>
            <label>Área</label>
            <Combobox
              placeholder="Todas las áreas"
              value={filterArea}
              onChange={(v) => patchParams({ area: v || null })}
              options={areaOptions}
              emptyText="Sin áreas"
            />
          </div>

          <div className={styles.drawerField}>
            <label>Cargo</label>
            <Select
              placeholder="Todos los cargos"
              value={filterCargo}
              onChange={(e) => patchParams({ cargo: e.target.value || null })}
              options={Object.entries(POSITION_LABEL).map(([value, label]) => ({ value, label }))}
            />
          </div>

          <div className={styles.drawerField}>
            <label>Rol</label>
            <Select
              placeholder="Todos los roles"
              value={filterRole}
              onChange={(e) => patchParams({ role: e.target.value || null })}
              options={roleOptions}
            />
          </div>

          <div className={styles.drawerField}>
            <label>Estado</label>
            <Select
              placeholder="Todos los estados"
              value={filterEstado}
              onChange={(e) => patchParams({ estado: e.target.value || null })}
              options={[
                { value: 'activo', label: 'Activo' },
                { value: 'inactivo', label: 'Inactivo' },
              ]}
            />
          </div>

          <div className={styles.drawerField}>
            <label>Ordenar por nombre</label>
            <Select
              value={sortDir}
              onChange={(e) => patchParams({ sort: e.target.value })}
              options={[
                { value: 'asc', label: 'A → Z (ascendente)' },
                { value: 'desc', label: 'Z → A (descendente)' },
              ]}
            />
          </div>

          <div className={styles.drawerActions}>
            {hasFilters && (
              <button type="button" className={styles.clearFilters} onClick={clearFilters}>
                Limpiar filtros
              </button>
            )}
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => setFiltersOpen(false)}
            >
              Ver resultados
            </button>
          </div>
        </div>
      </Drawer>

      {/* Table */}
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>
                <button
                  type="button"
                  className={styles.sortHeader}
                  onClick={() => patchParams({ sort: sortDir === 'asc' ? 'desc' : 'asc' })}
                  title="Ordenar alfabéticamente"
                >
                  Usuario
                  {sortDir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
                </button>
              </th>
              <th>DNI</th>
              <th>Área</th>
              <th>Cargo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              : users.length === 0
              ? (
                <tr>
                  <td colSpan={7}>
                    <div className={styles.emptyState}>
                      <Users size={32} style={{ margin: '0 auto', opacity: 0.3 }} />
                      <p>No se encontraron usuarios</p>
                    </div>
                  </td>
                </tr>
              )
              : users.map((user) => (
                <tr key={user.id} className={!user.is_active ? styles.inactiveRow : undefined}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>
                        {user.nombre[0]}{user.apellido[0]}
                      </div>
                      <div>
                        <div className={styles.userName}>{user.full_name}</div>
                        <div className={styles.userEmail}>{user.email}</div>
                      </div>
                    </div>
                  </td>

                  <td>{user.dni}</td>

                  <td>
                    {user.area_name ?? <span style={{ color: '#9ca3af' }}>—</span>}
                  </td>

                  <td>
                    {user.cargo
                      ? POSITION_LABEL[user.cargo] ?? user.cargo
                      : <span style={{ color: '#9ca3af' }}>—</span>}
                  </td>

                  <td>
                    <span className={`${styles.badge} ${ROLE_BADGE[user.role] ?? styles.badgeStaff}`}>
                      {ROLE_LABEL[user.role] ?? user.role}
                    </span>
                  </td>

                  <td>
                    <span className={`${styles.badge} ${user.is_active ? styles.badgeActive : styles.badgeInactive}`}>
                      {user.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>

                  <td className={styles.actionsCell}>
                    {confirmingId === user.id ? (
                      <ConfirmInline
                        message={`¿Desactivar a ${user.nombre}?`}
                        confirmLabel="Sí, desactivar"
                        loading={deactivateMutation.isPending}
                        onConfirm={() => deactivateMutation.mutate(user.id)}
                        onCancel={() => setConfirmingId(null)}
                      />
                    ) : (
                      <div className={styles.rowActions}>
                        <Link
                          to={`/gestion/usuarios/${user.id}/editar`}
                          className={styles.iconBtn}
                          title="Editar"
                        >
                          <Pencil size={14} />
                        </Link>

                        {user.is_active ? (
                          <button
                            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                            title="Desactivar"
                            onClick={() => setConfirmingId(user.id)}
                            type="button"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : (
                          <button
                            className={`${styles.iconBtn} ${styles.iconBtnSuccess}`}
                            title="Reactivar"
                            onClick={() => restoreMutation.mutate(user.id)}
                            disabled={restoreMutation.isPending}
                            type="button"
                          >
                            <RotateCcw size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {!isLoading && meta && total > 0 && (
        <Pagination meta={meta} onPageChange={(p) => patchParams({ page: p <= 1 ? null : p }, false)} />
      )}
    </div>
  )
}
