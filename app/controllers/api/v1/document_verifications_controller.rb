module Api
  module V1
    # Public endpoint backing the QR verification code embedded in the signature
    # stamp. Given an archivo id, it reports whether the file is digitally signed
    # and basic, non-sensitive metadata so a third party can confirm authenticity.
    class DocumentVerificationsController < PublicController
      # GET /api/v1/verify/:id
      def show
        archivo = Archivo.find_by(id: params[:id])

        unless archivo
          return render json: { found: false }, status: :not_found
        end

        render json: {
          found:         true,
          nombre:        archivo.nombre,
          document_type: archivo.document_type&.name,
          signed:        archivo.firmado?,
          signed_at:     archivo.firmado_at,
          signer:        archivo.uploader&.full_name
        }
      end
    end
  end
end
