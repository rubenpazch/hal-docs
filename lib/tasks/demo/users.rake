# frozen_string_literal: true

require_relative "support"

# DEMO / TESTEO — Rol "auditor" + usuarios de ejemplo con su cargo por área.
# Depende de que exista la estructura de áreas (demo:areas).
namespace :demo do
  desc "Crea el rol auditor y los usuarios demo con sus membresías (password demo)"
  task users: [ :environment, :areas ] do
    DemoSeed.production_guard!

    password = DemoSeed.password

    # ── Rol personalizado "auditor" (OCI, solo lectura) ──────────────────
    SystemRole.find_or_create_by!(name: "auditor") do |r|
      r.display_name = "Auditor"
      r.color        = "#334155"
      r.bg_color     = "#e2e8f0"
      r.is_system    = false
    end
    auditor_pages = %w[dashboard tramites documentos archivo reportes]
    RolePermission::PAGE_KEYS.each do |page_key|
      rp = RolePermission.find_or_initialize_by(role: "auditor", page_key: page_key)
      rp.allowed = auditor_pages.include?(page_key)
      rp.save!
    end
    ActionPermission.ensure_defaults!("role", "auditor")
    puts "✓ Rol 'auditor' listo (#{auditor_pages.size} páginas visibles)"

    by_name = Area.kept.index_by(&:name)

    # ── Construir lista combinada: nombrados + generados (semilla fija) ───
    rng = Random.new(20_260_710)
    idx = 0
    specs = DemoSeed::USERS.map do |nombre, apellido, role, area_name, cargo|
      { nombre: nombre, apellido: apellido,
        email: "#{nombre.parameterize}.#{apellido.split.first.parameterize}@#{DemoSeed::DOMAIN}",
        role: role, area_name: area_name, cargo: cargo }
    end
    generated = DemoSeed::STAFF_AREAS.flat_map { |a| DemoSeed::TEAM.map { |role, cargo| [ role, cargo, a ] } } +
                DemoSeed::EXTRA_USERS
    generated.each do |role, cargo, area_name|
      idx += 1
      nombre   = DemoSeed::FIRST_NAMES.sample(random: rng)
      apellido = "#{DemoSeed::LAST_NAMES.sample(random: rng)} #{DemoSeed::LAST_NAMES.sample(random: rng)}"
      specs << { nombre: nombre, apellido: apellido,
                 email: "#{nombre.parameterize}.#{apellido.split.first.parameterize}.#{idx}@#{DemoSeed::DOMAIN}",
                 role: role, area_name: area_name, cargo: cargo }
    end

    # ── Crear usuarios + membresías con cargo ────────────────────────────
    dni = 70_000_000
    created = 0
    specs.each do |s|
      area = by_name[s[:area_name]] || Area.find_by(name: s[:area_name])
      user = User.find_or_initialize_by(email: s[:email])
      if user.new_record?
        dni += 1
        dni += 1 while User.exists?(dni: dni.to_s)
        user.assign_attributes(
          nombre: s[:nombre], apellido: s[:apellido], dni: dni.to_s,
          role: s[:role], area: area,
          password: password, password_confirmation: password
        )
        user.save!
        created += 1
      else
        user.update!(role: s[:role], area: area)
      end

      AreaMembership.find_or_create_by!(user: user, area: area) do |m|
        m.position_role = s[:cargo]
        m.is_active = true
      end
    end

    puts "✓ Usuarios demo: #{specs.size} (#{created} nuevos) — password: #{password}"
    puts "  membresías:    #{AreaMembership.count}"
  end
end
