# frozen_string_literal: true

require_relative "support"

# DEMO / TESTEO — Orquestador. Ejecuta todas las tareas demo en orden y provee
# un `demo:clear` que elimina TODO lo generado por el conjunto demo.
namespace :demo do
  desc "Siembra el set completo de demo (áreas, usuarios, documentos, trámites, certificados)"
  task seed: [ :environment, :areas, :users, :documentos, :tramites, :certificados ] do
    DemoSeed.production_guard!
    puts "✓ Demo completa."
    puts "── Resumen ──────────────────────────────────────────────────"
    puts "  áreas:         #{Area.count}"
    puts "  usuarios demo: #{DemoSeed.users.count}"
    puts "  archivos:      #{Archivo.where('nombre LIKE ?', "#{DemoSeed::TAG}%").count}"
    puts "  trámites:      #{Document.where('observations LIKE ?', "#{DemoSeed::TAG}%").count}"
  end

  desc "Elimina TODO lo generado por las tareas demo (trámites, archivos, certificados, usuarios)"
  task clear: :environment do
    DemoSeed.production_guard!

    # Trámites demo
    doc_ids = Document.where("observations LIKE ?", "#{DemoSeed::TAG}%").pluck(:id)
    if doc_ids.any?
      DocumentArchivo.where(document_id: doc_ids).delete_all
      DocumentAssignment.where(document_id: doc_ids).delete_all
      DocumentFlow.where(document_id: doc_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Document", record_id: doc_ids).delete_all
      Document.where(id: doc_ids).delete_all
    end
    puts "✓ Eliminados #{doc_ids.size} trámites demo."

    # Documentos de repositorio demo
    arch_ids = Archivo.where("nombre LIKE ?", "#{DemoSeed::TAG}%").pluck(:id)
    if arch_ids.any?
      DocumentArchivo.where(archivo_id: arch_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Archivo", record_id: arch_ids).delete_all
      Archivo.where(id: arch_ids).delete_all
    end
    puts "✓ Eliminados #{arch_ids.size} documentos de repositorio demo."

    # Certificados demo
    certs = DigitalCertificate.where("alias_name LIKE ?", "#{DemoSeed::TAG}%")
    cn = certs.count
    certs.find_each(&:destroy)
    puts "✓ Eliminados #{cn} certificados demo."

    # Usuarios demo + TODO lo que dependa de ellos (FK-safe). Como en un entorno
    # de demo/testeo todo el contenido se apoya en estos usuarios, `demo:clear`
    # actúa como un reset completo del set demo (incluye lo generado por stress).
    user_ids = User.where("email LIKE ?", "%@#{DemoSeed::DOMAIN}").pluck(:id)
    if user_ids.any?
      dep_doc_ids = Document.where(
        "created_by_id IN (:u) OR current_assignee_id IN (:u)", u: user_ids
      ).pluck(:id)
      if dep_doc_ids.any?
        DocumentArchivo.where(document_id: dep_doc_ids).delete_all
        DocumentAssignment.where(document_id: dep_doc_ids).delete_all
        DocumentFlow.where(document_id: dep_doc_ids).delete_all
        ActiveStorage::Attachment.where(record_type: "Document", record_id: dep_doc_ids).delete_all
        Document.where(id: dep_doc_ids).delete_all
      end

      DocumentFlow.where(performed_by_id: user_ids).delete_all
      DocumentAssignment.where("assignee_id IN (:u) OR assigned_by_id IN (:u)", u: user_ids).delete_all
      Delegation.where("titular_id IN (:u) OR encargado_id IN (:u)", u: user_ids).delete_all

      arch_ids2 = Archivo.where(uploader_id: user_ids).pluck(:id)
      if arch_ids2.any?
        DocumentArchivo.where(archivo_id: arch_ids2).delete_all
        ActiveStorage::Attachment.where(record_type: "Archivo", record_id: arch_ids2).delete_all
        Archivo.where(id: arch_ids2).delete_all
      end

      DigitalCertificate.where(user_id: user_ids).delete_all
      AreaMembership.where(user_id: user_ids).delete_all
      User.where(id: user_ids).delete_all
    end
    puts "✓ Eliminados #{user_ids.size} usuarios demo y sus dependencias."

    # Blobs huérfanos
    orphans = ActiveStorage::Blob.where(filename: [ "demo.pdf", "stress.pdf" ]).where.missing(:attachments)
    n = orphans.count
    orphans.find_each(&:purge)
    puts "✓ Purgados #{n} blobs huérfanos."
  end
end
