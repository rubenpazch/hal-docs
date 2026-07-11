class User < ApplicationRecord
  include Discard::Model

  devise :database_authenticatable, :registerable,
         :recoverable, :rememberable, :validatable,
         :jwt_authenticatable, jwt_revocation_strategy: JwtDenylist

  has_paper_trail

  # Primary area (for convenience)
  belongs_to :area, optional: true

  # Can belong to multiple areas with different roles
  has_many :area_memberships, dependent: :destroy
  has_many :areas, through: :area_memberships

  # Digital certificates
  has_many :digital_certificates, dependent: :destroy

  # Encargatura (temporary delegation)
  has_many :delegations_as_titular,   class_name: "Delegation", foreign_key: :titular_id,   dependent: :destroy
  has_many :delegations_as_encargado, class_name: "Delegation", foreign_key: :encargado_id, dependent: :destroy

  # System-level role — stored as string, validated against system_roles table
  validates :role, presence: true
  validate  :role_must_exist

  def admin?   = role == "admin"
  def manager? = role == "manager"
  def staff?   = role == "staff"
  def has_role?(name) = role == name.to_s

  validates :nombre, presence: true
  validates :apellido, presence: true
  validates :dni, presence: true, uniqueness: true, length: { is: 8 }

  def full_name
    "#{nombre} #{apellido}"
  end

  # Ransack 4+ requires explicit allowlisting of searchable attributes.
  # Se excluyen deliberadamente los campos sensibles (encrypted_password,
  # reset_password_token, etc.).
  def self.ransackable_attributes(_auth_object = nil)
    %w[nombre apellido email dni telefono role area_id cargo created_at updated_at id]
  end

  def self.ransackable_associations(_auth_object = nil)
    %w[area area_memberships]
  end

  def primary_position
    area_memberships.active.find_by(area: area)&.position_role
  end

  # { area_id => ["jefe", "coordinador", ...] } for the user's ACTIVE memberships.
  # Memoized so rendering a list of documents doesn't re-query per row.
  def active_cargos_by_area
    @active_cargos_by_area ||= area_memberships.active.each_with_object(Hash.new { |h, k| h[k] = [] }) do |m, acc|
      acc[m.area_id] << m.position_role
    end
  end

  private

  def role_must_exist
    return if role.blank?
    unless SystemRole.where(name: role).exists?
      errors.add(:role, "no es un rol válido del sistema")
    end
  end
end
