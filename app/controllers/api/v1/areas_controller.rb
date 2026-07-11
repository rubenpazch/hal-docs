module Api
  module V1
    class AreasController < AuthenticatedController
      before_action :set_area, only: [:show, :update, :destroy, :restore, :members, :add_member, :update_member, :remove_member]

      def index
        authorize Area
        if params[:page].present?
          render_areas_tree
        else
          @areas = Area.kept.includes(:parent, :children, area_memberships: :user)
          @areas = @areas.ransack(params[:q]).result if params[:q]
        end
      end

      def show
        authorize @area
      end

      def create
        authorize Area
        @area = Area.new(area_params)

        if @area.save
          @area = Area.includes(:parent, :children, area_memberships: :user).find(@area.id)
          render :show, status: :created
        else
          render json: {
            message: "No se pudo crear el área",
            errors:  @area.errors.full_messages
          }, status: :unprocessable_entity
        end
      end

      def update
        authorize @area
        if @area.update(area_params)
          @area = Area.includes(:parent, :children, area_memberships: :user).find(@area.id)
          render :show
        else
          render json: {
            message: "No se pudo actualizar el área",
            errors:  @area.errors.full_messages
          }, status: :unprocessable_entity
        end
      end

      def destroy
        authorize @area
        @area.discard
        render json: { message: "Área desactivada exitosamente" }
      end

      def restore
        authorize @area
        @area.undiscard
        render json: { message: "Área reactivada exitosamente" }
      end

      def members
        authorize @area
        @memberships = @area.area_memberships.includes(:user, :area)
      end

      def add_member
        authorize @area, :update?
        user = User.find(params[:user_id])
        membership = @area.area_memberships.find_or_initialize_by(user: user)
        membership.position_role = params[:position_role].presence || "soporte"
        membership.is_active = true

        if membership.save
          @membership = membership.reload
          @membership = AreaMembership.includes(:user, :area).find(@membership.id)
          render :member, status: :created
        else
          render json: { errors: membership.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def update_member
        authorize @area, :update?
        membership = @area.area_memberships.find(params[:membership_id])
        membership.assign_attributes(
          position_role: params[:position_role].presence || membership.position_role,
          is_active:     params.key?(:is_active) ? params[:is_active] : membership.is_active
        )

        if membership.save
          @membership = AreaMembership.includes(:user, :area).find(membership.id)
          render :member
        else
          render json: { errors: membership.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def remove_member
        authorize @area, :update?
        membership = @area.area_memberships.find(params[:membership_id])
        membership.destroy
        render json: { message: "Miembro removido del área" }
      end

      private

      def set_area
        @area = Area.includes(:parent, :children, area_memberships: :user).find(params[:id])
      end

      # Vista jerárquica paginada para la pantalla de gestión de áreas.
      # - Sin búsqueda: pagina las áreas RAÍZ y anida sus descendientes en todos
      #   los niveles (árbol infinito), sin duplicar subáreas.
      # - Con búsqueda (q[name_or_description_cont]): devuelve las coincidencias
      #   en una lista plana paginada.
      def render_areas_tree
        all = Area.kept.includes(area_memberships: :user).to_a
        @children_by_parent = all.group_by(&:parent_id)
        @members_counts = all.each_with_object({}) { |a, h| h[a.id] = a.area_memberships.count(&:is_active) }
        @total_areas = all.size

        term = params.dig(:q, :name_or_description_cont).presence || params[:search].presence
        if term
          needle = term.downcase
          collection = all.select do |a|
            a.name.downcase.include?(needle) || a.description.to_s.downcase.include?(needle)
          end.sort_by { |a| a.name.downcase }
          @flat = true
        else
          ids = all.map(&:id).to_set
          collection = all.select { |a| a.parent_id.nil? || !ids.include?(a.parent_id) }
                          .sort_by { |a| a.name.downcase }
          @flat = false
        end

        @page = [ params[:page].to_i, 1 ].max
        @per_page = (params[:per_page].presence || 20).to_i.clamp(1, 100)
        @total = collection.size
        @total_pages = [ (@total.to_f / @per_page).ceil, 1 ].max
        offset = (@page - 1) * @per_page
        @areas = collection.slice(offset, @per_page) || []
        @from = @total.zero? ? 0 : offset + 1
        @to = offset + @areas.size

        render :index_tree
      end

      def area_params
        params.require(:area).permit(:name, :description, :area_type, :parent_id)
      end
    end
  end
end
