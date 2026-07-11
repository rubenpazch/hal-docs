require "rails_helper"

RSpec.describe Assignments::AssignService do
  let(:area)     { create(:area) }
  let(:document) { create(:document, area: area) }
  let(:actor)    { create(:user) }

  describe ".call — explicit assignee" do
    let(:assignee) { create(:user) }

    subject(:result) do
      described_class.call(document: document, area: area, task_type: "para_vb",
                           assignee: assignee, assigned_by: actor)
    end

    it { is_expected.to be_success }

    it "creates a pendiente assignment for the assignee" do
      expect { result }.to change(DocumentAssignment, :count).by(1)
      expect(result.assignment.assignee).to eq(assignee)
      expect(result.assignment.task_type).to eq("para_vb")
      expect(result.assignment).to be_pendiente
    end

    it "sets the document's current_assignee" do
      result
      expect(document.reload.current_assignee).to eq(assignee)
    end
  end

  describe ".call — auto-resolved assignee" do
    it "uses ResolveService when no assignee is given" do
      member = create(:user)
      create(:area_membership, area: area, user: member, position_role: :operador_linea)

      result = described_class.call(document: document, area: area, assigned_by: actor)
      expect(result).to be_success
      expect(result.assignment.assignee).to eq(member)
      expect(result.assignment.task_type).to eq("para_atencion")
    end
  end

  describe ".call — reassignment supersedes the previous one" do
    let(:first)  { create(:user) }
    let(:second) { create(:user) }

    it "marks the previous active assignment as reasignado" do
      first_result = described_class.call(document: document, area: area, assignee: first, assigned_by: actor)
      described_class.call(document: document, area: area, assignee: second, assigned_by: actor)

      expect(first_result.assignment.reload).to be_reasignado
      expect(document.reload.current_assignee).to eq(second)
      expect(document.document_assignments.active.count).to eq(1)
    end
  end

  describe ".call — failure paths" do
    it "fails when the area has no assignable members and no assignee given" do
      result = described_class.call(document: document, area: area, assigned_by: actor)
      expect(result).not_to be_success
      expect(result.errors.first).to match(/usuario disponible/)
    end

    it "fails when the area is nil" do
      result = described_class.call(document: document, area: nil, assigned_by: actor)
      expect(result).not_to be_success
      expect(result.errors.first).to match(/área asignada/)
    end
  end
end
