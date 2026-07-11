class SignatureSettingPolicy < ApplicationPolicy
  # Any authenticated user may read the stamp configuration (needed to render the
  # live preview when signing). Only administrators may change it.
  def show?   = true
  def update? = admin?
end
