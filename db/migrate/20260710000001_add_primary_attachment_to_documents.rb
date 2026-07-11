# frozen_string_literal: true

class AddPrimaryAttachmentToDocuments < ActiveRecord::Migration[8.1]
  def change
    # References the ActiveStorage::Attachment chosen as the "documento principal".
    # Nullable: when null, the first attachment is treated as primary.
    add_column :documents, :primary_attachment_id, :bigint
  end
end
