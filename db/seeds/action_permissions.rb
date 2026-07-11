# Config de PRODUCCIÓN — Matriz de acciones de trámite (rol/cargo × acción).
# Los defaults reproducen el comportamiento histórico (admin/manager todo;
# jefe/coordinador pueden dar visto bueno en su área).
ActionPermission.ensure_all_defaults!
puts "Action permissions seeded"
