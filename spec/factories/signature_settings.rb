FactoryBot.define do
  factory :signature_setting do
    accent_color { "#1e3a8a" }
    text_color   { "#111827" }
    bg_color     { "#ffffff" }
    show_border  { true }
    width        { 240 }
    height       { 90 }
    show_logo    { false }
    show_qr      { true }
    fields       { %w[nombre dni cargo area fecha] }
    reason_text  { "Firmado digitalmente" }
  end
end
