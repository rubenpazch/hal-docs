require "rails_helper"

RSpec.describe "Api::V1::SignatureSettings", type: :request do
  let(:admin) { create(:user, :admin) }
  let(:staff) { create(:user) }

  describe "GET /api/v1/signature_setting" do
    it "returns the singleton settings for an authenticated user" do
      get "/api/v1/signature_setting", headers: auth_headers_for(staff)

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body).to include("accent_color", "width", "height", "fields", "show_qr")
    end

    it "creates the settings row on first access" do
      expect(SignatureSetting.count).to eq(0)
      get "/api/v1/signature_setting", headers: auth_headers_for(staff)
      expect(SignatureSetting.count).to eq(1)
    end

    it "returns 401 without authentication" do
      get "/api/v1/signature_setting", headers: { "Accept" => "application/json" }
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "PATCH /api/v1/signature_setting" do
    it "lets an admin update the configuration" do
      patch "/api/v1/signature_setting",
            params: { signature_setting: { accent_color: "#ff0000", width: 300, fields: %w[nombre fecha] } },
            headers: auth_headers_for(admin), as: :json

      expect(response).to have_http_status(:ok)
      setting = SignatureSetting.instance
      expect(setting.accent_color).to eq("#ff0000")
      expect(setting.width).to eq(300)
      expect(setting.fields).to eq(%w[nombre fecha])
    end

    it "forbids a non-admin from updating" do
      patch "/api/v1/signature_setting",
            params: { signature_setting: { accent_color: "#ff0000" } },
            headers: auth_headers_for(staff), as: :json

      expect(response).to have_http_status(:forbidden)
    end

    it "returns 422 for an invalid color" do
      patch "/api/v1/signature_setting",
            params: { signature_setting: { accent_color: "not-a-color" } },
            headers: auth_headers_for(admin), as: :json

      expect(response).to have_http_status(:unprocessable_content)
    end

    it "returns 422 for an unknown field key" do
      patch "/api/v1/signature_setting",
            params: { signature_setting: { fields: %w[nombre bogus] } },
            headers: auth_headers_for(admin), as: :json

      expect(response).to have_http_status(:unprocessable_content)
    end

    it "accepts a logo-only upload without a signature_setting payload" do
      logo = Rack::Test::UploadedFile.new(
        StringIO.new("\x89PNG\r\n\x1a\n"), "image/png", original_filename: "logo.png"
      )

      patch "/api/v1/signature_setting",
            params: { logo: logo },
            headers: auth_headers_for(admin)

      expect(response).to have_http_status(:ok)
      expect(SignatureSetting.instance.logo).to be_attached
      body = JSON.parse(response.body)
      expect(body["logo_attached"]).to be(true)
    end
  end
end
