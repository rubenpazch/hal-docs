# frozen_string_literal: true

require_relative "support"

# PRUEBAS DE CARGA — Orquestador + limpieza.
namespace :stress do
  desc "Siembra el set de carga completo (documentos + trámites). Usa COUNT=N (default 150)"
  task seed: [ :environment, :documentos, :tramites ] do
    StressSeed.production_guard!
    puts "── Resumen ──────────────────────────────────────────────────"
    puts "  documents:  #{Document.count}"
    puts "  archivos:   #{Archivo.count}"
  end

  desc "Elimina los trámites y documentos generados por las tareas de stress"
  task clear: :environment do
    StressSeed.production_guard!

    doc_ids = Document.where("observations LIKE ?", "#{StressSeed::TAG}%").pluck(:id)
    if doc_ids.any?
      DocumentArchivo.where(document_id: doc_ids).delete_all
      DocumentAssignment.where(document_id: doc_ids).delete_all
      DocumentFlow.where(document_id: doc_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Document", record_id: doc_ids).delete_all
      Document.where(id: doc_ids).delete_all
    end
    puts "✓ Eliminados #{doc_ids.size} trámites."

    arch_ids = Archivo.where("nombre LIKE ?", "#{StressSeed::TAG}%").pluck(:id)
    if arch_ids.any?
      DocumentArchivo.where(archivo_id: arch_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Archivo", record_id: arch_ids).delete_all
      Archivo.where(id: arch_ids).delete_all
    end
    puts "✓ Eliminados #{arch_ids.size} documentos de repositorio."

    orphans = ActiveStorage::Blob.where(filename: [ "stress.pdf" ]).where.missing(:attachments)
    n = orphans.count
    orphans.find_each(&:purge)
    puts "✓ Purgados #{n} blobs huérfanos."
  end
end
