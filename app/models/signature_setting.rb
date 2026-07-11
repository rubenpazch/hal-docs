# Global, institution-wide configuration for the visible digital-signature stamp
# that is drawn onto signed PDFs. This is a *singleton*: exactly one row exists
# for the whole system and it is edited only by administrators.
#
# Use `SignatureSetting.instance` everywhere instead of querying directly.
class SignatureSetting < ApplicationRecord
  has_one_attached :logo

  # The fields that may be rendered inside the stamp, in the order the admin
  # chooses. Anything outside this list is ignored.
  ALLOWED_FIELDS = %w[nombre dni cargo area reason fecha].freeze

  HEX_COLOR = /\A#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\z/

  validates :accent_color, :text_color, :bg_color, format: { with: HEX_COLOR }
  validates :width,  numericality: { greater_than: 0, less_than_or_equal_to: 400 }
  validates :height, numericality: { greater_than: 0, less_than_or_equal_to: 200 }
  validate  :fields_must_be_allowed

  # Returns the one and only settings row, creating it with defaults on first use.
  def self.instance
    first || create!
  end

  def logo_attached?
    logo.attached?
  end

  private

  def fields_must_be_allowed
    return if fields.blank?

    invalid = Array(fields) - ALLOWED_FIELDS
    return if invalid.empty?

    errors.add(:fields, "contiene campos no válidos: #{invalid.join(', ')}")
  end
end
