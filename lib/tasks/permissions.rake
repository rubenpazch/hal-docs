# frozen_string_literal: true

# Permisos — poblar/actualizar los permisos de MENÚ (RolePermission) y la MATRIZ
# DE ACCIONES de trámite (ActionPermission) para todos los roles y cargos.
#
# Es idempotente y SEGURO EN PRODUCCIÓN: solo rellena las filas que falten
# (nuevas page_keys / action_keys tras un release), sin tocar lo ya configurado.
#
# Uso:
#   bin/rails permissions:seed            # menú + acciones
#   bin/rails permissions:menu            # solo permisos de menú
#   bin/rails permissions:actions         # solo matriz de acciones
#
# En AWS (ECS Fargate) se ejecuta como tarea one-off — ver deploy.yml (mismo
# patrón que db:migrate):
#   aws ecs run-task ... \
#     --overrides '{"containerOverrides":[{"name":"api",
#       "command":["bundle","exec","rails","permissions:seed"]}]}'
namespace :permissions do
  desc "Puebla/actualiza permisos de menú y matriz de acciones para todos los roles/cargos"
  task seed: %i[environment menu actions] do
    puts "✓ Permisos poblados (menú + acciones)."
  end

  desc "Rellena los permisos de menú (role_permissions) de cada rol del sistema"
  task menu: :environment do
    roles = RolePermission.roles
    roles.each { |role| RolePermission.ensure_defaults!(role) }
    puts "✓ Permisos de menú actualizados para #{roles.size} rol(es): #{roles.join(', ')}"
  end

  desc "Rellena la matriz de acciones de trámite (action_permissions) de roles y cargos"
  task actions: :environment do
    ActionPermission.ensure_all_defaults!
    puts "✓ Matriz de acciones actualizada (#{ActionPermission.count} filas)."
  end
end
