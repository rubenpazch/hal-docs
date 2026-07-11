# frozen_string_literal: true

# Soporte compartido para las tareas de DEMO (testeo local).
# Constantes y helpers usados por lib/tasks/demo/*.rake. No es un .rake, se
# carga con `require_relative "support"` desde cada tarea.
#
# ⚠️  Todos los datos aquí son de DEMO: bloqueados en producción por cada tarea.
module DemoSeed
  DOMAIN = "hal.demo"
  TAG    = "[demo]"

  def self.password
    ENV["HAL_PASSWORD"] || "1234567890"
  end

  # Usuarios demo ya creados (por email @hal.demo).
  def self.users
    User.kept.where("email LIKE ?", "%@#{DOMAIN}")
  end

  def self.require_users!
    return if users.exists?

    abort "✗ No hay usuarios demo. Ejecuta primero: bin/rails demo:users"
  end

  def self.production_guard!
    abort "✗ No ejecutar tareas de demo en producción." if Rails.env.production?
  end

  # ── Estructura del ROF: [nombre, tipo, nombre_padre] ────────────────────
  AREAS = [
    [ "Dirección Ejecutiva",                              :gerencia,     nil ],
    [ "Órgano de Control Interno",                        :departamento, "Dirección Ejecutiva" ],
    [ "Oficina de Gestión de la Calidad",                 :departamento, "Dirección Ejecutiva" ],
    [ "Oficina de Inteligencia Sanitaria",                :departamento, "Dirección Ejecutiva" ],
    [ "Unidad de Epidemiología",                          :unidad,       "Oficina de Inteligencia Sanitaria" ],
    [ "Unidad de Estadística e Informática",              :unidad,       "Oficina de Inteligencia Sanitaria" ],
    [ "Oficina de Planeamiento y Presupuesto",            :departamento, "Dirección Ejecutiva" ],
    [ "Unidad de Asesoría Legal",                         :unidad,       "Oficina de Planeamiento y Presupuesto" ],
    [ "Oficina de Administración",                        :departamento, "Dirección Ejecutiva" ],
    [ "Unidad de Gestión de Recursos Humanos",            :unidad,       "Oficina de Administración" ],
    [ "Unidad de Economía",                               :unidad,       "Oficina de Administración" ],
    [ "Unidad de Logística",                              :unidad,       "Oficina de Administración" ],
    [ "Unidad de Control Patrimonial",                    :unidad,       "Oficina de Administración" ],
    [ "Unidad de Mantenimiento y Servicios Generales",    :unidad,       "Oficina de Administración" ],
    [ "Oficina de Convenios, Seguros y Referencias",      :departamento, "Dirección Ejecutiva" ],
    [ "Oficina de Investigación, Docencia y Capacitación", :departamento, "Dirección Ejecutiva" ],
    [ "Unidad de Comunicaciones e Imagen Institucional",  :unidad,       "Dirección Ejecutiva" ],
    [ "Departamento de Medicina",                         :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Cirugía",                          :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Pediatría",                        :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Gineco-Obstetricia",               :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Oncología",                        :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Anestesiología",                   :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Odontoestomatología",              :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Emergencia y Cuidados Críticos",   :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Apoyo al Diagnóstico",             :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Apoyo al Tratamiento",             :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Enfermería",                       :departamento, "Dirección Ejecutiva" ],
    [ "Departamento de Medicina Física y Rehabilitación", :departamento, "Dirección Ejecutiva" ]
  ].freeze

  # Usuarios de ejemplo nombrados: [nombre, apellido, rol_sistema, area, cargo]
  USERS = [
    [ "Javier",   "Cuno Vera",      "admin",          "Dirección Ejecutiva",                    :jefe ],
    [ "Katerine", "Huillca Apaza",  "admin",          "Unidad de Estadística e Informática",    :jefe ],
    [ "Estela",   "Chacón Ortega",  "mesa_de_partes", "Mesa de Partes",                         :operador_linea ],
    [ "Rosa",     "Quispe Mamani",  "auditor",        "Órgano de Control Interno",              :jefe ],
    [ "Luis",     "Ttito Huamán",   "manager",        "Oficina de Administración",              :jefe ],
    [ "Carla",    "Ccahua Pauccar", "staff",          "Unidad de Logística",                    :operador_linea ],
    [ "Marco",    "Zúñiga Roca",    "staff",          "Unidad de Gestión de Recursos Humanos",  :coordinador ],
    [ "Ana",      "Ortiz Flores",   "manager",        "Unidad de Asesoría Legal",               :jefe ],
    [ "Pedro",    "Salas Cárdenas", "manager",        "Departamento de Oncología",              :jefe ],
    [ "Diana",    "Vera Mendoza",   "staff",          "Departamento de Oncología",              :coordinador ],
    [ "Jorge",    "Aparicio León",  "staff",          "Departamento de Oncología",              :operador_linea ],
    [ "Sofía",    "Ramos Huanca",   "staff",          "Departamento de Oncología",              :soporte ]
  ].freeze

  # Pools para generar usuarios adicionales con nombres aleatorios (semilla fija
  # → emails estables entre corridas, seed idempotente).
  FIRST_NAMES = %w[
    Juan María José Carlos Ana Luis Rosa Pedro Diana Jorge Sofía Miguel Carmen
    Julio Elena Raúl Patricia César Gloria Fernando Nancy Víctor Yesica Edwin
    Marleny Percy Delia Wilbert Nayda Rubén Yaneth Efraín Ruth Abel Milagros
  ].freeze
  LAST_NAMES = %w[
    Quispe Mamani Huamán Ccahua Condori Puma Choque Apaza Ttito Yupanqui
    Cusihuamán Sallo Ccama Auccapuma Hancco Roca Flores Zúñiga Vargas Paucar
    Ortiz Salas Vera Ramos Aparicio Loayza Béjar Farfán Callañaupa Sucaticona
  ].freeze

  # Plantilla de dotación por área: [rol_sistema, cargo]
  TEAM = [
    [ "manager", "jefe" ],
    [ "staff",   "coordinador" ],
    [ "staff",   "operador_linea" ],
    [ "staff",   "operador_linea" ],
    [ "staff",   "soporte" ]
  ].freeze

  # Áreas que se dotan con un equipo completo (TEAM).
  STAFF_AREAS = [
    "Oficina de Administración",
    "Unidad de Gestión de Recursos Humanos",
    "Unidad de Economía",
    "Unidad de Logística",
    "Unidad de Control Patrimonial",
    "Unidad de Mantenimiento y Servicios Generales",
    "Oficina de Planeamiento y Presupuesto",
    "Unidad de Asesoría Legal",
    "Oficina de Inteligencia Sanitaria",
    "Unidad de Epidemiología",
    "Oficina de Gestión de la Calidad",
    "Oficina de Convenios, Seguros y Referencias",
    "Oficina de Investigación, Docencia y Capacitación",
    "Unidad de Comunicaciones e Imagen Institucional",
    "Departamento de Medicina",
    "Departamento de Cirugía",
    "Departamento de Pediatría",
    "Departamento de Gineco-Obstetricia",
    "Departamento de Oncología",
    "Departamento de Anestesiología",
    "Departamento de Odontoestomatología",
    "Departamento de Emergencia y Cuidados Críticos",
    "Departamento de Apoyo al Diagnóstico",
    "Departamento de Apoyo al Tratamiento",
    "Departamento de Enfermería",
    "Departamento de Medicina Física y Rehabilitación"
  ].freeze

  # Usuarios extra para dar variedad de roles: [rol_sistema, cargo, area]
  EXTRA_USERS = [
    [ "admin",          "jefe",           "Unidad de Estadística e Informática" ],
    [ "admin",          "operador_linea", "Unidad de Estadística e Informática" ],
    [ "auditor",        "coordinador",    "Órgano de Control Interno" ],
    [ "auditor",        "soporte",        "Órgano de Control Interno" ],
    [ "mesa_de_partes", "operador_linea", "Mesa de Partes" ],
    [ "mesa_de_partes", "soporte",        "Mesa de Partes" ]
  ].freeze

  # ── Pools para trámites / documentos ────────────────────────────────────
  SENDERS = [
    "Ministerio de Salud", "DIRESA Cusco", "Gobierno Regional del Cusco",
    "SUNAT", "Contraloría General", "EsSalud", "Municipalidad del Cusco",
    "Ciudadano Juan Pérez", "Proveedor Insumos Médicos S.A.C."
  ].freeze
  SUBJECTS = [
    "Solicitud de información", "Requerimiento de atención", "Informe técnico",
    "Traslado de expediente", "Oficio de coordinación", "Memorándum interno",
    "Respuesta a requerimiento", "Notificación oficial", "Convocatoria a reunión"
  ].freeze
  STATUSES   = %w[registrado en_proceso derivado para_despacho respondido finalizado archivado devuelto].freeze
  PRIORITIES = %w[baja media alta urgente].freeze
  DIRECTIONS = %w[entrada interno salida].freeze
  ACCESS     = %w[publico interno_area interno_area reservado confidencial].freeze
  FLOW_ACTION = {
    "en_proceso"    => "recepcionado",
    "derivado"      => "derivado",
    "para_despacho" => "avance",
    "respondido"    => "avance",
    "finalizado"    => "finalizado",
    "archivado"     => "avance",
    "devuelto"      => "devuelto"
  }.freeze
end
