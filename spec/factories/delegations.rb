FactoryBot.define do
  factory :delegation do
    starts_at { 1.day.ago }
    ends_at   { 1.day.from_now }
    can_sign  { false }
    reason    { "Vacaciones" }

    association :titular,   factory: :user
    association :encargado, factory: :user

    trait :with_sign do
      can_sign { true }
    end

    trait :expired do
      starts_at { 10.days.ago }
      ends_at   { 5.days.ago }
    end

    trait :future do
      starts_at { 5.days.from_now }
      ends_at   { 10.days.from_now }
    end
  end
end
