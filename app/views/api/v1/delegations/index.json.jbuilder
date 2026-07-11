json.as_titular @as_titular do |delegation|
  json.partial! "delegation", delegation: delegation
end

json.as_encargado @as_encargado do |delegation|
  json.partial! "delegation", delegation: delegation
end
