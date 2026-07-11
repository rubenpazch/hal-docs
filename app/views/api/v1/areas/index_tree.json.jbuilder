json.areas @areas do |area|
  json.partial! "area_node", area: area, depth: 0
end

json.meta do
  json.total @total
  json.per_page @per_page
  json.current_page @page
  json.total_pages @total_pages
  json.from @from
  json.to @to
  json.total_areas @total_areas
end
