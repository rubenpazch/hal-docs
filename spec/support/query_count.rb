# Lightweight, dependency-free N+1 detector for specs.
#
# Usage:
#   queries = count_queries { get "/api/v1/documents", headers: headers }
#
#   # Assert an endpoint does not issue queries proportional to the number of
#   # rows it renders (the tell-tale sign of an N+1):
#   expect { get "/api/v1/documents", headers: headers }
#     .to issue_no_more_queries_than(baseline).plus(2)
module QueryCount
  IGNORED = /\A\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|SET|SHOW|PRAGMA)/i

  # Counts real SQL statements executed while the block runs (schema/tx noise excluded).
  def count_queries
    count = 0
    counter = lambda do |_name, _start, _finish, _id, payload|
      next if payload[:name] == "SCHEMA" || payload[:cached]
      next if payload[:sql]&.match?(IGNORED)
      count += 1
    end
    ActiveSupport::Notifications.subscribed(counter, "sql.active_record") { yield }
    count
  end
end

# expect { ... }.to issue_no_more_queries_than(n)
# expect { ... }.to issue_no_more_queries_than(n).plus(tolerance)
RSpec::Matchers.define :issue_no_more_queries_than do |limit|
  supports_block_expectations

  chain(:plus) { |tolerance| @tolerance = tolerance }

  match do |block|
    @tolerance ||= 0
    helper = Object.new.extend(QueryCount)
    @actual_count = helper.count_queries(&block)
    @actual_count <= (limit + @tolerance)
  end

  failure_message do
    "expected the block to issue no more than #{limit + (@tolerance || 0)} queries, " \
      "but it issued #{@actual_count}"
  end
end

RSpec.configure do |config|
  config.include QueryCount
end
