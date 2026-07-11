require "rails_helper"

RSpec.describe Delegation, type: :model do
  subject(:delegation) { build(:delegation) }

  it { is_expected.to belong_to(:titular).class_name("User") }
  it { is_expected.to belong_to(:encargado).class_name("User") }

  it { is_expected.to validate_presence_of(:starts_at) }
  it { is_expected.to validate_presence_of(:ends_at) }

  describe "validations" do
    it "is invalid when ends_at is before starts_at" do
      delegation.starts_at = Time.current
      delegation.ends_at   = 1.hour.ago
      expect(delegation).not_to be_valid
      expect(delegation.errors[:ends_at]).to be_present
    end

    it "is invalid when titular and encargado are the same user" do
      user = create(:user)
      delegation = build(:delegation, titular: user, encargado: user)
      expect(delegation).not_to be_valid
      expect(delegation.errors[:encargado_id]).to be_present
    end
  end

  describe "#active?" do
    it "is true within the window" do
      expect(build(:delegation)).to be_active
    end

    it "is false when expired" do
      expect(build(:delegation, :expired)).not_to be_active
    end

    it "is false when in the future" do
      expect(build(:delegation, :future)).not_to be_active
    end
  end

  describe "scopes" do
    it ".active_at returns only delegations covering the moment" do
      current = create(:delegation)
      create(:delegation, :expired)
      create(:delegation, :future)
      expect(Delegation.active_at).to contain_exactly(current)
    end
  end
end
