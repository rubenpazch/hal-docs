require "rails_helper"

RSpec.describe DocumentFlow, type: :model do
  subject(:flow) { build(:document_flow) }

  # Associations
  it { is_expected.to belong_to(:document) }
  it { is_expected.to belong_to(:from_area).class_name("Area").optional }
  it { is_expected.to belong_to(:to_area).class_name("Area").optional }
  it { is_expected.to belong_to(:performed_by).class_name("User") }

  # Validations
  it { is_expected.to validate_presence_of(:action) }
  it { is_expected.to validate_inclusion_of(:action).in_array(DocumentFlow::ACTIONS) }

  it "includes 'recepcionado' among the valid actions" do
    expect(DocumentFlow::ACTIONS).to include("recepcionado")
  end

  it "includes 'visto_bueno' among the valid actions" do
    expect(DocumentFlow::ACTIONS).to include("visto_bueno")
  end

  # task_type (proveído) is optional but, when present, must be a known value
  describe "task_type (proveído)" do
    it "is valid when nil" do
      flow.task_type = nil
      expect(flow).to be_valid
    end

    it "is valid with a known task type" do
      flow.task_type = "para_vb"
      expect(flow).to be_valid
    end

    it "is invalid with an unknown task type" do
      flow.task_type = "cualquier_cosa"
      expect(flow).not_to be_valid
      expect(flow.errors[:task_type]).to be_present
    end

    it "accepts every value in TASK_TYPES" do
      DocumentFlow::TASK_TYPES.each do |tt|
        flow.task_type = tt
        expect(flow).to be_valid, "expected #{tt} to be a valid task_type"
      end
    end
  end

  # performed_at is auto-set by before_validation callback, so shoulda-matchers
  # cannot prove the validation by setting it to nil (the callback re-fills it).
  it "auto-sets performed_at before validation when nil" do
    flow.performed_at = nil
    flow.valid?
    expect(flow.performed_at).to be_present
  end
end
