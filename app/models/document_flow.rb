class DocumentFlow < ApplicationRecord
  belongs_to :document
  belongs_to :from_area, class_name: "Area", optional: true
  belongs_to :to_area, class_name: "Area", optional: true
  belongs_to :performed_by, class_name: "User"

  ACTIONS = %w[registrado derivado delegado avance recepcionado visto_bueno devuelto finalizado anulado].freeze

  # Typed instruction ("proveído") that travels with a derivation, telling the
  # destination actor what to do. Modeled after SISGEDO's "Acciones" field.
  TASK_TYPES = %w[
    por_revision para_atencion para_vb para_firma para_conocimiento subsanar
  ].freeze

  validates :action, presence: true, inclusion: { in: ACTIONS }
  validates :task_type, inclusion: { in: TASK_TYPES }, allow_nil: true
  validates :performed_at, presence: true

  before_validation :set_performed_at

  scope :ordered, -> { order(performed_at: :asc) }

  private

  def set_performed_at
    self.performed_at ||= Time.current
  end
end
