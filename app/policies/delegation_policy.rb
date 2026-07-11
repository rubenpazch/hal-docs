class DelegationPolicy < ApplicationPolicy
  def index?  = true
  def create? = true

  # A titular can revoke their own delegation; admin/manager can revoke any.
  def destroy? = admin_or_manager? || record.titular_id == user.id

  class Scope < ApplicationPolicy::Scope
    def resolve
      scope.where(titular_id: user.id).or(scope.where(encargado_id: user.id))
    end
  end
end
