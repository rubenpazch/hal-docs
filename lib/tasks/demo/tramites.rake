# frozen_string_literal: true

require "stringio"
require_relative "support"

# DEMO / TESTEO — Trámites (documents) con estados, áreas, adjuntos y flows.
# Vincula documentos de repositorio ya sembrados por demo:documentos.
namespace :demo do
  desc "Crea trámites (documents) demo variados (default 120)"
  task :tramites, [ :count ] => [ :environment, :documentos ] do |_t, args|
    DemoSeed.production_guard!
    DemoSeed.require_users!

    target = (args[:count] || ENV["COUNT"] || 120).to_i
    demo_users = DemoSeed.users
    doc_type_ids = DocumentType.pluck(:id)

    blob = ActiveStorage::Blob.create_and_upload!(
      io: StringIO.new("#{DemoSeed::TAG} adjunto de trámite."),
      filename: "demo.pdf", content_type: "application/pdf"
    )
    archivos = Archivo.where("nombre LIKE ?", "#{DemoSeed::TAG}%").to_a

    areas = Area.kept.to_a.select { |a| demo_users.exists?(area_id: a.id) }
    abort "✗ No hay áreas con usuarios demo." if areas.empty?

    created = 0
    idx = 0
    while created < target
      area = areas[idx % areas.size]
      idx += 1
      area_users = demo_users.where(area_id: area.id).to_a
      next if area_users.empty?

      status  = DemoSeed::STATUSES[created % DemoSeed::STATUSES.size]
      creator = area_users.sample
      recv    = Time.current - rand(1..120).days

      doc = Document.new(
        subject:      "#{DemoSeed::TAG} #{DemoSeed::SUBJECTS.sample} — #{area.name}",
        sender:       DemoSeed::SENDERS.sample,
        recipient:    area_users.sample.full_name,
        document_type_id: doc_type_ids.sample,
        area:         area,
        created_by:   creator,
        status:       status,
        priority:     DemoSeed::PRIORITIES.sample,
        direction:    DemoSeed::DIRECTIONS.sample,
        access_level: DemoSeed::ACCESS.sample,
        observations: "#{DemoSeed::TAG} trámite de ejemplo para pruebas locales.",
        received_at:  recv,
        due_date:     (recv + rand(5..30).days).to_date
      )
      doc.save!

      doc.attachments.attach(blob)
      doc.update_column(:primary_attachment_id, doc.attachments.first&.id)
      archivos.sample(rand(0..2)).uniq.each do |arch|
        DocumentArchivo.find_or_create_by!(document: doc, archivo: arch)
      end

      DocumentFlow.create!(
        document: doc, performed_by: creator, action: "registrado",
        from_status: nil, to_status: "registrado", to_area: area, performed_at: recv
      )
      if status != "registrado"
        DocumentFlow.create!(
          document: doc, performed_by: creator, action: DemoSeed::FLOW_ACTION.fetch(status, "avance"),
          from_status: "registrado", to_status: status, to_area: area,
          performed_at: recv + 1.hour
        )
      end

      created += 1
    end

    puts "✓ Trámites demo creados: #{created}"
    puts "  por estado: #{Document.where('observations LIKE ?', "#{DemoSeed::TAG}%").group(:status).count}"
  end
end
