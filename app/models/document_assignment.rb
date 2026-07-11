class DocumentAssignment < ApplicationRecord
  belongs_to :document
  belongs_to :assignee, class_name: "User"
  belongs_to :area
  belongs_to :assigned_by, class_name: "User", optional: true

  # Same proveído vocabulary as DocumentFlow — the instruction for the assignee.
  TASK_TYPES = %w[por_revision para_atencion para_vb para_firma para_conocimiento subsanar].freeze

  enum :status, {
    pendiente:  0,
    en_proceso: 1,
    completado: 2,
    reasignado: 3
  }, default: :pendiente

  validates :task_type, inclusion: { in: TASK_TYPES }
  validates :assigned_at, presence: true

  before_validation :set_assigned_at

  # Assignments still held by their assignee (not completed nor reassigned).
  scope :active,  -> { where(status: [statuses[:pendiente], statuses[:en_proceso]]) }
  scope :ordered, -> { order(assigned_at: :desc) }

  def active?
    pendiente? || en_proceso?
  end

  private

  def set_assigned_at
    self.assigned_at ||= Time.current
  end
end
