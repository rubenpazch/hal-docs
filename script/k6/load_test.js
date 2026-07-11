// k6 load/stress test for hal-docs — targets the busiest day-to-day endpoints.
//
// Prerequisites:
//   brew install k6            # https://k6.io
//   Rails API running (default http://localhost:3000)
//   A seeded user whose credentials are passed via env vars.
//
// Run (smoke → load → stress by ramping VUs):
//   k6 run \
//     -e BASE_URL=http://localhost:3000 \
//     -e EMAIL=admin@example.com \
//     -e PASSWORD=password123 \
//     script/k6/load_test.js
//
// Override the profile:
//   k6 run -e STAGE=smoke  ...   # 1 VU, quick sanity
//   k6 run -e STAGE=load   ...   # steady 20 VUs
//   k6 run -e STAGE=stress ...   # ramp to 100 VUs

import http from 'k6/http'
import { check, sleep, group } from 'k6'
import { Trend } from 'k6/metrics'

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000'
const EMAIL = __ENV.EMAIL || 'admin@example.com'
const PASSWORD = __ENV.PASSWORD || 'password123'
const STAGE = __ENV.STAGE || 'load'

const loginTrend = new Trend('login_duration', true)
const listTrend = new Trend('documents_list_duration', true)

const PROFILES = {
  smoke: { vus: 1, duration: '30s' },
  load: {
    stages: [
      { duration: '30s', target: 20 },
      { duration: '1m', target: 20 },
      { duration: '30s', target: 0 },
    ],
  },
  stress: {
    stages: [
      { duration: '1m', target: 50 },
      { duration: '2m', target: 100 },
      { duration: '1m', target: 0 },
    ],
  },
}

export const options = {
  ...PROFILES[STAGE],
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% errors
    http_req_duration: ['p(95)<800'], // 95% under 800ms
    documents_list_duration: ['p(95)<600'],
  },
}

function login() {
  const res = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ user: { email: EMAIL, password: PASSWORD } }),
    { headers: { 'Content-Type': 'application/json' } },
  )
  loginTrend.add(res.timings.duration)
  check(res, { 'login 200/201': (r) => r.status === 200 || r.status === 201 })
  // Devise-JWT returns the token in the Authorization response header.
  return res.headers['Authorization'] || `Bearer ${res.json('token') || ''}`
}

export function setup() {
  return { token: login() }
}

export default function (data) {
  const authHeaders = {
    headers: { Authorization: data.token, 'Content-Type': 'application/json' },
  }

  group('documents list (bandeja index)', () => {
    const res = http.get(`${BASE_URL}/api/v1/documents?per_page=15`, authHeaders)
    listTrend.add(res.timings.duration)
    check(res, { 'documents 200': (r) => r.status === 200 })
  })

  group('my tray', () => {
    const res = http.get(`${BASE_URL}/api/v1/documents/bandeja?tab=asignados`, authHeaders)
    check(res, { 'bandeja 200': (r) => r.status === 200 })
  })

  group('document search', () => {
    const res = http.get(
      `${BASE_URL}/api/v1/documents?q[subject_or_sender_or_recipient_or_document_number_cont]=of`,
      authHeaders,
    )
    check(res, { 'search 200': (r) => r.status === 200 })
  })

  group('public tracking (no auth)', () => {
    const res = http.get(`${BASE_URL}/api/v1/mesa_virtual/track?tracking_number=VT-2026-0000001`)
    check(res, { 'track responds': (r) => r.status === 200 || r.status === 404 })
  })

  sleep(1)
}
