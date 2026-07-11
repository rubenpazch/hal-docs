json.extract! document, :id, :subject, :sender, :recipient, :priority, :status,
                         :observations, :document_number, :received_at, :due_date,
                         :accepted_at,
                         :folio_count, :reference_number, :requires_response, :author_initials,
                         :direction, :access_level, :outside_hours, :attachment_checksum,
                         :primary_attachment_id,
                         :created_at, :updated_at

# Acciones que el usuario actual puede realizar sobre este trámite (nivel QUIÉN;
# el frontend combina esto con el estado del documento). Fuente: matriz
# ActionPermission (rol de sistema O cargo en el área del documento).
json.permitted_actions DocumentPolicy.new(current_user, document).permitted_actions

json.document_type do
  json.extract! document.document_type, :id, :name, :code, :description
end

if document.area
  json.area do
    json.extract! document.area, :id, :name
  end
else
  json.area nil
end

json.created_by do
  json.extract! document.created_by, :id, :nombre, :apellido, :email
  json.full_name document.created_by.full_name
end

if document.current_assignee
  json.current_assignee do
    json.extract! document.current_assignee, :id, :nombre, :apellido
    json.full_name document.current_assignee.full_name
  end
else
  json.current_assignee nil
end

if (assignment = document.active_assignment)
  json.current_assignment do
    json.extract! assignment, :id, :task_type, :status, :assigned_at
    json.assignee do
      json.extract! assignment.assignee, :id, :nombre, :apellido
      json.full_name assignment.assignee.full_name
    end
  end
else
  json.current_assignment nil
end

# Use the already-loaded association and sort in memory to avoid N+1
json.document_flows document.document_flows.sort_by(&:performed_at) do |flow|
  json.extract! flow, :id, :action, :task_type, :from_status, :to_status, :observations, :performed_at, :created_at

  json.performed_by do
    json.extract! flow.performed_by, :id, :nombre, :apellido
    json.full_name flow.performed_by.full_name
  end

  if flow.from_area
    json.from_area do
      json.extract! flow.from_area, :id, :name
    end
  else
    json.from_area nil
  end

  if flow.to_area
    json.to_area do
      json.extract! flow.to_area, :id, :name
    end
  else
    json.to_area nil
  end
end

json.attachments_urls document.attachments.map { |a|
  {
    id: a.id,
    filename: a.filename.to_s,
    content_type: a.content_type,
    byte_size: a.byte_size,
    url: Rails.application.routes.url_helpers.rails_blob_url(a, only_path: true)
  }
}

# Pre-signed archivos linked from the file repository
json.archivos document.archivos do |archivo|
  json.extract! archivo, :id, :nombre, :estado, :firmado_at
  json.document_type_name archivo.document_type.name
  json.uploader_name      archivo.uploader.full_name
  if archivo.file.attached?
    json.file do
      json.filename     archivo.file.filename.to_s
      json.content_type archivo.file.content_type
      json.byte_size    archivo.file.byte_size
      json.url          Rails.application.routes.url_helpers.rails_blob_url(archivo.file, only_path: true)
    end
  else
    json.file nil
  end
end

