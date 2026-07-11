export interface DelegationUser {
  id: number
  nombre: string
  apellido: string
  full_name: string
}

export interface Delegation {
  id: number
  starts_at: string
  ends_at: string
  can_sign: boolean
  reason?: string | null
  active: boolean
  created_at: string
  titular: DelegationUser
  encargado: DelegationUser
}

export interface DelegationsResponse {
  as_titular: Delegation[]
  as_encargado: Delegation[]
}

export interface Colleague {
  id: number
  full_name: string
  dni: string
}
