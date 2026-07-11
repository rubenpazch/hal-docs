json.extract! area, :id, :name, :description, :area_type, :parent_id, :created_at
json.members_count(@members_counts[area.id] || 0)

children = @children_by_parent[area.id] || []
json.children_count children.size

if @flat || children.empty?
  json.children []
else
  json.children children.sort_by { |c| c.name.downcase } do |child|
    json.partial! "area_node", area: child, depth: depth + 1
  end
end
