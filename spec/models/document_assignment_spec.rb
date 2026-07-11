require "rails_helper"

RSpec.describe DocumentAssignment, type: :model do
  subject(:assignment) { build(:document_assignment) }

  it { is_expected.to belong_to(:document) }
  it { is_expected.to belong_to(:assignee).class_name("User") }
  it { is_expected.to belong_to(:area) }
  it { is_expected.to belong_to(:assigned_by).class_name("User").optional }

  it { is_expected.to define_enum_for(:status).with_values(pendiente: 0, en_proceso: 1, completado: 2, reasignado: 3) }

  describe "task_type validation" do
    it "is valid with a known task type" do
      assignment.task_type = "para_vb"
      expect(assignment).to be_valid
    end

    it "is invalid with an unknown task type" do
      assignment.task_type = "nope"
      expect(assignment).not_to be_valid
    end
  end

  describe "assigned_at" do
    it "is auto-set before validation when nil" do
      assignment.assigned_at = nil
      assignment.valid?
      expect(assignment.assigned_at).to be_present
    end
  end

  describe "scopes and helpers" do
    let(:document) { create(:document) }

    it ".active returns pendiente and en_proceso only" do
      pendiente  = create(:document_assignment, document: document, status: :pendiente)
      en_proceso = create(:document_assignment, document: document, status: :en_proceso)
      create(:document_assignment, document: document, status: :completado)
      create(:document_assignment, document: document, status: :reasignado)

      expect(DocumentAssignment.active).to contain_exactly(pendiente, en_proceso)
    end

    it "#active? is true for held assignments" do
      expect(build(:document_assignment, status: :pendiente)).to be_active
      expect(build(:document_assignment, status: :completado)).not_to be_active
    end
  end
end
