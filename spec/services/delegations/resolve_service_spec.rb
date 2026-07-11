require "rails_helper"

RSpec.describe Delegations::ResolveService do
  let(:titular)   { create(:user) }
  let(:encargado) { create(:user) }

  describe ".covered_titular_ids" do
    it "returns titular ids with an active delegation to the encargado" do
      create(:delegation, titular: titular, encargado: encargado)
      expect(described_class.covered_titular_ids(encargado: encargado)).to eq([titular.id])
    end

    it "ignores expired or future delegations" do
      create(:delegation, :expired, titular: titular, encargado: encargado)
      create(:delegation, :future,  titular: create(:user), encargado: encargado)
      expect(described_class.covered_titular_ids(encargado: encargado)).to be_empty
    end
  end

  describe ".can_sign_for?" do
    it "is true when an active delegation grants signing rights" do
      create(:delegation, :with_sign, titular: titular, encargado: encargado)
      expect(described_class.can_sign_for?(encargado: encargado, titular: titular)).to be(true)
    end

    it "is false without signing rights" do
      create(:delegation, titular: titular, encargado: encargado, can_sign: false)
      expect(described_class.can_sign_for?(encargado: encargado, titular: titular)).to be(false)
    end
  end
end
