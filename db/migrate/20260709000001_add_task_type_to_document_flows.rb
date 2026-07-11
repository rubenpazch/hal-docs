class AddTaskTypeToDocumentFlows < ActiveRecord::Migration[8.1]
  def change
    add_column :document_flows, :task_type, :string
    add_index  :document_flows, :task_type
  end
end
