# frozen_string_literal: true

require "stringio"
require_relative "support"

# PRUEBAS DE CARGA — Documentos de repositorio (archivos) en volumen.
namespace :stress do
  desc "Siembra N documentos de repositorio (archivos) para pruebas de carga (default 150)"
  task :documentos, [ :count ] => :environment do |_t, args|
    StressSeed.production_guard!
    StressSeed.require_users!

    count = (args[:count] || ENV["COUNT"] || 150).to_i
    demo_users   = StressSeed.demo_users.to_a
    doc_type_ids = DocumentType.pluck(:id)
    blob = StressSeed.blob
    now  = Time.current

    puts "Creando #{count} documentos de repositorio…"
    count.times do |i|
      a = Archivo.new(
        nombre: "#{StressSeed::TAG} Documento de repositorio ##{i + 1}",
        document_type_id: doc_type_ids.sample,
        uploader: demo_users.sample,
        estado: [ :borrador, :borrador, :firmado ].sample
      )
      a.file.attach(blob)
      a.firmado_at = now if a.estado == "firmado"
      a.save!
    end
    puts "✓ Documentos de repositorio: #{count}"
  end
end
