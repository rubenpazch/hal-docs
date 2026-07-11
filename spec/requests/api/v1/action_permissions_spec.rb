require "rails_helper"

RSpec.describe "Api::V1::ActionPermissions", type: :request do
  let(:admin)   { create(:user, :admin) }
  let(:headers) { auth_headers_for(admin) }

  describe "GET /api/v1/action_permissions" do
    it "returns the catalog and the current matrix for an admin" do
      get "/api/v1/action_permissions", headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)

      expect(body["actions"].map { |a| a["key"] }).to include("recepcionar", "visto_bueno", "anular")
      expect(body["roles"].map { |r| r["name"] }).to include("admin")
      expect(body["cargos"].map { |c| c["key"] }).to include("jefe", "coordinador")
      expect(body["matrix"]).to have_key("role")
      expect(body["matrix"]).to have_key("cargo")
      # admin viene marcado como bloqueado y con todo permitido
      admin_meta = body["roles"].find { |r| r["name"] == "admin" }
      expect(admin_meta["locked"]).to be(true)
    end

    it "forbids a plain staff user" do
      staff = create(:user)
      get "/api/v1/action_permissions", headers: auth_headers_for(staff)
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "PATCH /api/v1/action_permissions/update_batch" do
    it "persists a role change" do
      patch "/api/v1/action_permissions/update_batch",
            params: { permissions: { role: { "staff" => { "derivar" => true } } } },
            headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(ActionPermission.role_allows?("staff", "derivar")).to be(true)
    end

    it "persists a cargo change" do
      patch "/api/v1/action_permissions/update_batch",
            params: { permissions: { cargo: { "operador_linea" => { "asignar" => true } } } },
            headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(ActionPermission.cargo_allows?("operador_linea", "asignar")).to be(true)
    end

    it "keeps the admin role locked (cannot be revoked)" do
      patch "/api/v1/action_permissions/update_batch",
            params: { permissions: { role: { "admin" => { "anular" => false } } } },
            headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(ActionPermission.role_allows?("admin", "anular")).to be(true)
    end

    it "forbids a plain staff user" do
      staff = create(:user)
      patch "/api/v1/action_permissions/update_batch",
            params: { permissions: { role: { "staff" => { "derivar" => true } } } },
            headers: auth_headers_for(staff), as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "enforcement via the matrix (documents#update_status)" do
    let(:doc_type) { create(:document_type) }
    let(:area)     { create(:area) }
    let(:staff)    { create(:user) }
    let!(:document) do
      create(:document, document_type: doc_type, area: area, created_by: admin, status: :en_proceso)
    end

    it "lets a coordinador derivar once the cargo is granted" do
      create(:area_membership, area: area, user: staff, position_role: :coordinador)
      other_area = create(:area)

      # Por defecto el cargo coordinador NO puede derivar → prohibido
      patch "/api/v1/documents/#{document.id}/update_status",
            params: { status: "derivado", to_area_id: other_area.id },
            headers: auth_headers_for(staff), as: :json
      expect(response).to have_http_status(:forbidden)

      # Se habilita "derivar" para el cargo coordinador
      ActionPermission.find_or_initialize_by(subject_type: "cargo", subject_key: "coordinador", action_key: "derivar")
                      .update!(allowed: true)

      patch "/api/v1/documents/#{document.id}/update_status",
            params: { status: "derivado", to_area_id: other_area.id },
            headers: auth_headers_for(staff), as: :json
      expect(response).to have_http_status(:ok)
    end
  end
end
