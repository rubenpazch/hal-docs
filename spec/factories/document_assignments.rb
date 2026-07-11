FactoryBot.define do
  factory :document_assignment do
    task_type { "para_atencion" }
    status { :pendiente }
    assigned_at { Time.current }

    association :document
    association :assignee, factory: :user
    association :area

    trait :completado do
      status { :completado }
    end
  end
end
