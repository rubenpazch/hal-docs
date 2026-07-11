# frozen_string_literal: true

require "stringio"

# Seeds a large, RELATIONALLY DENSE dataset for performance / stress testing.
#
# Genera volumen en los modelos "pesados" del sistema:
#   • VirtualSubmission (+ flows)   → trámites virtuales externos (mesa de partes)
#   • Document (+ flows, assignments, archivos) → trámites internos entre áreas
#   • Archivo (+ adjuntos Active Storage)       → documentos cargados (parte pesada)
#   • DocumentArchivo / DocumentAssignment      → relaciones N:M que sobrecargan queries
#
# Usage:
#   bin/rails load_test:seed                 # 5.000 documentos (default)
#   bin/rails load_test:seed[20000]          # cantidad de documentos
#   COUNT=20000 VSUBS=10000 ARCHIVOS=8000 FLOWS_PER_DOC=4 bin/rails load_test:seed
#   WITH_FILES=0 bin/rails load_test:seed    # sin adjuntos Active Storage (más rápido)
#   LOAD_EMAIL=load@test.pe LOAD_PASSWORD=secret123 bin/rails load_test:seed
#   bin/rails load_test:clear                # borra SOLO los datos sembrados
#
# ⚠️  No ejecutar en producción real. Pensado para entornos locales / staging.
namespace :load_test do
  SEED_TAG   = "[load-test]"
  BATCH_SIZE = 1_000

  desc "Seed a large, relationally dense dataset for stress testing"
  task :seed, [ :count ] => :environment do |_t, args|
    abort "✗ Abortado: no ejecutar load_test:seed en producción." if Rails.env.production?

    count      = (args[:count] || ENV["COUNT"] || 5_000).to_i
    vsubs_n    = (ENV["VSUBS"] || count / 2).to_i
    archivos_n = (ENV["ARCHIVOS"] || count / 2).to_i
    flows_per  = (ENV["FLOWS_PER_DOC"] || 3).to_i
    with_files = ENV.fetch("WITH_FILES", "1") != "0"
    email      = ENV["LOAD_EMAIL"]    || "load@test.pe"
    password   = ENV["LOAD_PASSWORD"] || "password123"
    year       = Time.current.year
    now        = Time.current

    puts "── Seed de carga (denso) ────────────────────────────────────"
    puts "  Documentos:         #{count}"
    puts "  Trámites virtuales: #{vsubs_n}"
    puts "  Archivos (pool):    #{archivos_n}"
    puts "  Flows por documento:~#{flows_per}"
    puts "  Adjuntos AS:        #{with_files ? 'sí' : 'no'}"

    # ── Dependencias base ────────────────────────────────────────────────
    if DocumentType.count.zero? || SystemRole.count.zero?
      puts "Sembrando datos base (db/seeds.rb)…"
      load Rails.root.join("db", "seeds.rb")
    end

    doc_type_ids = DocumentType.pluck(:id)
    role = SystemRole.exists?(name: "mesa_de_partes") ? "mesa_de_partes" : SystemRole.first.name

    # ── Áreas ────────────────────────────────────────────────────────────
    area_names = [ "Gerencia General", "Recursos Humanos", "Logística", "Asesoría Legal",
                   "Tesorería", "Secretaría General", "Fiscalización", "Atención al Ciudadano" ]
    areas = area_names.map do |name|
      Area.find_or_create_by!(name: name) do |a|
        a.area_type   = :departamento
        a.description = "#{SEED_TAG} área de prueba"
      end
    end
    area_ids = areas.map(&:id)
    default_area_id = Area.default_area&.id || area_ids.first
    puts "Áreas listas: #{areas.size}"

    # ── Usuario de login + pool de usuarios ──────────────────────────────
    login_user = User.find_or_initialize_by(email: email)
    if login_user.new_record?
      login_user.assign_attributes(
        nombre: "Load", apellido: "Test", dni: lt_free_dni,
        role: "admin", cargo: "Tester", area: areas.first,
        password: password, password_confirmation: password
      )
      login_user.save!
      puts "✓ Usuario de login creado: #{email} / #{password}"
    else
      puts "✓ Usuario de login ya existe: #{email}"
    end

    users = Array.new(20) do |i|
      u = User.find_or_initialize_by(dni: (90_000_000 + i).to_s)
      if u.new_record?
        u.assign_attributes(
          email: "load_user_#{i}@test.pe", nombre: "Usuario", apellido: "Prueba #{i}",
          role: role, cargo: "Analista", area: areas[i % areas.size],
          password: password, password_confirmation: password
        )
        u.save!
      end
      u
    end
    user_ids = ([ login_user ] + users).map(&:id)
    puts "Usuarios de prueba listos: #{user_ids.size}"

    # ── Blob compartido para adjuntos (un solo archivo físico reutilizado) ─
    shared_blob = nil
    if with_files
      shared_blob = ActiveStorage::Blob.create_and_upload!(
        io: StringIO.new("#{SEED_TAG} contenido PDF de prueba para carga."),
        filename: "prueba-carga.pdf", content_type: "application/pdf"
      )
      puts "✓ Blob compartido de adjuntos creado (id=#{shared_blob.id})"
    end

    # ── 1) Trámites virtuales externos (+ flows) ─────────────────────────
    submitters = [ "Juan Pérez Quispe", "María López Torres", "Constructora Andina S.A.C.",
                   "Distribuidora Sur E.I.R.L.", "Carlos Ramírez Díaz", "Inversiones Lima S.A." ]
    subjects   = [ "Solicitud de licencia", "Reclamo por servicio", "Requerimiento de información",
                   "Presentación de expediente", "Solicitud de constancia", "Denuncia administrativa" ]
    vsub_base = VirtualSubmission.where("tracking_number LIKE ?", "VT-#{year}-9%").count
    created_vsubs = 0
    (0...vsubs_n).each_slice(BATCH_SIZE) do |slice|
      rows = slice.map do |i|
        idx = i + 1
        jur = i.even?
        recv = now - rand(365).days
        {
          tracking_number:   "VT-#{year}-9#{(vsub_base + created_vsubs + idx).to_s.rjust(6, '0')}",
          submitter_type:    jur ? "juridica" : "natural",
          submitter_name:    submitters.sample,
          submitter_document: (jur ? "20#{rand(100_000_000..999_999_999)}" : rand(10_000_000..99_999_999).to_s),
          submitter_email:   "solicitante#{idx}@correo.test",
          submitter_phone:   "9#{rand(10_000_000..99_999_999)}",
          company_name:      jur ? "Empresa #{idx} S.A.C." : nil,
          representative_name: jur ? submitters.sample : nil,
          subject:           "#{subjects.sample} ##{idx}",
          document_type_id:  doc_type_ids.sample,
          to_area_id:        default_area_id,
          status:            VirtualSubmission.statuses.values.sample,
          folio_count:       rand(1..30),
          observations:      "#{SEED_TAG} trámite virtual de carga.",
          received_at:       recv, created_at: recv, updated_at: recv
        }
      end
      vsub_ids = VirtualSubmission.insert_all!(rows).rows.flatten
      created_vsubs += rows.size

      flow_rows = vsub_ids.flat_map do |vid|
        rand(1..3).times.map do |step|
          {
            virtual_submission_id: vid, action: VirtualSubmissionFlow::ACTIONS.sample,
            from_area_id: step.zero? ? nil : area_ids.sample, to_area_id: area_ids.sample,
            from_status: "registrado", to_status: VirtualSubmission.statuses.keys.sample,
            performed_by_id: user_ids.sample, notes: "#{SEED_TAG} movimiento",
            performed_at: now - rand(300).days, created_at: now, updated_at: now
          }
        end
      end
      VirtualSubmissionFlow.insert_all!(flow_rows) if flow_rows.any?
      print "\r  Trámites virtuales: #{created_vsubs}/#{vsubs_n}"
      $stdout.flush
    end
    puts "" if vsubs_n.positive?

    # ── 2) Pool de archivos cargados (+ adjunto AS) ──────────────────────
    archivo_ids = []
    created_arch = 0
    (0...archivos_n).each_slice(BATCH_SIZE) do |slice|
      rows = slice.map do |i|
        idx = created_arch + i + 1
        {
          nombre: "#{SEED_TAG} Documento cargado #{idx}.pdf",
          document_type_id: doc_type_ids.sample, uploader_id: user_ids.sample,
          estado: [ 0, 0, 1 ].sample, created_at: now, updated_at: now
        }
      end
      ids = Archivo.insert_all!(rows).rows.flatten
      archivo_ids.concat(ids)
      created_arch += rows.size

      if shared_blob
        att = ids.map do |aid|
          { name: "file", record_type: "Archivo", record_id: aid,
            blob_id: shared_blob.id, created_at: now }
        end
        ActiveStorage::Attachment.insert_all!(att)
      end
      print "\r  Archivos cargados: #{created_arch}/#{archivos_n}"
      $stdout.flush
    end
    puts "" if archivos_n.positive?

    # ── 3) Documentos (+ flows, asignaciones, archivos, adjuntos) ────────
    doc_statuses = Document.statuses.values
    priorities   = Document.priorities.values
    directions   = Document.directions.values
    senders      = [ "Ministerio de Economía", "SUNAT", "Municipalidad de Lima", "Poder Judicial",
                     "ONP", "Contraloría General", "Ciudadano Juan Pérez", "Empresa ACME S.A.C." ]
    doc_subjects = [ "Solicitud de información", "Requerimiento de pago", "Notificación oficial",
                     "Informe técnico", "Traslado de expediente", "Respuesta a oficio",
                     "Convocatoria a reunión", "Observaciones al contrato" ]
    base = Document.where("document_number LIKE ?", "SEED-#{year}-%").count
    created = 0

    (0...count).each_slice(BATCH_SIZE) do |slice|
      rows = slice.map do |i|
        idx  = base + i + 1
        recv = now - rand(365).days - rand(24).hours
        {
          subject: "#{doc_subjects.sample} ##{idx}", sender: senders.sample,
          recipient: areas.sample.name, document_number: "SEED-#{year}-#{idx.to_s.rjust(6, '0')}",
          document_type_id: doc_type_ids.sample, area_id: area_ids.sample,
          created_by_id: user_ids.sample, current_assignee_id: user_ids.sample,
          status: doc_statuses.sample, priority: priorities.sample, direction: directions.sample,
          access_level: 0, folio_count: rand(1..25),
          observations: "#{SEED_TAG} documento de carga generado automáticamente.",
          requires_response: [ true, false ].sample, outside_hours: false,
          accepted_at: [ nil, recv ].sample, received_at: recv, created_at: recv, updated_at: recv
        }
      end
      doc_ids = Document.insert_all!(rows).rows.flatten
      created += rows.size

      # 3a) document_flows — cadena de derivaciones entre áreas
      flow_rows = doc_ids.flat_map do |did|
        rand(1..flows_per).times.map do |step|
          from = step.zero? ? nil : area_ids.sample
          {
            document_id: did, action: DocumentFlow::ACTIONS.sample,
            from_area_id: from, to_area_id: area_ids.sample,
            from_status: "registrado", to_status: Document.statuses.keys.sample,
            task_type: [ nil, *DocumentFlow::TASK_TYPES ].sample,
            performed_by_id: user_ids.sample, observations: "#{SEED_TAG} derivación",
            performed_at: now - rand(300).days, created_at: now, updated_at: now
          }
        end
      end
      DocumentFlow.insert_all!(flow_rows) if flow_rows.any?

      # 3b) document_assignments — ~60% con una asignación
      assign_rows = doc_ids.filter_map do |did|
        next if rand > 0.6
        {
          document_id: did, assignee_id: user_ids.sample, area_id: area_ids.sample,
          assigned_by_id: user_ids.sample, status: [ 0, 1, 2 ].sample,
          task_type: DocumentAssignment::TASK_TYPES.sample, notes: "#{SEED_TAG} asignación",
          assigned_at: now - rand(200).days, created_at: now, updated_at: now
        }
      end
      DocumentAssignment.insert_all!(assign_rows) if assign_rows.any?

      # 3c) document_archivos — relación N:M (documentos cargados por trámite)
      if archivo_ids.any?
        join_rows = doc_ids.flat_map do |did|
          archivo_ids.sample(rand(0..4)).uniq.map do |aid|
            { document_id: did, archivo_id: aid, created_at: now, updated_at: now }
          end
        end
        DocumentArchivo.insert_all!(join_rows) if join_rows.any?
      end

      # 3d) adjuntos Active Storage directos (~30% de documentos)
      if shared_blob
        att_rows = doc_ids.filter_map do |did|
          next if rand > 0.3
          { name: "attachments", record_type: "Document", record_id: did,
            blob_id: shared_blob.id, created_at: now }
        end
        ActiveStorage::Attachment.insert_all!(att_rows) if att_rows.any?
      end

      print "\r  Documentos: #{created}/#{count}"
      $stdout.flush
    end
    puts "\n✓ Seed completado."

    puts "── Resumen ──────────────────────────────────────────────────"
    puts "  documents:            #{Document.count}"
    puts "  document_flows:       #{DocumentFlow.count}"
    puts "  document_assignments: #{DocumentAssignment.count}"
    puts "  document_archivos:    #{DocumentArchivo.count}"
    puts "  archivos:             #{Archivo.count}"
    puts "  virtual_submissions:  #{VirtualSubmission.count}"
    puts "── Para correr k6 ───────────────────────────────────────────"
    puts "  k6 run -e STAGE=load -e BASE_URL=http://localhost:3000 \\"
    puts "    -e EMAIL=#{email} -e PASSWORD=#{password} script/k6/load_test.js"
  end

  desc "Elimina SOLO los datos generados por load_test:seed"
  task clear: :environment do
    abort "✗ Abortado: no ejecutar load_test:clear en producción." if Rails.env.production?

    doc_ids = Document.where("document_number LIKE ?", "SEED-%").pluck(:id)
    if doc_ids.any?
      DocumentArchivo.where(document_id: doc_ids).delete_all
      DocumentAssignment.where(document_id: doc_ids).delete_all
      DocumentFlow.where(document_id: doc_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Document", record_id: doc_ids).delete_all
      Document.where(id: doc_ids).delete_all
    end
    puts "✓ Eliminados #{doc_ids.size} documentos y sus relaciones."

    arch_ids = Archivo.where("nombre LIKE ?", "#{SEED_TAG}%").pluck(:id)
    if arch_ids.any?
      DocumentArchivo.where(archivo_id: arch_ids).delete_all
      ActiveStorage::Attachment.where(record_type: "Archivo", record_id: arch_ids).delete_all
      Archivo.where(id: arch_ids).delete_all
    end
    puts "✓ Eliminados #{arch_ids.size} archivos."

    vsub_ids = VirtualSubmission.where("observations LIKE ?", "#{SEED_TAG}%").pluck(:id)
    if vsub_ids.any?
      VirtualSubmissionFlow.where(virtual_submission_id: vsub_ids).delete_all
      VirtualSubmission.where(id: vsub_ids).delete_all
    end
    puts "✓ Eliminados #{vsub_ids.size} trámites virtuales."

    orphan_blobs = ActiveStorage::Blob.where(filename: "prueba-carga.pdf").where.missing(:attachments)
    n = orphan_blobs.count
    orphan_blobs.find_each(&:purge)
    puts "✓ Purgados #{n} blobs huérfanos de prueba."

    users = User.where("email LIKE ?", "load_user_%@test.pe")
    un = users.count
    users.delete_all
    puts "✓ Eliminados #{un} usuarios de prueba (login y áreas se conservan)."
  end

  # Primer DNI de 8 dígitos libre para el usuario de login.
  def lt_free_dni
    candidate = 80_000_000
    candidate += 1 while User.exists?(dni: candidate.to_s)
    candidate.to_s
  end
end
