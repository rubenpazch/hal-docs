# Config de PRODUCCIÓN — Roles del sistema.
#
# El modelo tiene solo DOS roles inmutables del sistema (is_system: true),
# porque el sistema depende estructuralmente de ellos y no pueden eliminarse
# ni renombrarse (solo se puede cambiar su etiqueta visible y colores):
#   admin          — administrador global; acceso a todo.
#   mesa_de_partes — recepción de todo el ingreso documentario externo,
#                    atada al área por defecto "Mesa de Partes".
#
# manager (Gestor) y staff (Personal) se crean como PRESETS normales
# (is_system: false): son plantillas cómodas alineadas con la documentación,
# pero un administrador puede renombrarlas, recolorearlas o eliminarlas
# (si no tienen usuarios asignados), igual que cualquier rol personalizado.
[
  { name: "admin",          display_name: "Administrador",  color: "#9d174d", bg_color: "#fce7f3", is_system: true },
  { name: "manager",        display_name: "Gestor",         color: "#9a3412", bg_color: "#ffedd5", is_system: false },
  { name: "staff",          display_name: "Personal",       color: "#1e40af", bg_color: "#dbeafe", is_system: false },
  { name: "mesa_de_partes", display_name: "Mesa de Partes", color: "#0369a1", bg_color: "#e0f2fe", is_system: true },
].each do |attrs|
  role = SystemRole.find_or_initialize_by(name: attrs[:name])
  if role.new_record?
    role.display_name = attrs[:display_name]
    role.color        = attrs[:color]
    role.bg_color     = attrs[:bg_color]
  end
  # Enforce the structural flag on every run (corrective, non-destructive to
  # any label/color the admin may have customized).
  role.is_system = attrs[:is_system]
  role.save!
end
puts "System roles seeded"
