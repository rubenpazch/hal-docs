class AddTrigramSearchIndexes < ActiveRecord::Migration[8.1]
  def change
    # pg_trgm powers fast ILIKE '%term%' substring search — the Postgres-native
    # alternative to Elasticsearch at this scale. GIN trigram indexes turn the
    # linear table scans behind ransack `*_cont` and manual ILIKE queries into
    # index lookups.
    enable_extension "pg_trgm" unless extension_enabled?("pg_trgm")

    add_index :documents, :subject,         using: :gin, opclass: :gin_trgm_ops, name: "idx_documents_subject_trgm"
    add_index :documents, :sender,          using: :gin, opclass: :gin_trgm_ops, name: "idx_documents_sender_trgm"
    add_index :documents, :recipient,       using: :gin, opclass: :gin_trgm_ops, name: "idx_documents_recipient_trgm"
    add_index :documents, :document_number, using: :gin, opclass: :gin_trgm_ops, name: "idx_documents_docnum_trgm"

    add_index :virtual_submissions, :subject,        using: :gin, opclass: :gin_trgm_ops, name: "idx_vsub_subject_trgm"
    add_index :virtual_submissions, :submitter_name, using: :gin, opclass: :gin_trgm_ops, name: "idx_vsub_name_trgm"

    add_index :archivos, :nombre, using: :gin, opclass: :gin_trgm_ops, name: "idx_archivos_nombre_trgm"
  end
end
