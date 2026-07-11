module Api
  module V1
    class DocumentsController < AuthenticatedController
      before_action :set_document, only: [:show, :update, :destroy, :update_status, :recepcionar, :asignar, :visto_bueno, :validate_signature]

      DOCUMENT_INCLUDES = [
        :document_type, :area, :created_by, :current_assignee,
        { archivos: [:document_type, :uploader, { file_attachment: :blob }] },
        { document_assignments: [:assignee] },
        { document_flows: [:performed_by, :from_area, :to_area] },
        { attachments_attachments: :blob }
      ].freeze

      def index
        authorize Document
        scope = policy_scope(Document).includes(*DOCUMENT_INCLUDES).order(created_at: :desc)

        scope = scope.ransack(params[:q]).result if params[:q].present?
        scope = scope.where(status: params[:status]) if params[:status].present?
        scope = scope.where(priority: params[:priority]) if params[:priority].present?

        @pagy, @documents = pagy(scope, limit: params[:per_page] || 15)
      end

      def show
        authorize @document
      end

      def create
        authorize Document
        result = Documents::RegisterService.call(
          params:        document_params,
          performed_by:  current_user,
          attachments:   params[:attachments].presence,
          task_type:     params[:task_type],
          primary_index: params[:primary_index]
        )

        if result.success?
          @document = result.document
          link_archivos(@document) if params[:archivo_ids].present?
          @document = Document.includes(*DOCUMENT_INCLUDES).find(@document.id)
          render :show, status: :created
        else
          render json: {
            message: "No se pudo registrar el documento",
            errors:  result.errors
          }, status: :unprocessable_entity
        end
      end

      def update
        authorize @document
        if @document.update(document_params)
          attach_files(@document) if params[:attachments].present?
          link_archivos(@document) if params[:archivo_ids].present?
          @document = Document.includes(*DOCUMENT_INCLUDES).find(@document.id)
          render :show
        else
          render json: {
            message: "No se pudo actualizar el documento",
            errors:  @document.errors.full_messages
          }, status: :unprocessable_entity
        end
      end

      def destroy
        authorize @document
        result = Documents::TransitionService.call(
          document:     @document,
          to_status:    "anulado",
          performed_by: current_user
        )

        if result.success?
          render json: { message: "Documento anulado exitosamente" }
        else
          render json: { errors: result.errors }, status: :unprocessable_entity
        end
      end

      def update_status
        authorize @document, status_action_policy_method
        result = Documents::TransitionService.call(
          document:     @document,
          to_status:    params[:status],
          performed_by: current_user,
          observations: params[:observations],
          to_area_id:   params[:to_area_id],
          task_type:    params[:task_type]
        )

        if result.success?
          @document = result.document
          render :show
        else
          render json: { errors: result.errors }, status: :unprocessable_entity
        end
      end

      # PATCH /api/v1/documents/:id/recepcionar
      # Second phase of a two-phase derivation: the destination confirms
      # reception, moving the document from "derivado" to "en_proceso".
      def recepcionar
        authorize @document

        unless @document.derivado?
          return render json: { errors: ["Solo se puede recepcionar un documento derivado"] },
                        status: :unprocessable_entity
        end

        result = Documents::TransitionService.call(
          document:     @document,
          to_status:    "en_proceso",
          performed_by: current_user,
          observations: params[:observations]
        )

        if result.success?
          auto_assign(result.document)
          @document = Document.includes(*DOCUMENT_INCLUDES).find(result.document.id)
          render :show
        else
          render json: { errors: result.errors }, status: :unprocessable_entity
        end
      end

      # PATCH /api/v1/documents/:id/asignar
      # Assigns the document to a specific user within its area (SISGEDO
      # "elegir el usuario"). When assignee_id is omitted, auto-resolves.
      def asignar
        authorize @document

        if @document.area.nil?
          return render json: { errors: ["El documento no tiene un área asignada"] },
                        status: :unprocessable_entity
        end

        assignee = resolve_requested_assignee
        if params[:assignee_id].present? && assignee.nil?
          return render json: { errors: ["Usuario no encontrado"] }, status: :unprocessable_entity
        end

        result = Assignments::AssignService.call(
          document:    @document,
          area:        @document.area,
          task_type:   params[:task_type],
          assignee:    assignee,
          assigned_by: current_user
        )

        if result.success?
          @document = Document.includes(*DOCUMENT_INCLUDES).find(@document.id)
          render :show
        else
          render json: { errors: result.errors }, status: :unprocessable_entity
        end
      end

      # PATCH /api/v1/documents/:id/visto_bueno
      # A coordinator/chief approves a document sitting in "para_despacho".
      def visto_bueno
        authorize @document

        result = Documents::VistoBuenoService.call(
          document:     @document,
          performed_by: current_user,
          observations: params[:observations]
        )

        if result.success?
          @document = result.document
          render :show
        else
          render json: { errors: result.errors }, status: :unprocessable_entity
        end
      end

      def mine
        authorize Document
        scope = Document.includes(*DOCUMENT_INCLUDES)
                        .where(created_by: current_user)
                        .order(created_at: :desc)

        scope = scope.ransack(params[:q]).result if params[:q].present?
        scope = scope.where(status: params[:status]) if params[:status].present?
        scope = scope.where(priority: params[:priority]) if params[:priority].present?

        @pagy, @documents = pagy(scope, limit: params[:per_page] || 15)
        render :index
      end

      # GET /api/v1/documents/bandeja
      # The current user's personal tray:
      #   tab=asignados (default) → documents currently assigned to me
      #   tab=por_recepcionar     → documents derived to my area, not yet received
      def bandeja
        authorize Document

        scope = Document.includes(*DOCUMENT_INCLUDES)
        scope =
          if params[:tab] == "por_recepcionar"
            scope.pending_reception.where(area_id: current_user.area_id)
          else
            scope.where(current_assignee_id: bandeja_assignee_ids)
                 .where.not(status: terminal_statuses)
          end

        @pagy, @documents = pagy(scope.order(created_at: :desc), limit: params[:per_page] || 15)
        render :index
      end

      def search
        authorize Document
        @documents = policy_scope(Document).includes(*DOCUMENT_INCLUDES)
                              .ransack(params[:q]).result
                              .order(created_at: :desc)
                              .limit(20)
      end

      # POST /api/v1/documents/:id/validate_signature
      def validate_signature
        index      = (params[:attachment_index] || 0).to_i
        attachment = @document.attachments[index]

        unless attachment&.attached?
          return render json: { message: "El documento no tiene archivos adjuntos para validar" },
                        status: :unprocessable_entity
        end

        service = FirmaPeruService.new
        result  = service.validate(attachment: attachment)

        unless result.available?
          return render json: {
            message:   "Servicio FIRMA PERÚ no disponible",
            error:     result.error,
            available: false
          }, status: :service_unavailable
        end

        render json: {
          available:   true,
          valid:       result.valid?,
          result_text: result.result_text,
          signatures:  result.signatures,
          file:        attachment.filename.to_s
        }
      end

      private

      def set_document
        @document = Document.includes(*DOCUMENT_INCLUDES).find(params[:id])
      end

      # Maps the requested target status to the specific policy method so the
      # configurable action matrix gates each transition (derivar / enviar a
      # despacho). Other transitions fall back to the generic update_status?.
      def status_action_policy_method
        case params[:status].to_s
        when "derivado"      then :derivar?
        when "para_despacho" then :enviar_despacho?
        else :update_status?
        end
      end

      # Best-effort auto-assignment on reception, using the proveído from the
      # last derivation as the task_type. Never blocks the reception itself.
      def auto_assign(document)
        return if document.area.nil?

        Assignments::AssignService.call(
          document:    document,
          area:        document.area,
          task_type:   last_derivation_task_type(document),
          assigned_by: current_user
        )
      end

      def last_derivation_task_type(document)
        document.document_flows
                .select { |flow| flow.action == "derivado" }
                .max_by(&:performed_at)&.task_type || "para_atencion"
      end

      def resolve_requested_assignee
        return nil if params[:assignee_id].blank?
        User.find_by(id: params[:assignee_id])
      end

      def terminal_statuses
        [
          Document.statuses[:archivado],
          Document.statuses[:anulado],
          Document.statuses[:finalizado]
        ]
      end

      # The current user plus any titulares they currently cover (encargatura).
      def bandeja_assignee_ids
        [current_user.id] +
          Delegations::ResolveService.covered_titular_ids(encargado: current_user)
      end

      def document_params
        params.require(:document).permit(
          :document_type_id, :area_id, :subject, :sender,
          :recipient, :priority, :observations, :due_date, :received_at,
          :folio_count, :reference_number, :requires_response,
          :author_initials, :direction, :access_level
        )
      end

      def attach_files(document)
        Array(params[:attachments]).each { |file| document.attachments.attach(file) }
      end

      def link_archivos(document)
        ids = Array(params[:archivo_ids]).map(&:to_i).uniq
        archivos = Archivo.where(id: ids)
        archivos.each do |archivo|
          document.document_archivos.find_or_create_by!(archivo: archivo)
        end
      end
    end
  end
end
