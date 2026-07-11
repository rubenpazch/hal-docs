import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Search, Plus, Building2, Users, ChevronRight, Pencil, Trash2, RotateCcw, EyeOff, Eye } from 'lucide-react'
import api from '@/lib/api'
import type { Area, AreaType } from '@/types/area'
import type { PaginationMeta } from '@/types/document'
import Pagination from '@/components/Pagination/Pagination'
import styles from './AreasPage.module.css'

type AreasTreeResponse = { areas: Area[]; meta: PaginationMeta & { total_areas: number } }

// ── Helpers ────────────────────────────────────────────────────────────
const TYPE_LABEL: Record<AreaType, string> = {
  gerencia:     'Gerencia',
  departamento: 'Departamento',
  equipo:       'Equipo',
  unidad:       'Unidad',
}

const TYPE_CLASS: Record<AreaType, string> = {
  gerencia:     styles.typeGerencia,
  departamento: styles.typeDepartamento,
  equipo:       styles.typeEquipo,
  unidad:       styles.typeUnidad,
}

// ── Skeleton row ───────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <tr className={styles.skeletonRow}>
      <td><div className={styles.skeletonLine} style={{ width: '60%' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '70px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '40px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '40px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '50px' }} /></td>
      <td><div className={styles.skeletonLine} style={{ width: '70px' }} /></td>
    </tr>
  )
}

// ── Main component ─────────────────────────────────────────────────────
export default function AreasPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [page, setPage] = useState(1)
  const perPage = 20

  const queryClient = useQueryClient()

  // Búsqueda con debounce (server-side)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  const { data, isLoading } = useQuery({
    queryKey: ['areas-tree', page, perPage, debouncedSearch],
    queryFn: async () => {
      const params: Record<string, unknown> = { page, per_page: perPage }
      if (debouncedSearch) params.q = { name_or_description_cont: debouncedSearch }
      const res = await api.get<AreasTreeResponse>('/areas', { params })
      return res.data
    },
    placeholderData: (prev) => prev,
  })

  // ── Mutations ──────────────────────────────────────────────────────
  const invalidateAreas = () => {
    queryClient.invalidateQueries({ queryKey: ['areas-tree'] })
    queryClient.invalidateQueries({ queryKey: ['areas'] })
  }

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/areas/${id}`),
    onSuccess: () => {
      invalidateAreas()
      toast.success('Área desactivada')
    },
    onError: () => toast.error('No se pudo desactivar el área'),
  })

  const restoreMutation = useMutation({
    mutationFn: (id: number) => api.patch(`/areas/${id}/restore`),
    onSuccess: () => {
      invalidateAreas()
      toast.success('Área reactivada')
    },
    onError: () => toast.error('No se pudo reactivar el área'),
  })

  // ── Aplanar el árbol anidado para mostrarlo en la tabla ───────────
  // La API devuelve las raíces (o coincidencias) ya anidadas por parent_id,
  // sin duplicar subáreas, así que basta recorrer `children` recursivamente.
  function flattenTree(areas: Area[], depth = 0): (Area & { depth: number })[] {
    return areas.flatMap((a) => [
      { ...a, depth },
      ...((a.children?.length ?? 0) > 0 ? flattenTree(a.children!, depth + 1) : []),
    ])
  }

  const rows = data ? flattenTree(data.areas) : []
  const meta = data?.meta

  const handleDeactivate = (area: Area) => {
    if (!confirm(`¿Desactivar el área "${area.name}"? Sus sub-áreas perderán el vínculo de padre.`)) return
    deactivateMutation.mutate(area.id)
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Áreas Organizacionales</h1>
          <p>
            {isLoading && !data
              ? 'Cargando...'
              : `${meta?.total_areas ?? 0} área${(meta?.total_areas ?? 0) !== 1 ? 's' : ''} registrada${(meta?.total_areas ?? 0) !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Link to="/gestion/areas/nuevo" className={styles.btnNew}>
          <Plus size={16} />
          Nueva Área
        </Link>
      </div>

      {/* Search bar */}
      <div className={styles.searchBar}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar área..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className={`${styles.toggleInactive} ${showInactive ? styles.toggleInactiveActive : ''}`}
          onClick={() => setShowInactive((v) => !v)}
          type="button"
        >
          {showInactive ? <Eye size={14} /> : <EyeOff size={14} />}
          {showInactive ? 'Ocultar inactivas' : 'Mostrar inactivas'}
        </button>
      </div>

      {/* Table */}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Área</th>
              <th>Tipo</th>
              <th>Sub-áreas</th>
              <th>Miembros</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
              : rows.length === 0
              ? (
                <tr>
                  <td colSpan={6}>
                    <div className={styles.empty}>
                      <Building2 size={38} />
                      <h3>{search ? 'Sin resultados' : 'No hay áreas registradas'}</h3>
                      <p>
                        {search
                          ? 'Intenta con otro término de búsqueda.'
                          : 'Crea la primera área organizacional.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )
              : rows.map((area) => {
                const isActive = true // all returned by API are active (kept)
                return (
                  <tr key={area.id} className={!isActive ? styles.inactiveRow : undefined}>
                    {/* Name + hierarchy indent */}
                    <td>
                      <div className={styles.areaName} style={{ paddingLeft: area.depth * 20 }}>
                        {area.depth > 0 && (
                          <ChevronRight size={13} style={{ display: 'inline', marginRight: 4, color: '#9ca3af' }} />
                        )}
                        {area.name}
                      </div>
                      {area.description && (
                        <div className={styles.parentPath}>
                          {area.description.length > 60
                            ? area.description.slice(0, 60) + '…'
                            : area.description}
                        </div>
                      )}
                    </td>

                    {/* Type */}
                    <td>
                      <span className={`${styles.typeBadge} ${TYPE_CLASS[area.area_type]}`}>
                        {TYPE_LABEL[area.area_type]}
                      </span>
                    </td>

                    {/* Children count */}
                    <td>
                      <span className={styles.countChip}>
                        <Building2 size={13} />
                        {area.children_count}
                      </span>
                    </td>

                    {/* Members count */}
                    <td>
                      <span className={styles.countChip}>
                        <Users size={13} />
                        {area.members_count}
                      </span>
                    </td>

                    {/* Status */}
                    <td>
                      <span className={`${styles.statusBadge} ${isActive ? styles.statusActive : styles.statusInactive}`}>
                        {isActive ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td>
                      <div className={styles.actions}>
                        <Link
                          to={`/gestion/areas/${area.id}/editar`}
                          className={styles.btnIcon}
                          title="Editar"
                        >
                          <Pencil size={14} />
                        </Link>

                        {isActive ? (
                          <button
                            className={`${styles.btnIcon} ${styles.btnIconDanger}`}
                            onClick={() => handleDeactivate(area)}
                            disabled={deactivateMutation.isPending}
                            title="Desactivar"
                            type="button"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : (
                          <button
                            className={`${styles.btnIcon} ${styles.btnIconRestore}`}
                            onClick={() => restoreMutation.mutate(area.id)}
                            disabled={restoreMutation.isPending}
                            title="Reactivar"
                            type="button"
                          >
                            <RotateCcw size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>

      {!isLoading && meta && meta.total > 0 && (
        <Pagination meta={meta} onPageChange={setPage} />
      )}
    </div>
  )
}
