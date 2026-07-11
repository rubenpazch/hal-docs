module Assignments
  # Resolves which user should receive a document within an area.
  #
  # Strategy (SISGEDO-style intra-area routing):
  #   1. Single active member  → that member (fixed).
  #   2. Otherwise             → the least-loaded "operador de línea",
  #                              falling back to any active member.
  #   3. No members            → nil (caller leaves the document unassigned).
  class ResolveService
    def self.call(document:, area:)
      new(document: document, area: area).call
    end

    def initialize(document:, area:)
      @document = document
      @area     = area
    end

    def call
      return nil if @area.nil?

      members = @area.area_memberships.active.includes(:user).to_a
      return nil if members.empty?
      return members.first.user if members.size == 1

      pool = members.select(&:operador_linea?)
      pool = members if pool.empty?
      least_loaded(pool.map(&:user))
    end

    private

    def least_loaded(users)
      counts = DocumentAssignment.active.where(assignee: users).group(:assignee_id).count
      users.min_by { |user| counts[user.id] || 0 }
    end
  end
end
