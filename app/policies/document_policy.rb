class DocumentPolicy < ApplicationPolicy
  def index?   = true   # all roles can list documents
  def show?    = true
  def create?  = true   # all roles can create
  def search?  = true
  def mine?    = true
  def bandeja? = true

  # Only admin/manager can edit any document; the original creator can also
  # edit their own document. (Editing is not part of the configurable matrix.)
  def update? = admin_or_manager? || record.created_by_id == user.id

  # Trámite actions gated by the configurable ActionPermission matrix
  # (role OR cargo-in-the-document's-area). Defaults reproduce the historical
  # hard-coded behaviour.
  def update_status?   = admin_or_manager? # generic transitions (fallback)
  def recepcionar?     = action_allowed?("recepcionar")
  def asignar?         = action_allowed?("asignar")
  def derivar?         = action_allowed?("derivar")
  def enviar_despacho? = action_allowed?("enviar_despacho")
  def visto_bueno?     = action_allowed?("visto_bueno")
  def destroy?         = action_allowed?("anular")
  def validate_signature? = true

  # Actions the current user may perform on this document (WHO-level only; the
  # frontend still gates by document status). Exposed by the serializer.
  def permitted_actions
    ActionPermission::ACTION_KEYS.select { |key| action_allowed?(key) }
  end

  class Scope < ApplicationPolicy::Scope
    # La lista de trámites se filtra estrictamente por pertenencia:
    #   • el documento pertenece a un área del usuario (membresía activa o área principal), o
    #   • el usuario lo creó, o
    #   • el usuario es el asignado actual.
    # Así un usuario solo ve los trámites de su(s) área(s), no los de otras áreas.
    # (El nivel "publico" gobierna el acceso por tracking/detalle, no la bandeja general.)
    def resolve
      area_ids = user.area_memberships.active.pluck(:area_id)
      area_ids << user.area_id if user.area_id
      area_ids = area_ids.compact.uniq

      scope.where(
        "documents.area_id IN (:areas)" \
        " OR documents.created_by_id = :uid" \
        " OR documents.current_assignee_id = :uid",
        areas: area_ids.presence || [ -1 ],
        uid:   user.id
      )
    end
  end

  private

  # A trámite action is allowed when the user's system role permits it OR their
  # active cargo in the document's area permits it (union / OR semantics).
  def action_allowed?(action_key)
    return true if ActionPermission.role_allows?(user.role, action_key)

    area_id = record.respond_to?(:area_id) ? record.area_id : nil
    return false unless area_id

    user.active_cargos_by_area[area_id].any? do |cargo|
      ActionPermission.cargo_allows?(cargo, action_key)
    end
  end

  # True when the user is an active coordinador or jefe of the document's area.
  def area_coordinator_or_chief?
    return false unless record.respond_to?(:area_id) && record.area_id

    AreaMembership.active.exists?(
      user_id: user.id,
      area_id: record.area_id,
      position_role: [
        AreaMembership.position_roles[:coordinador],
        AreaMembership.position_roles[:jefe]
      ]
    )
  end
end
