# frozen_string_literal: true

require_relative "support"

# DEMO / TESTEO — Estructura de áreas del Hospital Antonio Lorena.
# (En producción solo existe "Mesa de Partes"; estas áreas son de demostración.)
namespace :demo do
  desc "Crea la estructura jerárquica de áreas del HAL (demo)"
  task areas: :environment do
    DemoSeed.production_guard!

    if DocumentType.count.zero? || SystemRole.count.zero?
      puts "Sembrando config base (db/seeds.rb)…"
      load Rails.root.join("db", "seeds.rb")
    end

    by_name = {}
    DemoSeed::AREAS.each do |name, type, parent_name|
      area = Area.find_or_initialize_by(name: name)
      area.area_type = type
      area.parent = by_name[parent_name] if parent_name
      area.description ||= "Área institucional del HAL (#{name})"
      area.save!
      by_name[name] = area
    end

    # La "Mesa de Partes" por defecto se cuelga de Dirección Ejecutiva.
    if (mp = Area.find_by(name: "Mesa de Partes"))
      mp.update!(parent: by_name["Dirección Ejecutiva"])
    end

    puts "✓ Áreas demo creadas/actualizadas: #{by_name.size}"
  end
end
