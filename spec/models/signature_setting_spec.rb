require "rails_helper"

RSpec.describe SignatureSetting, type: :model do
  describe ".instance" do
    it "creates the row on first call" do
      expect { described_class.instance }.to change(described_class, :count).from(0).to(1)
    end

    it "returns the same row on subsequent calls" do
      first  = described_class.instance
      second = described_class.instance
      expect(second.id).to eq(first.id)
      expect(described_class.count).to eq(1)
    end
  end

  describe "validations" do
    it "rejects an invalid hex color" do
      setting = build(:signature_setting, accent_color: "blue")
      expect(setting).not_to be_valid
      expect(setting.errors[:accent_color]).to be_present
    end

    it "accepts a 3- or 6-digit hex color" do
      expect(build(:signature_setting, accent_color: "#abc")).to be_valid
      expect(build(:signature_setting, accent_color: "#aabbcc")).to be_valid
    end

    it "rejects an unknown field key" do
      setting = build(:signature_setting, fields: %w[nombre unknown])
      expect(setting).not_to be_valid
      expect(setting.errors[:fields]).to be_present
    end

    it "rejects a non-positive or oversized width" do
      expect(build(:signature_setting, width: 0)).not_to be_valid
      expect(build(:signature_setting, width: 999)).not_to be_valid
    end
  end
end
