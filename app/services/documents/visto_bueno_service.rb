module Documents
  # Records a "Visto Bueno" (VB) on a document that is in the "para_despacho"
  # buffer. VB is an approval step (SGD) that does NOT change the document
  # status; it appends a flow entry and, if the current assignment was a
  # "para_vb" task, marks it as completed.
  class VistoBuenoService
    DOCUMENT_INCLUDES = [
      :document_type, :area, :created_by, :current_assignee,
      { document_assignments: [:assignee] },
      { document_flows: [:performed_by, :from_area, :to_area] }
    ].freeze

    Result = Struct.new(:success, :document, :errors, keyword_init: true) do
      def success? = success
    end

    def self.call(document:, performed_by:, observations: nil)
      new(document: document, performed_by: performed_by, observations: observations).call
    end

    def initialize(document:, performed_by:, observations: nil)
      @document     = document
      @performed_by = performed_by
      @observations = observations
    end

    def call
      unless @document.para_despacho?
        return failure("El documento debe estar en 'para despacho' para dar el visto bueno")
      end

      DocumentFlow.transaction do
        DocumentFlow.create!(
          document:     @document,
          performed_by: @performed_by,
          action:       "visto_bueno",
          from_status:  "para_despacho",
          to_status:    "para_despacho",
          from_area:    @document.area,
          to_area:      @document.area,
          observations: @observations
        )
        complete_vb_assignment
      end

      Result.new(success: true, document: reload, errors: [])
    end

    private

    def complete_vb_assignment
      assignment = @document.active_assignment
      return unless assignment&.task_type == "para_vb"
      assignment.update!(status: :completado, completed_at: Time.current)
    end

    def reload
      Document.includes(*DOCUMENT_INCLUDES).find(@document.id)
    end

    def failure(message)
      Result.new(success: false, document: @document, errors: [message])
    end
  end
end
