module Delegations
  # Resolves delegation (encargatura) relationships.
  class ResolveService
    # Titular user ids currently covered by the given encargado.
    def self.covered_titular_ids(encargado:, at: Time.current)
      Delegation.active_at(at).for_encargado(encargado).pluck(:titular_id)
    end

    # True when the encargado currently covers the titular with signing rights.
    def self.can_sign_for?(encargado:, titular:, at: Time.current)
      Delegation.active_at(at)
                .for_encargado(encargado)
                .for_titular(titular)
                .where(can_sign: true)
                .exists?
    end
  end
end
