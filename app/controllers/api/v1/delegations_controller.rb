module Api
  module V1
    class DelegationsController < AuthenticatedController
      before_action :set_delegation, only: [:destroy]

      # GET /api/v1/delegations
      # The current user's delegations, both as titular and as encargado.
      def index
        authorize Delegation

        @as_titular = Delegation.for_titular(current_user)
                                .includes(:titular, :encargado).ordered
        @as_encargado = Delegation.for_encargado(current_user)
                                  .includes(:titular, :encargado).ordered
      end

      # POST /api/v1/delegations
      # Delegates the current user's tray to another user for a time window.
      def create
        @delegation = Delegation.new(delegation_params)
        @delegation.titular = current_user
        authorize @delegation

        if @delegation.save
          @delegation = Delegation.includes(:titular, :encargado).find(@delegation.id)
          render :show, status: :created
        else
          render json: { errors: @delegation.errors.full_messages }, status: :unprocessable_entity
        end
      end

      # DELETE /api/v1/delegations/:id
      def destroy
        authorize @delegation
        @delegation.destroy
        render json: { message: "Encargatura revocada" }
      end

      private

      def set_delegation
        @delegation = Delegation.find(params[:id])
      end

      def delegation_params
        params.require(:delegation).permit(:encargado_id, :starts_at, :ends_at, :can_sign, :reason)
      end
    end
  end
end
