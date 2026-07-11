class CreateActionPermissions < ActiveRecord::Migration[8.1]
  def change
    create_table :action_permissions do |t|
      t.string  :subject_type, null: false # "role" | "cargo"
      t.string  :subject_key,  null: false # role name (system_roles.name) or position_role key
      t.string  :action_key,   null: false # ActionPermission::ACTION_KEYS
      t.boolean :allowed,      null: false, default: false

      t.timestamps
    end

    add_index :action_permissions,
              [ :subject_type, :subject_key, :action_key ],
              unique: true,
              name: "index_action_permissions_on_subject_and_action"
  end
end
