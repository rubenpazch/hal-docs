require "rails_helper"

RSpec.describe "Api::V1::Archivos signing", type: :request do
  let(:user)    { create(:user) }
  let(:headers) { auth_headers_for(user) }

  let!(:certificate) do
    cert = create(:digital_certificate, user: user, is_default: true)
    cert.certificate_file.attach(
      io: StringIO.new("p12-bytes"), filename: "cert.p12", content_type: "application/x-pkcs12"
    )
    cert
  end

  def create_pdf_archivo
    archivo = Archivo.new(nombre: "Documento", document_type: create(:document_type), uploader: user)
    archivo.file.attach(
      io: StringIO.new("%PDF-1.4 original"), filename: "doc.pdf", content_type: "application/pdf"
    )
    archivo.save!
    archivo
  end

  def sign(archivo, x:, y:)
    post "/api/v1/archivos/#{archivo.id}/sign",
         params:  { password: "clave", signature_page: 1, signature_x: x, signature_y: y },
         headers: headers, as: :json
  end

  before do
    # Stub the cryptography so the request specs don't need a real .p12 / PDF.
    allow(PadesSigningService).to receive(:call).and_return(
      PadesSigningService::Result.new(success: true, signed_data: "%PDF-signed", error: nil)
    )
  end

  describe "POST /api/v1/archivos/:id/sign" do
    it "signs the document and preserves the pristine original as source_file" do
      archivo = create_pdf_archivo

      sign(archivo, x: 10, y: 80)

      expect(response).to have_http_status(:ok)
      archivo.reload
      expect(archivo).to be_firmado
      expect(archivo.source_file).to be_attached
      expect(archivo.source_file.download).to eq("%PDF-1.4 original")
    end

    it "re-signs from the original when repositioning (single signature, no duplicate)" do
      archivo = create_pdf_archivo
      sign(archivo, x: 10, y: 80)

      # The second signing must read the ORIGINAL bytes, not the already-signed file.
      expect(PadesSigningService).to receive(:call) do |kwargs|
        expect(kwargs[:file_data]).to eq("%PDF-1.4 original")
        expect(kwargs[:signature_x]).to eq(60.0)
        PadesSigningService::Result.new(success: true, signed_data: "%PDF-signed-moved", error: nil)
      end

      sign(archivo, x: 60, y: 20)

      expect(response).to have_http_status(:ok)
      expect(archivo.reload.signature_x.to_f).to eq(60.0)
    end

    it "returns 403 when the user is not the uploader" do
      archivo = create_pdf_archivo
      archivo.update_column(:uploader_id, create(:user).id)

      sign(archivo, x: 10, y: 80)

      expect(response).to have_http_status(:forbidden)
    end

    it "requires the certificate password" do
      archivo = create_pdf_archivo

      post "/api/v1/archivos/#{archivo.id}/sign",
           params: { signature_page: 1, signature_x: 10, signature_y: 80 },
           headers: headers, as: :json

      expect(response).to have_http_status(:unprocessable_content)
    end
  end
end
