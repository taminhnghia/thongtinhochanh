# Security Test Report — Học Hành Asia (`v9.0.0-rc1`)

## 1. Các bản vá bảo mật đã thực hiện trong V8.1
| Khu vực | Cải tiến đã áp dụng |
| --- | --- |
| `firestore.rules` (`resourceLocks`) | Bổ sung kiểm tra `lockId == lockId`, `institutionId`/`resourceType`/`resourceId`/`date` bắt buộc khi tạo và **bất biến (immutable)** khi cập nhật; chặn đổi phạm vi khóa đã `released`. |
| `firestore.rules` (`requestPrivateContacts`) | Ép kiểu boolean cho `contactConsentShared` cả khi `create` lẫn `update`. |
| `firestore.rules` (`educationOpportunities`) | Yêu cầu `title` hợp lệ và **chặn `school_manager` tự đặt `verificationStatus == 'verified'`** (chỉ `super_admin`/`editor` duyệt). |
| `src/services/connectedMarketplaceService.ts` | Thêm `updatePrivateContactConsentRepo()` để chủ RFQ cấp hoặc thu hồi toàn bộ quyền chia sẻ liên hệ; loại bỏ silent fallback từ Connected sang Sandbox khi lỗi đọc Firestore; gắn `requestId` & `errorCode`. |
| `api/health.ts` & `server.ts` | Health check `/api/health` không lộ secret/API key/PII; gắn header `X-Request-Id`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Robots-Tag: noindex, nofollow`. |
| `.github/workflows/ci.yml` | Cấu hình Java 21 + Node 22 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true` chạy `npm run test:rules`. |

## 2. Kết quả kiểm thử đã chạy
- `npx eslint firestore.rules`: **PASS (exit 0)** — *(Lưu ý: ESLint chỉ kiểm tra cú pháp/lint tĩnh, **không thay thế** kiểm thử trên Firestore Emulator.)*
- `npm test`: **28/28 pass** (gồm test `/api/health` không lộ `GEMINI_API_KEY`/`apiKey`, test 8 cờ thương mại khóa `false`, test interval overlap & expiration giờ VN).
- `curl http://127.0.0.1:3000/api/health`: `200 OK`, không lộ secret, có đủ security headers.

## 3. Ma trận kiểm thử Firestore Rules (`firestore.rules.test.ts`)
Đã viết kiểm thử cho đầy đủ các kịch bản:
- Cross-user access & cross-tenant access (`registrations`, `educationBookings`, `learningWalletItems`, `educationProposals`).
- Role escalation (`userRoles/learner-1` → `super_admin`).
- Partner impersonation (`partnerId` khác trường quản lý).
- Unauthorized verification (`courses`, `partnerApplications`, `educationOpportunities`).
- Unauthorized booking updates (học viên tự chuyển `confirmed`).
- Private contact exposure & consent revoke (`requestPrivateContacts`).
- Child profile privacy (`childProfiles`, `applicationShares` revoke).
- Commercial feature flag manipulation (`featureFlags`, `partnerSubscriptions.billingActive`).
- Resource lock immutability & collision (`resourceLocks`).

> **Trạng thái thực thi Emulator:** **BLOCKED (`NO_JAVA`)** — container thiếu Java 21 nên chưa chạy được `npm run test:rules`. Cần chạy trên GitHub Actions CI hoặc máy trạm có Java 21 trước khi chuyển sang Pilot/Production.
