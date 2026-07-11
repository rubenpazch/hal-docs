class CreateSignatureSettings < ActiveRecord::Migration[8.1]
  def change
    create_table :signature_settings do |t|
      t.string  :accent_color, null: false, default: "#1e3a8a"
      t.string  :text_color,   null: false, default: "#111827"
      t.string  :bg_color,     null: false, default: "#ffffff"
      t.boolean :show_border,  null: false, default: true
      t.integer :width,        null: false, default: 240
      t.integer :height,       null: false, default: 90
      t.boolean :show_logo,    null: false, default: false
      t.boolean :show_qr,      null: false, default: true
      t.jsonb   :fields,       null: false, default: %w[nombre dni cargo area fecha]
      t.string  :reason_text,  null: false, default: "Firmado digitalmente"

      t.timestamps
    end
  end
end
