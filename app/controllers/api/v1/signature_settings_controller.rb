module Api
  module V1
    # Global, institution-wide configuration for the visible signature stamp.
    # A singleton resource: there is only ever one SignatureSetting row.
    #   - #show  is readable by any authenticated user (used for the live preview)
    #   - #update is restricted to administrators (enforced by the policy)
    class SignatureSettingsController < AuthenticatedController
      def show
        @setting = SignatureSetting.instance
        authorize @setting
        render json: SignatureSettingSerializer.render(@setting)
      end

      def update
        @setting = SignatureSetting.instance
        authorize @setting

        @setting.logo.attach(params[:logo]) if params[:logo].present?

        # A logo-only upload carries no `signature_setting` payload — nothing else
        # to persist, so return the (already updated) settings.
        if params[:signature_setting].blank? || @setting.update(setting_params)
          render json: SignatureSettingSerializer.render(@setting)
        else
          render json: { errors: @setting.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def setting_params
        params.require(:signature_setting).permit(
          :accent_color, :text_color, :bg_color, :show_border,
          :width, :height, :show_logo, :show_qr, :reason_text,
          fields: []
        )
      end
    end
  end
end
