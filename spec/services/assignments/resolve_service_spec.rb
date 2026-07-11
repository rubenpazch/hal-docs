require "rails_helper"

RSpec.describe Assignments::ResolveService do
  let(:area) { create(:area) }

  describe ".call" do
    it "returns nil when the area is nil" do
      expect(described_class.call(document: nil, area: nil)).to be_nil
    end

    it "returns nil when the area has no active members" do
      expect(described_class.call(document: nil, area: area)).to be_nil
    end

    it "ignores inactive members" do
      user = create(:user)
      create(:area_membership, area: area, user: user, is_active: false)
      expect(described_class.call(document: nil, area: area)).to be_nil
    end

    it "returns the only member when the area has exactly one" do
      user = create(:user)
      create(:area_membership, area: area, user: user)
      expect(described_class.call(document: nil, area: area)).to eq(user)
    end

    it "prefers an operador de línea over other roles" do
      jefe     = create(:user)
      operador = create(:user)
      create(:area_membership, area: area, user: jefe, position_role: :jefe)
      create(:area_membership, area: area, user: operador, position_role: :operador_linea)

      expect(described_class.call(document: nil, area: area)).to eq(operador)
    end

    it "picks the least-loaded operador when several exist" do
      busy = create(:user)
      free = create(:user)
      create(:area_membership, area: area, user: busy, position_role: :operador_linea)
      create(:area_membership, area: area, user: free, position_role: :operador_linea)
      create(:document_assignment, assignee: busy, area: area, status: :pendiente)

      expect(described_class.call(document: nil, area: area)).to eq(free)
    end
  end
end
