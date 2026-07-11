require "rails_helper"

RSpec.describe "Api::V1::Delegations", type: :request do
  let(:titular)   { create(:user, :manager) }
  let(:encargado) { create(:user) }
  let(:headers)   { auth_headers_for(titular) }

  describe "GET /api/v1/delegations" do
    it "returns the user's delegations as titular and as encargado" do
      create(:delegation, titular: titular, encargado: encargado)
      create(:delegation, titular: create(:user), encargado: titular)

      get "/api/v1/delegations", headers: headers
      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["as_titular"].size).to eq(1)
      expect(body["as_encargado"].size).to eq(1)
    end
  end

  describe "POST /api/v1/delegations" do
    let(:valid_params) do
      {
        delegation: {
          encargado_id: encargado.id,
          starts_at:    1.day.ago.iso8601,
          ends_at:      2.days.from_now.iso8601,
          can_sign:     true,
          reason:       "Vacaciones"
        }
      }
    end

    it "creates a delegation with the current user as titular" do
      expect {
        post "/api/v1/delegations", params: valid_params, headers: headers, as: :json
      }.to change(Delegation, :count).by(1)

      expect(response).to have_http_status(:created)
      body = JSON.parse(response.body)
      expect(body["delegation"]["titular"]["id"]).to eq(titular.id)
      expect(body["delegation"]["encargado"]["id"]).to eq(encargado.id)
      expect(body["delegation"]["can_sign"]).to be(true)
    end

    it "returns 422 when the window is invalid" do
      params = valid_params.deep_dup
      params[:delegation][:ends_at] = 3.days.ago.iso8601
      post "/api/v1/delegations", params: params, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_entity)
    end
  end

  describe "DELETE /api/v1/delegations/:id" do
    it "lets the titular revoke their delegation" do
      delegation = create(:delegation, titular: titular, encargado: encargado)
      delete "/api/v1/delegations/#{delegation.id}", headers: headers
      expect(response).to have_http_status(:ok)
      expect(Delegation.exists?(delegation.id)).to be(false)
    end

    it "forbids a non-titular from revoking" do
      requester  = create(:user)
      delegation = create(:delegation, titular: create(:user), encargado: create(:user))
      delete "/api/v1/delegations/#{delegation.id}", headers: auth_headers_for(requester)
      expect(response).to have_http_status(:forbidden)
    end
  end
end
