# frozen_string_literal: true

require "stringio"
require_relative "support"

# DEMO / TESTEO — Certificados digitales FALSOS (vigentes/por vencer/vencidos).
namespace :demo do
  desc "Crea certificados digitales FALSOS para usuarios demo"
  task certificados: [ :environment, :users ] do
    DemoSeed.production_guard!
    DemoSeed.require_users!

    targets = DemoSeed.users.order(:id).limit(18)

    created = 0
    targets.each_with_index do |u, i|
      next if DigitalCertificate.where(user: u).where("alias_name LIKE ?", "#{DemoSeed::TAG}%").exists?

      valid_until =
        case i % 3
        when 0 then 1.year.from_now     # vigente
        when 1 then 20.days.from_now    # por vencer
        else 2.months.ago               # vencido
        end

      cert = DigitalCertificate.new(
        user:          u,
        alias_name:    "#{DemoSeed::TAG} Certificado RENIEC",
        issued_to:     u.full_name,
        issuer_dn:     "CN=RENIEC CA CLASE 2, O=RENIEC, C=PE",
        subject_dn:    "CN=#{u.full_name}, OU=DNI #{u.dni}, C=PE",
        serial_number: SecureRandom.hex(8).upcase,
        valid_from:    1.year.ago,
        valid_until:   valid_until,
        expires_on:    valid_until.to_date,
        is_default:    true
      )
      cert.certificate_file.attach(
        io: StringIO.new("#{DemoSeed::TAG} PKCS12 falso para #{u.email}"),
        filename: "cert-#{u.id}.p12", content_type: "application/x-pkcs12"
      )
      cert.save!
      created += 1
    end

    puts "✓ Certificados demo creados: #{created} (vigentes / por vencer / vencidos)"
  end
end
