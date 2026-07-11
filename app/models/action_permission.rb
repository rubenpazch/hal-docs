# Configurable authorization matrix for trámite (document) actions.
#
# Two kinds of "subject" can be granted an action:
#   • "role"  — a system role (system_roles.name): admin, manager, staff, …
#   • "cargo" — an area position_role (AreaMembership): jefe, coordinador, …
#
# A user may perform an action on a document when EITHER their system role is
# allowed OR their active cargo in the document's area is allowed (union / OR).
# This mirrors the historical DocumentPolicy behaviour (e.g. "visto bueno" was
# admin/manager OR coordinador/jefe of the area).
#
# The workflow rules (WHICH status allows an action) live in the frontend/
# services — this matrix only decides WHO.
class ActionPermission < ApplicationRecord
  SUBJECT_TYPES = %w[role cargo].freeze

  # Canonical trámite actions gated by this matrix.
  ACTION_KEYS = %w[
    recepcionar
    asignar
    derivar
    enviar_despacho
    visto_bueno
    anular
  ].freeze

  # Presentation metadata (used by the API + explanatory page).
  ACTION_META = {
    "recepcionar"     => { label: "Recepcionar",       description: "Aceptar un documento derivado al área (derivado → en proceso)." },
    "asignar"         => { label: "Asignar",           description: "Asignar el documento a un miembro del área." },
    "derivar"         => { label: "Derivar",           description: "Enviar el documento a otra área." },
    "enviar_despacho" => { label: "Enviar a despacho", description: "Pasar el documento a firma/despacho (en proceso → para despacho)." },
    "visto_bueno"     => { label: "Visto bueno",       description: "Dar el visto bueno del documento en despacho." },
    "anular"          => { label: "Anular",            description: "Anular (cancelar) el documento." }
  }.freeze

  # Cargos (area position_roles) available as subjects.
  CARGO_KEYS = AreaMembership.position_roles.keys.freeze

  # The admin role is always allowed everything and cannot be edited/disabled,
  # to avoid locking administrators out of the system.
  LOCKED_ROLES = %w[admin].freeze

  # Default matrix — reproduces the historical hard-coded behaviour so seeding
  # does not change how the system works today.
  DEFAULTS = {
    "role" => {
      "admin"          => ACTION_KEYS.index_with(true),
      "manager"        => ACTION_KEYS.index_with(true),
      "staff"          => ACTION_KEYS.index_with(false),
      "mesa_de_partes" => ACTION_KEYS.index_with(false)
    },
    "cargo" => {
      # jefe / coordinador could historically give "visto bueno" in their area.
      "jefe"           => ACTION_KEYS.index_with(false).merge("visto_bueno" => true),
      "coordinador"    => ACTION_KEYS.index_with(false).merge("visto_bueno" => true),
      "operador_linea" => ACTION_KEYS.index_with(false),
      "soporte"        => ACTION_KEYS.index_with(false)
    }
  }.freeze

  validates :subject_type, presence: true, inclusion: { in: SUBJECT_TYPES }
  validates :subject_key,  presence: true
  validates :action_key,   presence: true, inclusion: { in: ACTION_KEYS }
  validates :subject_key, uniqueness: { scope: [ :subject_type, :action_key ] }

  # System roles available as subjects (dynamic — from the DB).
  def self.role_keys
    SystemRole.pluck(:name)
  rescue ActiveRecord::StatementInvalid
    DEFAULTS["role"].keys
  end

  # Flat map { action_key => bool } for a subject.
  def self.map_for(subject_type, subject_key)
    where(subject_type: subject_type, subject_key: subject_key).pluck(:action_key, :allowed).to_h
  end

  # Fill any missing (subject, action) rows for a subject using DEFAULTS.
  def self.ensure_defaults!(subject_type, subject_key)
    existing = where(subject_type: subject_type, subject_key: subject_key).pluck(:action_key)
    defaults = DEFAULTS.dig(subject_type, subject_key) || ACTION_KEYS.index_with(false)
    (ACTION_KEYS - existing).each do |action_key|
      allowed = subject_type == "role" && LOCKED_ROLES.include?(subject_key) ? true : defaults.fetch(action_key, false)
      create!(subject_type: subject_type, subject_key: subject_key, action_key: action_key, allowed: allowed)
    end
  end

  # Ensure every current role and cargo has a full row set.
  def self.ensure_all_defaults!
    role_keys.each { |r| ensure_defaults!("role", r) }
    CARGO_KEYS.each { |c| ensure_defaults!("cargo", c) }
  end

  # Whole matrix as { "role" => { key => {action=>bool} }, "cargo" => {...} }.
  # Loaded in a single query; cached per-request to keep list rendering cheap.
  def self.matrix
    RequestStore.store[:action_permission_matrix] ||= begin
      data = { "role" => Hash.new { |h, k| h[k] = {} }, "cargo" => Hash.new { |h, k| h[k] = {} } }
      all.each { |ap| data[ap.subject_type][ap.subject_key][ap.action_key] = ap.allowed }
      data
    end
  end

  def self.clear_matrix_cache
    RequestStore.store.delete(:action_permission_matrix)
  end

  def self.role_allows?(role, action_key)
    return true if LOCKED_ROLES.include?(role.to_s)
    stored = matrix.dig("role", role.to_s)
    if stored&.key?(action_key.to_s)
      stored[action_key.to_s]
    else
      # Falta la fila explícita → usar el default histórico.
      !!DEFAULTS.dig("role", role.to_s, action_key.to_s)
    end
  end

  def self.cargo_allows?(cargo, action_key)
    stored = matrix.dig("cargo", cargo.to_s)
    if stored&.key?(action_key.to_s)
      stored[action_key.to_s]
    else
      !!DEFAULTS.dig("cargo", cargo.to_s, action_key.to_s)
    end
  end
end
