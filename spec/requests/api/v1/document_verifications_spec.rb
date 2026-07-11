require "rails_helper"

RSpec.describe "Api::V1::DocumentVerifications", type: :request do
  # Builds a persisted archivo with an attached PDF so it passes validations.
  def create_archivo(estado: :borrador)
    archivo = Archivo.new(
      nombre:        "Oficio de prueba",
      document_type: create(:document_type),
      uploader:      create(:user),
      estado:        estado
    )
    archivo.file.attach(
      io:           StringIO.new("%PDF-1.4 test"),
      filename:     "doc.pdf",
      content_type: "application/pdf"
    )
    archivo.save!
    archivo
  end

  describe "GET /api/v1/verify/:id" do
    it "is public (no authentication required) and reports a signed document" do
      archivo = create_archivo(estado: :firmado)
      archivo.update!(firmado_at: Time.current)

      get "/api/v1/verify/#{archivo.id}"

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["found"]).to be(true)
      expect(body["signed"]).to be(true)
      expect(body["nombre"]).to eq("Oficio de prueba")
      expect(body["signer"]).to eq(archivo.uploader.full_name)
    end

    it "reports an unsigned document" do
      archivo = create_archivo(estado: :borrador)

      get "/api/v1/verify/#{archivo.id}"

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)["signed"]).to be(false)
    end

    it "returns 404 for a non-existent document" do
      get "/api/v1/verify/999999"

      expect(response).to have_http_status(:not_found)
      expect(JSON.parse(response.body)["found"]).to be(false)
    end
  end
end
