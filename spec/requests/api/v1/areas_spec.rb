require "rails_helper"

RSpec.describe "Api::V1::Areas", type: :request do
  let(:admin) { create(:user, :admin) }
  let(:headers) { auth_headers_for(admin) }

  describe "GET /api/v1/areas" do
    let!(:area) { create(:area) }

    it "returns 200 with areas and meta" do
      get "/api/v1/areas", headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["areas"]).to be_an(Array)
      expect(body["meta"]["total"]).to be >= 1
    end

    it "includes children_count and members_count" do
      get "/api/v1/areas", headers: headers
      area_data = JSON.parse(response.body)["areas"].first
      expect(area_data).to have_key("children_count")
      expect(area_data).to have_key("members_count")
    end
  end

  describe "GET /api/v1/areas (paginated tree mode)" do
    let!(:root)  { create(:area, name: "Raíz") }
    let!(:sub1)  { create(:area, name: "Sub Nivel 1", parent: root) }
    let!(:sub2)  { create(:area, name: "Sub Nivel 2", parent: sub1) }
    let!(:other) { create(:area, name: "Otra Raíz") }

    it "returns only root areas at the top level with descendants nested (no duplicates)" do
      get "/api/v1/areas", params: { page: 1, per_page: 20 }, headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)

      top_ids = body["areas"].map { |a| a["id"] }
      expect(top_ids).to include(root.id, other.id)
      expect(top_ids).not_to include(sub1.id, sub2.id)

      root_node = body["areas"].find { |a| a["id"] == root.id }
      level1 = root_node["children"].first
      expect(level1["id"]).to eq(sub1.id)
      level2 = level1["children"].first
      expect(level2["id"]).to eq(sub2.id)
    end

    it "exposes pagination meta including total_areas" do
      get "/api/v1/areas", params: { page: 1, per_page: 1 }, headers: headers
      meta = JSON.parse(response.body)["meta"]
      expect(meta["current_page"]).to eq(1)
      expect(meta["per_page"]).to eq(1)
      expect(meta["total"]).to eq(2)        # dos raíces
      expect(meta["total_pages"]).to eq(2)
      expect(meta["total_areas"]).to be >= 4
    end

    it "searches server-side returning a flat list of matches" do
      get "/api/v1/areas", params: { page: 1, q: { name_or_description_cont: "Nivel 2" } }, headers: headers
      body = JSON.parse(response.body)
      names = body["areas"].map { |a| a["name"] }
      expect(names).to eq([ "Sub Nivel 2" ])
      expect(body["areas"].first["children"]).to eq([])
    end
  end

  describe "GET /api/v1/areas/:id" do
    let!(:area) { create(:area) }

    it "returns the area with memberships" do
      get "/api/v1/areas/#{area.id}", headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["area"]["id"]).to eq(area.id)
    end
  end

  describe "POST /api/v1/areas" do
    it "creates an area and returns 201" do
      post "/api/v1/areas",
           params: { area: { name: "Nueva Área", area_type: "departamento" } },
           headers: headers, as: :json
      expect(response).to have_http_status(:created)
      expect(JSON.parse(response.body)["area"]["name"]).to eq("Nueva Área")
    end

    it "returns 422 with invalid data" do
      post "/api/v1/areas", params: { area: { name: "" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe "PATCH /api/v1/areas/:id" do
    let!(:area) { create(:area) }

    it "updates the area" do
      patch "/api/v1/areas/#{area.id}",
            params: { area: { name: "Nombre Actualizado" } },
            headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(area.reload.name).to eq("Nombre Actualizado")
    end
  end

  describe "DELETE /api/v1/areas/:id" do
    let!(:area) { create(:area) }

    it "soft-deletes the area" do
      delete "/api/v1/areas/#{area.id}", headers: headers
      expect(response).to have_http_status(:ok)
      expect(area.reload.discarded_at).to be_present
    end
  end

  describe "GET /api/v1/areas/:id/members" do
    let!(:area) { create(:area) }
    let!(:user) { create(:user) }
    let!(:membership) { create(:area_membership, area: area, user: user) }

    it "returns area members" do
      get "/api/v1/areas/#{area.id}/members", headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["members"]).to be_an(Array)
      expect(body["members"].first["user"]["id"]).to eq(user.id)
    end
  end

  describe "POST /api/v1/areas/:id/add_member" do
    let!(:area) { create(:area) }
    let!(:user) { create(:user) }

    it "adds a user to the area" do
      post "/api/v1/areas/#{area.id}/add_member",
           params: { user_id: user.id, position_role: "soporte" },
           headers: headers, as: :json
      expect(response).to have_http_status(:created)
      expect(area.area_memberships.count).to eq(1)
    end
  end

  # ── Authentication boundary ─────────────────────────────────────────────
  describe "authentication boundary" do
    it_behaves_like "requires authentication" do
      def make_request = get("/api/v1/areas", headers: { "Accept" => "application/json" })
    end
  end

  # ── Role-based authorization ────────────────────────────────────────────
  describe "POST /api/v1/areas — role enforcement" do
    it_behaves_like "admin or manager required" do
      def make_request(headers)
        post "/api/v1/areas",
             params: { area: { name: "Test", area_type: "departamento" } },
             headers: headers, as: :json
      end
    end
  end

  describe "PATCH /api/v1/areas/:id — role enforcement" do
    let!(:area) { create(:area) }

    it_behaves_like "admin or manager required" do
      def make_request(headers)
        patch "/api/v1/areas/#{area.id}",
              params: { area: { name: "Updated" } },
              headers: headers, as: :json
      end
    end
  end

  describe "DELETE /api/v1/areas/:id — only admin can delete" do
    let!(:area) { create(:area) }

    it_behaves_like "admin only" do
      def make_request(headers) = delete("/api/v1/areas/#{area.id}", headers: headers)
    end
  end

  describe "POST /api/v1/areas/:id/add_member — role enforcement" do
    let!(:area) { create(:area) }
    let!(:member) { create(:user) }

    it_behaves_like "admin or manager required" do
      def make_request(headers)
        post "/api/v1/areas/#{area.id}/add_member",
             params: { user_id: member.id, position_role: "soporte" },
             headers: headers, as: :json
      end
    end
  end

  # ── Member management ────────────────────────────────────────────────────
  describe "PATCH /api/v1/areas/:id/members/:membership_id" do
    let!(:area)       { create(:area) }
    let!(:member)     { create(:user) }
    let!(:membership) { create(:area_membership, area: area, user: member, position_role: :soporte) }

    it "updates the member's position_role" do
      patch "/api/v1/areas/#{area.id}/members/#{membership.id}",
            params: { position_role: "jefe" },
            headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(membership.reload.position_role).to eq("jefe")
    end
  end

  describe "DELETE /api/v1/areas/:id/members/:membership_id" do
    let!(:area)       { create(:area) }
    let!(:member)     { create(:user) }
    let!(:membership) { create(:area_membership, area: area, user: member) }

    it "removes the member from the area" do
      expect {
        delete "/api/v1/areas/#{area.id}/members/#{membership.id}", headers: headers
      }.to change { area.area_memberships.count }.by(-1)

      expect(response).to have_http_status(:ok)
    end
  end

  # ── Restore action ──────────────────────────────────────────────────────
  describe "PATCH /api/v1/areas/:id/restore" do
    let!(:area) { create(:area).tap(&:discard) }

    it "reactivates a soft-deleted area" do
      patch "/api/v1/areas/#{area.id}/restore", headers: headers
      expect(response).to have_http_status(:ok)
      expect(area.reload.discarded_at).to be_nil
    end

    it_behaves_like "admin only" do
      def make_request(headers)
        patch "/api/v1/areas/#{area.id}/restore", headers: headers
      end
    end
  end
end
