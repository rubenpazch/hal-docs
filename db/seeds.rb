# ============================================================================
# db/seeds.rb — ORQUESTADOR (sin datos).
# ============================================================================
# Este archivo NO debe contener datos. Solo carga, en orden de dependencia, los
# seeds de CONFIGURACIÓN que SÍ van a PRODUCCIÓN (idempotentes y seguros).
#
# Los tres niveles de datos del proyecto:
#
#   1. PRODUCCIÓN (config)  → `bin/rails db:seed`  → db/seeds/*.rb (este archivo).
#      Roles, tipos de documento, área por defecto, permisos de menú, matriz de
#      acciones y ajustes de firma. NO crea data demo (usuarios/trámites masivos).
#      Bootstrap opcional de UN admin vía variables de entorno (sin versionar
#      contraseñas):
#        ADMIN_EMAIL=admin@hal.gob.pe ADMIN_PASSWORD=... bin/rails db:seed
#
#   2. DEMO / TESTEO local  → `bin/rails demo:seed` → lib/tasks/demo/*.rake.
#      Estructura del hospital, usuarios de ejemplo, trámites, documentos de
#      repositorio y certificados. Bloqueado en producción.
#
#   3. PRUEBAS de carga     → `bin/rails stress:seed` / `load_test:seed`.
#      Gran volumen para probar paginación y rendimiento. Bloqueado en producción.
#
# NOTA: no se versionan contraseñas. El admin de arranque se crea solo si pasas
#       ADMIN_EMAIL + ADMIN_PASSWORD. Para más usuarios usa `bin/rails
#       users:create` (interactivo) o `bin/rails demo:users` (demo).
# ============================================================================

%w[
  system_roles
  document_types
  areas
  role_permissions
  action_permissions
  signature_settings
  admin_user
].each do |feature|
  load Rails.root.join("db", "seeds", "#{feature}.rb")
end
