# Draws the visible signature "stamp" onto a HexaPDF canvas, according to the
# global SignatureSetting configuration. This object owns ALL of the visual
# layout logic (background, border, logo, text fields and verification QR) and
# is intentionally kept separate from PadesSigningService, which only knows how
# to cryptographically sign a PDF.
#
# The canvas passed to #render is expected to belong to a Form XObject whose
# BBox is [0, 0, width, height] — i.e. the stamp's own coordinate space with the
# origin at the bottom-left corner.
#
# Usage:
#   appearance = SignatureAppearance.new(
#     setting:      SignatureSetting.instance,
#     signer_name:  "Ruben Paz Chuspe",
#     signer_dni:   "45603792",
#     signer_cargo: "Ingeniero de sistemas",
#     signer_area:  "Área de Informática",
#     verify_url:   "https://mi-sistema/verificar/42"
#   )
#   appearance.render(canvas)
class SignatureAppearance
  PADDING = 6.0

  # Allowed rotations (degrees, counter-clockwise). 90 reads bottom-to-top (fits a
  # left margin); 270 reads top-to-bottom (fits a right margin).
  ALLOWED_ROTATIONS = [ 0, 90, 270 ].freeze

  # Maps each allowed field key to a lambda producing its display text.
  def initialize(setting:, signer_name:, signer_dni: nil, signer_cargo: nil,
                 signer_area: nil, verify_url: nil, signed_at: Time.current,
                 rotation: 0)
    @setting      = setting
    @signer_name  = signer_name.to_s.strip
    @signer_dni   = signer_dni.presence
    @signer_cargo = signer_cargo.presence
    @signer_area  = signer_area.presence
    @verify_url   = verify_url.presence
    @signed_at    = signed_at
    @rotation     = ALLOWED_ROTATIONS.include?(rotation.to_i) ? rotation.to_i : 0
  end

  attr_reader :rotation

  # Drawing space (horizontal), i.e. the XObject BBox the stamp is painted into.
  def content_width  = @setting.width.to_f
  def content_height = @setting.height.to_f

  # On-page (displayed) size. When rotated 90/270 the box becomes vertical, so the
  # width and height are swapped.
  def width  = rotated? ? content_height : content_width
  def height = rotated? ? content_width : content_height

  def rotated? = @rotation != 0

  # Transformation matrix applied to the appearance XObject so the horizontally
  # drawn stamp is rotated into place. Returns nil for the unrotated case.
  def matrix
    case @rotation
    when 90  then [ 0, 1, -1, 0, content_height, 0 ]
    when 270 then [ 0, -1, 1, 0, 0, content_width ]
    end
  end

  # Renders the whole stamp onto +canvas+. Logo and QR failures are isolated so
  # that the textual part is always drawn.
  def render(canvas)
    draw_background(canvas)
    draw_logo(canvas)
    draw_qr(canvas)
    draw_text(canvas)
    canvas
  end

  private

  def hex(color) = color.to_s.delete("#")

  def show_logo? = @setting.show_logo && @setting.logo.attached?
  def show_qr?   = @setting.show_qr && @verify_url

  # Square side reserved for the logo / QR, bounded by the box height.
  def side = [ content_height - (PADDING * 2), 46.0 ].min

  def draw_background(canvas)
    canvas.fill_color(hex(@setting.bg_color))
          .rectangle(0, 0, content_width, content_height).fill

    return unless @setting.show_border

    canvas.stroke_color(hex(@setting.accent_color)).line_width(1)
          .rectangle(0.5, 0.5, content_width - 1, content_height - 1).stroke
  end

  def draw_logo(canvas)
    return unless show_logo?

    io = StringIO.new(@setting.logo.download)
    canvas.image(io, at: [ PADDING, (content_height - side) / 2.0 ], width: side, height: side)
  rescue StandardError
    nil # a broken/unsupported logo must never break the signature
  end

  def draw_qr(canvas)
    return unless show_qr?

    png = RQRCode::QRCode.new(@verify_url, level: :m)
                         .as_png(size: 180, border_modules: 1)
    canvas.image(
      StringIO.new(png.to_blob),
      at:     [ content_width - PADDING - side, (content_height - side) / 2.0 ],
      width:  side,
      height: side
    )
  rescue StandardError
    nil # QR is optional decoration — never break the signature over it
  end

  def draw_text(canvas)
    x     = PADDING + (show_logo? ? side + PADDING : 0)
    right = content_width - PADDING - (show_qr? ? side + PADDING : 0)
    avail = right - x
    y     = content_height - PADDING

    lines.each do |line|
      size = line[:size]
      y   -= size + 2
      break if y < PADDING

      canvas.font("Helvetica", size: size, variant: line[:variant])
            .fill_color(hex(line[:color]))
            .text(truncate(line[:text], avail, size), at: [ x, y ])
    end
  end

  # Builds the ordered list of text lines from the configured fields.
  def lines
    Array(@setting.fields).filter_map { |field| line_for(field) }
  end

  def line_for(field)
    case field.to_s
    when "nombre"
      text_line(@signer_name, size: 8, variant: :bold, color: @setting.accent_color)
    when "dni"
      @signer_dni && text_line("DNI: #{@signer_dni}")
    when "cargo"
      @signer_cargo && text_line(@signer_cargo)
    when "area"
      @signer_area && text_line(@signer_area)
    when "reason"
      text_line(@setting.reason_text)
    when "fecha"
      text_line("Fecha: #{@signed_at.strftime('%d/%m/%Y %H:%M')}")
    end
  end

  def text_line(text, size: 6.5, variant: :none, color: nil)
    return nil if text.blank?

    { text: text.to_s, size: size, variant: variant, color: color || @setting.text_color }
  end

  # Rough character-based truncation so long text does not overflow the box.
  def truncate(text, avail_width, font_size)
    max_chars = (avail_width / (font_size * 0.5)).floor
    return text if max_chars <= 0 || text.length <= max_chars

    "#{text[0, [ max_chars - 1, 0 ].max]}…"
  end
end
