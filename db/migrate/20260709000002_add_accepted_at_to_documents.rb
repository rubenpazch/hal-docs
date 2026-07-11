class AddAcceptedAtToDocuments < ActiveRecord::Migration[8.1]
  def change
    add_column :documents, :accepted_at, :datetime
  end
end
