module Api
  module V1
    class ActionPermissionsController < AuthenticatedController
      CARGO_LABELS = {
        "jefe"           => "Jefe",
        "coordinador"    => "Coordinador",
        "operador_linea" => "Operador de línea",
        "soporte"        => "Soporte"
      }.freeze

      # GET /api/v1/action_permissions
      # Catálogo de acciones + roles + cargos + la matriz actual.
      def index
        authorize :action_permission, :index?

        ActionPermission.ensure_all_defaults!

        roles  = SystemRole.order(:created_at)
        cargos = ActionPermission::CARGO_KEYS

        render json: {
          actions: ActionPermission::ACTION_KEYS.map do |key|
            meta = ActionPermission::ACTION_META[key] || {}
            { key: key, label: meta[:label] || key.humanize, description: meta[:description] }
          end,
          roles: roles.map do |r|
            {
              name:         r.name,
              display_name: r.display_name,
              color:        r.color,
              bg_color:     r.bg_color,
              locked:       ActionPermission::LOCKED_ROLES.include?(r.name)
            }
          end,
          cargos: cargos.map { |c| { key: c, label: CARGO_LABELS[c] || c.humanize } },
          matrix: {
            "role"  => ActionPermission.role_keys.index_with { |r| ActionPermission.map_for("role", r) },
            "cargo" => cargos.index_with { |c| ActionPermission.map_for("cargo", c) }
          }
        }
      end

      # PATCH /api/v1/action_permissions/update_batch
      # Body: { permissions: { role: { <role>: { <action>: bool } }, cargo: { <cargo>: {...} } } }
      def update_batch
        authorize :action_permission, :update?

        roles  = ActionPermission.role_keys
        cargos = ActionPermission::CARGO_KEYS

        updates = params.require(:permissions).permit(
          role:  roles.index_with { ActionPermission::ACTION_KEYS },
          cargo: cargos.index_with { ActionPermission::ACTION_KEYS }
        ).to_h

        ActiveRecord::Base.transaction do
          apply_updates("role", updates["role"], roles)
          apply_updates("cargo", updates["cargo"], cargos)
        end

        ActionPermission.clear_matrix_cache
        render json: { message: "Permisos de acciones actualizados correctamente" }
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.message }, status: :unprocessable_entity
      end

      private

      def apply_updates(subject_type, subjects, valid_keys)
        return if subjects.blank?

        subjects.each do |subject_key, actions|
          next unless valid_keys.include?(subject_key)
          # El rol admin permanece bloqueado (siempre todo permitido).
          next if subject_type == "role" && ActionPermission::LOCKED_ROLES.include?(subject_key)

          actions.each do |action_key, allowed|
            next unless ActionPermission::ACTION_KEYS.include?(action_key)
            ActionPermission.find_or_initialize_by(
              subject_type: subject_type, subject_key: subject_key, action_key: action_key
            ).update!(allowed: ActiveModel::Type::Boolean.new.cast(allowed))
          end
        end
      end
    end
  end
end
