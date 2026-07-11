class CreateDelegations < ActiveRecord::Migration[8.1]
  def change
    create_table :delegations do |t|
      t.references :titular,   null: false, foreign_key: { to_table: :users }
      t.references :encargado, null: false, foreign_key: { to_table: :users }
      t.datetime :starts_at, null: false
      t.datetime :ends_at,   null: false
      t.boolean  :can_sign,  null: false, default: false
      t.text     :reason

      t.timestamps
    end

    add_index :delegations, [:encargado_id, :starts_at, :ends_at]
    add_index :delegations, [:titular_id, :starts_at, :ends_at]
  end
end
