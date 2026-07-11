# frozen_string_literal: true

require "stringio"
require_relative "support"

# PRUEBAS DE CARGA — Trámites (documents) en volumen.
namespace :stress do
  desc "Siembra N trámites para pruebas de carga (default 150)"
  task :tramites, [ :count ] => :environment do |_t, args|
    StressSeed.production_guard!
    StressSeed.require_users!

    count = (args[:count] || ENV["COUNT"] || 150).to_i
    demo_users = StressSeed.demo_users.to_a

    doc_type_ids = DocumentType.pluck(:id)
    blob = StressSeed.blob

    users_by_area = demo_users.group_by(&:area_id)
    areas = Area.kept.where(id: users_by_area.keys.compact).to_a
    statuses   = Document.statuses.keys
    priorities = Document.priorities.keys
    directions = Document.directions.keys
    now = Time.current

    # Vincula (si existen) documentos de repositorio de stress.
    archivos = Archivo.where("nombre LIKE ?", "#{StressSeed::TAG}%").limit(500).to_a

    puts "Creando #{count} trámites…"
    created = 0
    count.times do |i|
      area       = areas.sample
      area_users = users_by_area[area.id] || demo_users
      creator    = area_users.sample
      recv       = now - rand(1..300).days

      doc = Document.create!(
        subject:      "#{StressSeed::TAG} #{StressSeed::SUBJECTS.sample} ##{i + 1}",
        sender:       StressSeed::SENDERS.sample,
        recipient:    area_users.sample.full_name,
        document_type_id: doc_type_ids.sample,
        area:         area,
        created_by:   creator,
        status:       statuses.sample,
        priority:     priorities.sample,
        direction:    directions.sample,
        access_level: StressSeed::ACCESS.sample,
        observations: "#{StressSeed::TAG} trámite de prueba de carga.",
        received_at:  recv,
        due_date:     (recv + rand(5..40).days).to_date
      )
      doc.attachments.attach(blob)
      doc.update_column(:primary_attachment_id, doc.attachments.first&.id)
      archivos.sample(rand(0..2)).uniq.each do |arch|
        DocumentArchivo.find_or_create_by!(document: doc, archivo: arch)
      end
      DocumentFlow.create!(
        document: doc, performed_by: creator, action: "registrado",
        from_status: nil, to_status: "registrado", to_area: area, performed_at: recv
      )
      created += 1
      if (created % 50).zero?
        print "\r  Trámites: #{created}/#{count}"
        $stdout.flush
      end
    end
    puts "\n✓ Trámites creados: #{created}"
  end
end
