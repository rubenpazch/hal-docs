class CreateDocumentAssignments < ActiveRecord::Migration[8.1]
  def change
    create_table :document_assignments do |t|
      t.references :document,    null: false, foreign_key: true
      t.references :assignee,    null: false, foreign_key: { to_table: :users }
      t.references :area,        null: false, foreign_key: true
      t.references :assigned_by, foreign_key: { to_table: :users }
      t.string   :task_type,   null: false, default: "para_atencion"
      t.integer  :status,      null: false, default: 0
      t.datetime :assigned_at, null: false
      t.datetime :completed_at
      t.text     :notes

      t.timestamps
    end

    add_index :document_assignments, [:assignee_id, :status]
    add_index :document_assignments, [:document_id, :status]

    add_reference :documents, :current_assignee, foreign_key: { to_table: :users }
  end
end
