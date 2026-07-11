require "rails_helper"

# N+1 guard specs — these fail if an endpoint starts issuing queries that scale
# with the number of rows rendered (the classic N+1 symptom). They rely on the
# custom `count_queries` helper in spec/support/query_count.rb.
RSpec.describe "N+1 guards", type: :request do
  let(:admin)    { create(:user, :admin) }
  let(:area)     { create(:area) }
  let(:doc_type) { create(:document_type) }
  let(:headers)  { auth_headers_for(admin) }

  def seed_documents(count)
    create_list(:document, count, document_type: doc_type, area: area, created_by: admin).each do |doc|
      # A couple of flows each so the nested include is exercised.
      create(:document_flow, document: doc, performed_by: admin, action: "avance",
             from_status: "registrado", to_status: "en_proceso")
    end
  end

  describe "GET /api/v1/documents" do
    it "issues a roughly constant number of queries regardless of row count" do
      seed_documents(2)
      baseline = count_queries { get "/api/v1/documents", headers: headers }

      seed_documents(6) # now 8 documents on the first page
      scaled = count_queries { get "/api/v1/documents", headers: headers }

      # With correct eager-loading the query count stays flat. A small tolerance
      # absorbs pagination/count-query variance; a true N+1 would add ~1 query
      # per extra document (and per flow), blowing well past this.
      expect(scaled).to be <= (baseline + 3)
    end
  end

  describe "GET /api/v1/documents/:id" do
    it "does not N+1 across a document's flows" do
      doc = create(:document, document_type: doc_type, area: area, created_by: admin)
      3.times do
        create(:document_flow, document: doc, performed_by: admin, action: "avance",
               from_status: "registrado", to_status: "en_proceso")
      end

      expect { get "/api/v1/documents/#{doc.id}", headers: headers }
        .to issue_no_more_queries_than(15)
    end
  end
end
