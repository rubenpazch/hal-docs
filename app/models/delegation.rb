class Delegation < ApplicationRecord
  belongs_to :titular,   class_name: "User"
  belongs_to :encargado, class_name: "User"

  validates :starts_at, presence: true
  validates :ends_at,   presence: true
  validate  :ends_after_starts
  validate  :distinct_users

  # Delegations whose window contains the given moment.
  scope :active_at,     ->(time = Time.current) { where("starts_at <= ? AND ends_at >= ?", time, time) }
  scope :for_encargado, ->(user) { where(encargado: user) }
  scope :for_titular,   ->(user) { where(titular: user) }
  scope :ordered,       -> { order(starts_at: :desc) }

  def active?(at = Time.current)
    starts_at.present? && ends_at.present? && starts_at <= at && ends_at >= at
  end

  private

  def ends_after_starts
    return if starts_at.blank? || ends_at.blank?
    errors.add(:ends_at, "debe ser posterior a la fecha de inicio") if ends_at <= starts_at
  end

  def distinct_users
    return if titular_id.blank? || encargado_id.blank?
    errors.add(:encargado_id, "no puede ser el mismo titular") if titular_id == encargado_id
  end
end
