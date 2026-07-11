module Assignments
  # Assigns a document to a user inside an area, superseding any previous
  # active assignment. When no assignee is given, delegates to ResolveService.
  #
  #   result = Assignments::AssignService.call(
  #     document:    doc,
  #     area:        doc.area,
  #     task_type:   "para_vb",
  #     assignee:    some_user,   # optional; auto-resolved when nil
  #     assigned_by: current_user
  #   )
  #   result.success?    # => true / false
  #   result.assignment  # => DocumentAssignment on success
  class AssignService
    Result = Struct.new(:success, :assignment, :errors, keyword_init: true) do
      def success? = success
    end

    def self.call(document:, area:, task_type: "para_atencion", assignee: nil, assigned_by: nil)
      new(
        document: document, area: area, task_type: task_type,
        assignee: assignee, assigned_by: assigned_by
      ).call
    end

    def initialize(document:, area:, task_type:, assignee:, assigned_by:)
      @document    = document
      @area        = area
      @task_type   = task_type.presence || "para_atencion"
      @assignee    = assignee
      @assigned_by = assigned_by
    end

    def call
      return failure("El documento no tiene un área asignada") if @area.nil?

      user = @assignee || Assignments::ResolveService.call(document: @document, area: @area)
      return failure("No hay un usuario disponible para asignar en el área") if user.nil?

      assignment = nil
      DocumentAssignment.transaction do
        @document.document_assignments.active
                 .update_all(status: DocumentAssignment.statuses[:reasignado], updated_at: Time.current)
        assignment = @document.document_assignments.create!(
          assignee:    user,
          area:        @area,
          assigned_by: @assigned_by,
          task_type:   @task_type,
          status:      :pendiente
        )
        @document.update!(current_assignee: user)
      end

      Result.new(success: true, assignment: assignment, errors: [])
    rescue ActiveRecord::RecordInvalid => e
      failure(e.record.errors.full_messages.join(", "))
    end

    private

    def failure(message)
      Result.new(success: false, assignment: nil, errors: [message])
    end
  end
end
