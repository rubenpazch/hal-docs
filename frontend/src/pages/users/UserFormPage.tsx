import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ChevronRight, Save } from 'lucide-react'
import api from '@/lib/api'
import Button from '@/components/Button/Button'
import TextField from '@/components/TextField/TextField'
import Select from '@/components/Select/Select'
import Combobox from '@/components/Combobox/Combobox'
import HelpButton from '@/components/HelpButton/HelpButton'
import InfoDrawer from '@/components/InfoDrawer/InfoDrawer'
import { ROLE_CATALOG, CARGO_CATALOG } from '@/lib/catalogos'
import type { AreasResponse } from '@/types/area'
import type { SystemRole } from '@/types/role'
import styles from './UserFormPage.module.css'

// ── Types ──────────────────────────────────────────────────────────────
interface ApiUser {
  id: number
  nombre: string
  apellido: string
  email: string
  dni: string
  telefono?: string
  role: string
  area_id?: number
  cargo?: string
  is_active: boolean
}

// ── Schemas ────────────────────────────────────────────────────────────
const createSchema = z
  .object({
    nombre:                z.string().min(1, 'Requerido'),
    apellido:              z.string().min(1, 'Requerido'),
    email:                 z.string().email('Correo inválido'),
    dni:                   z.string().length(8, 'Debe tener 8 dígitos').regex(/^\d+$/, 'Solo números'),
    telefono:              z.string().optional(),
    role:                  z.string().min(1, 'Requerido'),
    area_id:               z.string().optional(),
    position_role:         z.enum(['jefe', 'coordinador', 'operador_linea', 'soporte']).optional(),
    password:              z.string().min(6, 'Mínimo 6 caracteres'),
    password_confirmation: z.string().min(1, 'Requerido'),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirmation'],
  })

const editSchema = z
  .object({
    nombre:                z.string().min(1, 'Requerido'),
    apellido:              z.string().min(1, 'Requerido'),
    email:                 z.string().email('Correo inválido'),
    dni:                   z.string().length(8, 'Debe tener 8 dígitos').regex(/^\d+$/, 'Solo números'),
    telefono:              z.string().optional(),
    role:                  z.string().min(1, 'Requerido'),
    area_id:               z.string().optional(),
    position_role:         z.enum(['jefe', 'coordinador', 'operador_linea', 'soporte']).optional(),
    password:              z.string().optional(),
    password_confirmation: z.string().optional(),
  })
  .refine(
    (d) => !d.password || d.password === d.password_confirmation,
    { message: 'Las contraseñas no coinciden', path: ['password_confirmation'] }
  )

type CreateForm = z.infer<typeof createSchema>
type EditForm   = z.infer<typeof editSchema>
type FormValues = CreateForm | EditForm

// ── Component ──────────────────────────────────────────────────────────
export default function UserFormPage() {
  const { id } = useParams<{ id?: string }>()
  const isEditing = Boolean(id)
  const navigate   = useNavigate()
  const queryClient = useQueryClient()

  // ── Load user data when editing ──────────────────────────────────
  const { data: userData, isLoading: loadingUser } = useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const res = await api.get<{ user: ApiUser }>(`/users/${id}`)
      return res.data.user
    },
    enabled: isEditing,
  })

  // ── Load areas for dropdown ──────────────────────────────────────
  const { data: areasData } = useQuery({
    queryKey: ['areas'],
    queryFn: async () => {
      const res = await api.get<AreasResponse>('/areas')
      return res.data
    },
  })

  // ── Load system roles for the role dropdown (dynamic catalog) ────
  const { data: rolesData } = useQuery({
    queryKey: ['system-roles'],
    queryFn: async () => (await api.get<SystemRole[]>('/system_roles')).data,
  })

  // ── Form ─────────────────────────────────────────────────────────
  const schema = isEditing ? editSchema : createSchema

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: '', position_role: 'soporte', area_id: '' },
  })

  // Drawer de ayuda contextual para rol / cargo
  const [helpOpen, setHelpOpen] = useState<'role' | 'cargo' | null>(null)

  // Populate form once user data arrives
  useEffect(() => {
    if (userData) {
      reset({
        nombre:        userData.nombre,
        apellido:      userData.apellido,
        email:         userData.email,
        dni:           userData.dni,
        telefono:      userData.telefono ?? '',
        role:          userData.role,
        area_id:       userData.area_id ? String(userData.area_id) : '',
        position_role: (userData.cargo as EditForm['position_role']) ?? 'soporte',
        password:              '',
        password_confirmation: '',
      })
    }
  }, [userData, reset])

  // ── Mutations ─────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.post('/users', { user: { ...values, area_id: (values.area_id || undefined) } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Usuario creado exitosamente')
      navigate('/gestion/usuarios')
    },
    onError: (err: any) => applyServerErrors(err),
  })

  const updateMutation = useMutation({
    mutationFn: (values: FormValues) =>
      api.patch(`/users/${id}`, { user: { ...values, area_id: (values.area_id || undefined) } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['user', id] })
      toast.success('Usuario actualizado exitosamente')
      navigate('/gestion/usuarios')
    },
    onError: (err: any) => applyServerErrors(err),
  })

  function applyServerErrors(err: any) {
    const msgs: string[] = err?.response?.data?.errors ?? []
    if (msgs.length) {
      setError('root', { message: msgs.join(' | ') })
    } else {
      toast.error('Ocurrió un error inesperado')
    }
  }

  const onSubmit = (values: FormValues) => {
    if (isEditing) updateMutation.mutate(values)
    else createMutation.mutate(values)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  if (isEditing && loadingUser) {
    return (
      <div className={styles.page}>
        <p style={{ color: '#6b7280', fontSize: 14 }}>Cargando usuario…</p>
      </div>
    )
  }

  const fullName = userData
    ? `${userData.nombre} ${userData.apellido}`
    : ''

  return (
    <div className={styles.page}>
      {/* Ayuda contextual: qué hace cada rol / cargo */}
      <InfoDrawer
        open={helpOpen !== null}
        onClose={() => setHelpOpen(null)}
        title={helpOpen === 'cargo' ? 'Cargos del área' : 'Roles del sistema'}
        intro={
          helpOpen === 'cargo'
            ? 'El cargo define la función de la persona en el flujo del documento, independiente del rol de sistema.'
            : 'El rol define a qué páginas del menú accede el usuario.'
        }
        items={
          helpOpen === 'cargo'
            ? CARGO_CATALOG.map((c) => ({ title: c.label, code: c.value, detail: c.detail }))
            : ROLE_CATALOG.map((r) => ({
                title: r.label,
                code: r.name,
                detail: r.detail,
                meta: `Acceso: ${r.access}`,
                color: r.color,
              }))
        }
      />

      {/* Breadcrumb */}
      <nav className={styles.breadcrumb}>
        <Link to="/gestion/usuarios">Usuarios</Link>
        <ChevronRight size={13} />
        <span>{isEditing ? 'Editar usuario' : 'Nuevo usuario'}</span>
      </nav>

      {/* Header */}
      <div className={styles.header}>
        <h1>{isEditing ? `Editar: ${fullName}` : 'Nuevo Usuario'}</h1>
        <p>
          {isEditing
            ? 'Modifica los datos del usuario.'
            : 'Completa los datos para registrar un nuevo usuario en el sistema.'}
        </p>
      </div>

      {/* Card */}
      <div className={styles.card}>
        <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>

          {/* Server errors */}
          {errors.root && (
            <div className={styles.serverErrors}>
              <p>No se pudo guardar el usuario:</p>
              <ul>
                {errors.root.message?.split(' | ').map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ── Datos personales ── */}
          <p className={styles.sectionLabel}>Datos personales</p>

          <div className={styles.row}>
            <TextField
              label="Nombre *"
              placeholder="Juan"
              error={errors.nombre?.message}
              {...register('nombre')}
            />
            <TextField
              label="Apellido *"
              placeholder="Pérez"
              error={errors.apellido?.message}
              {...register('apellido')}
            />
          </div>

          <div className={styles.row}>
            <TextField
              label="Correo electrónico *"
              type="email"
              placeholder="usuario@empresa.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="DNI *"
              placeholder="12345678"
              maxLength={8}
              error={errors.dni?.message}
              {...register('dni')}
            />
          </div>

          <div className={styles.row}>
            <TextField
              label="Teléfono"
              type="tel"
              placeholder="987654321"
              {...register('telefono')}
            />
            <Select
              label="Rol del sistema *"
              labelAction={<HelpButton onClick={() => setHelpOpen('role')} label="Ver qué hace cada rol" />}
              placeholder="Selecciona un rol"
              error={errors.role?.message}
              options={(rolesData ?? []).map((r) => ({ value: r.name, label: r.display_name }))}
              {...register('role')}
            />
          </div>

          {/* ── Área y cargo ── */}
          <p className={styles.sectionLabel}>Área y cargo</p>

          <div className={styles.row}>
            <Combobox
              label="Área principal"
              placeholder="Sin área — busca y selecciona"
              emptyText="No se encontró el área"
              value={watch('area_id') ?? ''}
              onChange={(v) => setValue('area_id', v, { shouldValidate: true })}
              options={(areasData?.areas ?? []).map((a) => ({ value: String(a.id), label: a.name }))}
            />
            <Select
              label="Cargo en el área"
              labelAction={<HelpButton onClick={() => setHelpOpen('cargo')} label="Ver qué hace cada cargo" />}
              options={[
                { value: 'soporte', label: 'Soporte' },
                { value: 'operador_linea', label: 'Operador de Línea' },
                { value: 'coordinador', label: 'Coordinador' },
                { value: 'jefe', label: 'Jefe' },
              ]}
              {...register('position_role')}
            />
          </div>

          {/* ── Contraseña ── */}
          <p className={styles.sectionLabel}>
            {isEditing ? 'Cambiar contraseña (opcional)' : 'Contraseña'}
          </p>

          <div className={styles.row}>
            <TextField
              label={isEditing ? 'Nueva contraseña' : 'Contraseña *'}
              type="password"
              placeholder={isEditing ? 'Dejar vacío para no cambiar' : '••••••••'}
              error={'password' in errors ? errors.password?.message : undefined}
              {...register('password')}
            />
            <TextField
              label={isEditing ? 'Confirmar contraseña' : 'Confirmar contraseña *'}
              type="password"
              placeholder="••••••••"
              error={'password_confirmation' in errors ? errors.password_confirmation?.message : undefined}
              {...register('password_confirmation')}
            />
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <Link to="/gestion/usuarios" className={styles.btnCancel}>
              Cancelar
            </Link>
            <Button
              type="submit"
              icon={<Save size={15} />}
              loading={isPending || isSubmitting}
            >
              {isPending
                ? isEditing ? 'Guardando…' : 'Creando…'
                : isEditing ? 'Guardar cambios' : 'Crear Usuario'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
