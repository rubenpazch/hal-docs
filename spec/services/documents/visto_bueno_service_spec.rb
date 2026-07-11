require "rails_helper"

RSpec.describe Documents::VistoBuenoService do
  let(:area)     { create(:area) }
  let(:user)     { create(:user) }
  let(:document) { create(:document, area: area, status: :para_despacho) }

  describe ".call" do
    it "succeeds and records a visto_bueno flow when in para_despacho" do
      result = described_class.call(document: document, performed_by: user)
      expect(result).to be_success
      flow = result.document.document_flows.last
      expect(flow.action).to eq("visto_bueno")
      expect(flow.to_status).to eq("para_despacho")
    end

    it "does not change the document status" do
      result = described_class.call(document: document, performed_by: user)
      expect(result.document.status).to eq("para_despacho")
    end

    it "completes a pending para_vb assignment" do
      assignment = create(:document_assignment, document: document, area: area,
                          task_type: "para_vb", status: :pendiente)
      described_class.call(document: document, performed_by: user)
      expect(assignment.reload).to be_completado
    end

    it "leaves a non-vb assignment untouched" do
      assignment = create(:document_assignment, document: document, area: area,
                          task_type: "para_atencion", status: :pendiente)
      described_class.call(document: document, performed_by: user)
      expect(assignment.reload).to be_pendiente
    end

    it "fails when the document is not in para_despacho" do
      document.update_column(:status, Document.statuses[:en_proceso])
      result = described_class.call(document: document, performed_by: user)
      expect(result).not_to be_success
      expect(result.errors.first).to match(/para despacho/)
    end
  end
end
