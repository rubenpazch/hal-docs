json.extract! delegation, :id, :starts_at, :ends_at, :can_sign, :reason, :created_at
json.active delegation.active?

json.titular do
  json.extract! delegation.titular, :id, :nombre, :apellido
  json.full_name delegation.titular.full_name
end

json.encargado do
  json.extract! delegation.encargado, :id, :nombre, :apellido
  json.full_name delegation.encargado.full_name
end
