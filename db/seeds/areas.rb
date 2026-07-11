# Config de PRODUCCIÓN — Área por defecto.
#
# "Mesa de Partes" es la ÚNICA área pre-sembrada en producción: todos los
# documentos externos se enrutan aquí automáticamente. El resto de áreas las
# crean los administradores según su organización (o, en demo, `demo:areas`).
Area.find_or_create_by!(name: "Mesa de Partes") do |a|
  a.area_type  = :departamento
  a.is_default = true
  a.description = "Área encargada de la recepción y registro de documentos externos"
end
puts "Default area seeded"
