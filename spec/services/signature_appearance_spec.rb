require "rails_helper"

RSpec.describe SignatureAppearance do
  let(:setting) { build(:signature_setting) }

  subject(:appearance) do
    described_class.new(
      setting:      setting,
      signer_name:  "Ruben Paz",
      signer_dni:   "45603792",
      signer_cargo: "Ingeniero",
      signer_area:  "Informatica",
      verify_url:   "https://example.test/verificar/1"
    )
  end

  # Renders the appearance onto a fresh single-page PDF sized to the stamp and
  # returns the HexaPDF document so tests can inspect embedded resources.
  def render_into_document(app = appearance)
    doc  = HexaPDF::Document.new
    page = doc.pages.add([ 0, 0, app.width, app.height ])
    app.render(page.canvas)
    doc
  end

  describe "dimensions" do
    it "reflects the configured width and height" do
      expect(appearance.width).to eq(240.0)
      expect(appearance.height).to eq(90.0)
    end
  end

  describe "#render" do
    it "returns the canvas it drew on" do
      doc    = HexaPDF::Document.new
      page   = doc.pages.add([ 0, 0, appearance.width, appearance.height ])
      canvas = page.canvas
      expect(appearance.render(canvas)).to eq(canvas)
    end

    it "does not raise for a minimal configuration" do
      minimal = described_class.new(setting: build(:signature_setting, show_qr: false), signer_name: "X")
      expect { render_into_document(minimal) }.not_to raise_error
    end
  end

  describe "QR verification code" do
    it "embeds one image when show_qr is on and a verify_url is present" do
      doc = render_into_document
      expect(doc.images.to_a.size).to eq(1)
    end

    it "embeds no image when show_qr is off" do
      setting.show_qr = false
      doc = render_into_document
      expect(doc.images.to_a.size).to eq(0)
    end

    it "embeds no image when there is no verify_url" do
      app = described_class.new(setting: setting, signer_name: "Ruben Paz", verify_url: nil)
      doc = render_into_document(app)
      expect(doc.images.to_a.size).to eq(0)
    end
  end

  describe "text fields" do
    it "only renders the configured fields (order-independent)" do
      setting.fields = %w[nombre fecha]
      # Should not raise and should still produce a drawable stamp.
      expect { render_into_document }.not_to raise_error
    end

    it "skips blank optional values (no dni/cargo/area)" do
      app = described_class.new(setting: setting, signer_name: "Solo Nombre")
      expect { render_into_document(app) }.not_to raise_error
    end
  end

  describe "rotation" do
    def rotated(deg)
      described_class.new(setting: setting, signer_name: "Ruben Paz", rotation: deg)
    end

    it "keeps horizontal dimensions when rotation is 0" do
      app = rotated(0)
      expect(app.width).to eq(240.0)
      expect(app.height).to eq(90.0)
      expect(app.matrix).to be_nil
      expect(app).not_to be_rotated
    end

    it "swaps displayed dimensions when rotated 90" do
      app = rotated(90)
      expect(app.content_width).to eq(240.0)
      expect(app.content_height).to eq(90.0)
      expect(app.width).to eq(90.0)   # displayed (vertical)
      expect(app.height).to eq(240.0)
      expect(app).to be_rotated
      expect(app.matrix).to eq([ 0, 1, -1, 0, 90.0, 0 ])
    end

    it "uses the clockwise matrix when rotated 270" do
      app = rotated(270)
      expect(app.width).to eq(90.0)
      expect(app.height).to eq(240.0)
      expect(app.matrix).to eq([ 0, -1, 1, 0, 0, 240.0 ])
    end

    it "falls back to 0 for an unsupported rotation" do
      app = rotated(45)
      expect(app.rotation).to eq(0)
      expect(app.matrix).to be_nil
    end
  end
end
