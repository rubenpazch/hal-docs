# frozen_string_literal: true

require "stringio"
require_relative "support"

# DEMO / TESTEO — Documentos de repositorio (archivos) de ejemplo.
namespace :demo do
  desc "Crea documentos de repositorio (archivos) demo (default 8)"
  task :documentos, [ :count ] => [ :environment, :users ] do |_t, args|
    DemoSeed.production_guard!
    DemoSeed.require_users!

    count = (args[:count] || ENV["COUNT"] || 8).to_i
    users = DemoSeed.users.to_a
    doc_type_ids = DocumentType.pluck(:id)

    blob = ActiveStorage::Blob.create_and_upload!(
      io: StringIO.new("#{DemoSeed::TAG} contenido PDF de prueba."),
      filename: "demo.pdf", content_type: "application/pdf"
    )

    created = 0
    count.times do |i|
      a = Archivo.new(
        nombre: "#{DemoSeed::TAG} Documento de repositorio #{i + 1}",
        document_type_id: doc_type_ids.sample,
        uploader: users.sample,
        estado: [ :borrador, :borrador, :firmado ].sample
      )
      a.file.attach(blob)
      a.firmado_at = Time.current if a.estado == "firmado"
      a.save!
      created += 1
    end

    puts "✓ Documentos de repositorio demo: #{created}"
  end
end
