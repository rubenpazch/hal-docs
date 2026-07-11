# Config de PRODUCCIÓN — Permisos de menú por rol.
# Visibilidad de cada página del menú según el rol base documentado.
RolePermission::DEFAULTS.each_key do |role|
  RolePermission::PAGE_KEYS.each do |page_key|
    allowed = RolePermission::DEFAULTS.dig(role, page_key) != false
    RolePermission.find_or_create_by!(role: role, page_key: page_key) do |rp|
      rp.allowed = allowed
    end
  end
end
puts "Role permissions seeded"
