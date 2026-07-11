class Archivo < ApplicationRecord
  belongs_to :uploader,      class_name: "User"
  belongs_to :document_type

  has_one_attached :file
  # Pristine, unsigned original. Kept the first time the document is signed so a
  # signature can be *repositioned* by re-signing from it (a single signature that
  # moves) instead of stacking a new signature each time.
  has_one_attached :source_file

  has_many :document_archivos, dependent: :destroy
  has_many :documents, through: :document_archivos
  has_many :bundle_archivos, dependent: :destroy
  has_many :document_bundles, through: :bundle_archivos

  enum :estado, { borrador: 0, firmado: 1 }, default: :borrador

  validates :nombre,        presence: true
  validates :document_type, presence: true
  validate  :file_must_be_attached

  def firmado? = estado == "firmado"
  def tramites_count = documents.count

  def file_url
    return nil unless file.attached?
    Rails.application.routes.url_helpers.rails_blob_url(file, only_path: true)
  end

  # Streams the file inline through Active Storage's proxy endpoint (no redirect),
  # so same-origin fetch clients (e.g. the in-browser PDF viewer) are not blocked
  # by CORS on the disk redirect URL.
  def file_view_url
    return nil unless file.attached?
    Rails.application.routes.url_helpers.rails_storage_proxy_path(file, only_path: true)
  end

  private

  def file_must_be_attached
    errors.add(:file, "debe adjuntar un archivo") unless file.attached?
  end
end
