# Config de PRODUCCIÓN — Usuario administrador inicial (bootstrap).
#
# Se crea SOLO si se proveen las variables de entorno, para NO versionar
# contraseñas en el repositorio. Idempotente: si el email ya existe, no lo
# modifica. En desarrollo se omite (usa `bin/rails demo:users`).
#
# Uso en producción (una sola vez para arrancar):
#   ADMIN_EMAIL=admin@hal.gob.pe ADMIN_PASSWORD=cambia-esto bin/rails db:seed
#
# Variables opcionales: ADMIN_NOMBRE, ADMIN_APELLIDO, ADMIN_DNI.
email    = ENV["ADMIN_EMAIL"].presence
password = ENV["ADMIN_PASSWORD"].presence

if email.nil? || password.nil?
  puts "Admin user: omitido (define ADMIN_EMAIL y ADMIN_PASSWORD para crearlo)"
else
  user = User.find_or_initialize_by(email: email)

  if user.persisted?
    puts "Admin user: ya existe (#{email}) — sin cambios"
  else
    dni = ENV["ADMIN_DNI"].presence
    if dni.nil?
      candidate = 10_000_000
      candidate += 1 while User.exists?(dni: candidate.to_s)
      dni = candidate.to_s
    end

    user.assign_attributes(
      nombre:   ENV["ADMIN_NOMBRE"].presence   || "Administrador",
      apellido: ENV["ADMIN_APELLIDO"].presence || "del Sistema",
      dni:      dni,
      role:     "admin",
      area:     Area.find_by(is_default: true),
      password: password,
      password_confirmation: password
    )
    user.save!
    puts "Admin user seeded: #{email}"
  end
end
