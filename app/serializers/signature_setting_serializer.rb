class SignatureSettingSerializer < Blueprinter::Base
  identifier :id

  fields :accent_color, :text_color, :bg_color, :show_border,
         :width, :height, :show_logo, :show_qr, :fields, :reason_text,
         :updated_at

  field :logo_attached do |setting|
    setting.logo.attached?
  end

  field :logo_url do |setting|
    if setting.logo.attached?
      Rails.application.routes.url_helpers.rails_blob_url(setting.logo, only_path: true)
    end
  end

  field :logo_filename do |setting|
    setting.logo.attached? ? setting.logo.filename.to_s : nil
  end
end
