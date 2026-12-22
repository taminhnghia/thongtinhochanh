# Test Plan & Verification Matrix (`v6.0.0-rc1`)

## 1. Unit Tests (`npm test` → `tests/catalogAndGuards.test.ts`)
Kết quả chạy thực tế: **22 / 22 PASS** (0 fail, 0 skipped, `1453.68 ms`).

| # | Tên kiểm thử | Kết quả |
| ---: | --- | --- |
| 1 | Hierarchy counting (1 school / 2 branches / 1 program / 2 open cohorts / 3 classes) | PASS |
| 2 | Excludes draft/demo/duplicate/deleted/hidden; `[openAt, closeAt)` in `Asia/Ho_Chi_Minh` | PASS |
| 3 | 81 approved + 2 drafts → strictly 81; accent-insensitive search finds #81 | PASS |
| 4 | Zero-denominator rates, unconfirmed tuition, quota & outcomes never fabricate numbers | PASS |
| 5 | Account switching epoch discards stale async responses | PASS |
| 6 | Double-click idempotency guard | PASS |
| 7 | Atomic last-seat transition & single cancel restore | PASS |
| 8 | Shareable URLs, legacy hash compatibility & filter serialization | PASS |
| 9 | Location radius filter excludes online & out-of-range courses | PASS |
| 10 | v4.1.1 create-first registration & ambiguous retry safety | PASS |
| 11 | v4.1.1 strict approval & recruitment window rules | PASS |
| 12 | v4.1.1 0 courses with existing institutions = 0; 2001 courses & 1001 institutions no truncation | PASS |
| 13 | v4.1.1 UID-scoped storage isolates Account A/B & ignores guest | PASS |
| 14 | v4.1.1 editorial `INITIAL_COURSES` honesty check (no `mostViewed` / implicit approvals) | PASS |
| 15 | v5.0 A.1 parity `matchesCatalogFilter` & official (0) vs reference (229) | PASS |
| 16 | v5.0 A.3 skewed device clock vs server clock & `gdtx`/`so-cap` levels | PASS |
| 17 | v5.0 B family profiles: 2 parents, multiple children, selective share & revoke | PASS |
| 18 | v5.0 A.3/A.4/B waitlist vs hold, content-bound idempotency, extended RBAC, re-approval | PASS |
| 19 | v5.0 C partner entitlements, sandbox switch, sponsored separation, search sanitizer, dry-run | PASS |
| 20 | v6.0 ecosystem taxonomy `HH01–HH16`, 10 intents, driving/vocational/professional/cert metadata | PASS |
| 21 | v6.0 clean SEO paths & legacy hash compatibility for all academies | PASS |
| 22 | v6.0 monetization flags locked OFF in Vercel sandbox & adapters require consent | PASS |

## 2. Static Checks & Build
| Kiểm tra | Lệnh | Kết quả |
| --- | --- | --- |
| TypeScript | `npm run lint` (`tsc --noEmit`) | PASS (0 errors) |
| Firestore Rules Syntax | `npx eslint firestore.rules` | PASS (exit 0) |
| Production Build | `npm run build` (`vite build`) | PASS (`2.72s`) |
| Google Search Console meta | `grep -c QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c index.html` | PASS (`1`) |

## 3. Live Dev Server Smoke Tests (`http://127.0.0.1:3000`)
| Endpoint | Kịch bản | Kết quả |
| --- | --- | --- |
| `GET /api/v6/taxonomy` | Lấy taxonomy `HH01–HH16` + flags | HTTP `200` (`v6.0.0-rc1`, `livePaymentsEnabled: false`) |
| `POST /api/ai/learning-navigator` | Thiếu `consentGiven` | HTTP `400` |
| `POST /api/ai/learning-navigator` | Có `consentGiven: true` + `catalogSummary` | HTTP `200` JSON lộ trình Gemini grounded (`verified: false`) |
| `GET /api/catalog/time` | Lấy giờ máy chủ `Asia/Ho_Chi_Minh` | HTTP `200` |
| `GET /api/nonexistent` | Route không tồn tại | HTTP `404` JSON |
| `GET /sitemap.xml` | Chứa 5 route V6.0 mới | PASS (`/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`) |

## 4. Emulator & Production Tests (Chưa chạy được trong sandbox)
| Kiểm tra | Trạng thái | Lý do |
| --- | --- | --- |
| `npm run test:rules` (Firestore Emulator 16+ case thực) | `BLOCKED (NO_JAVA)` | Container thiếu Java 21 |
| Git branch / commit `v6.0` | `BLOCKED (NO_GIT)` | Workspace không có `.git` |
| Live Firebase production reconciliation | `PENDING` | Không tự động đọc/ghi/deploy lên production |
