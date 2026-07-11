# frozen_string_literal: true

# Soporte compartido para las tareas de PRUEBAS DE CARGA (stress).
# Genera gran volumen para probar paginación y rendimiento de las listas.
# Se apoya en los usuarios/áreas demo (demo:users). Bloqueado en producción.
module StressSeed
  TAG = "[stress]"

  SENDERS = [
    "Ministerio de Salud", "DIRESA Cusco", "Gobierno Regional del Cusco",
    "SUNAT", "Contraloría General", "EsSalud", "Ciudadano Solicitante",
    "Proveedor S.A.C.", "Municipalidad del Cusco"
  ].freeze
  SUBJECTS = [
    "Solicitud de información", "Requerimiento de atención", "Informe técnico",
    "Traslado de expediente", "Oficio de coordinación", "Memorándum interno",
    "Respuesta a requerimiento", "Notificación oficial"
  ].freeze
  ACCESS = %w[publico interno_area interno_area reservado confidencial].freeze

  def self.production_guard!
    abort "✗ No ejecutar tareas de stress en producción." if Rails.env.production?
  end

  def self.demo_users
    User.kept.where("email LIKE ?", "%@hal.demo")
  end

  def self.require_users!
    return if demo_users.exists?

    abort "✗ No hay usuarios demo. Ejecuta primero: bin/rails demo:users"
  end

  # Blob compartido reutilizado por todos los adjuntos de stress.
  def self.blob
    ActiveStorage::Blob.create_and_upload!(
      io: StringIO.new("#{TAG} contenido PDF de prueba."),
      filename: "stress.pdf", content_type: "application/pdf"
    )
  end
end
