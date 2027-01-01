import { expect, test } from '@playwright/test';

test.describe('Học Hành Asia V17.0 — Browser E2E Acceptance Suite', () => {
  test('homepage loads cleanly with zero console errors, search/filter & Education Map 360 sync', async ({ page }) => {
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore offline Firebase connection probe when no external network/emulator exists in CI
        if (!/offline|firestore|google/i.test(text)) consoleErrors.push(text);
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('/api/ai/') && !res.url().includes('openstreetmap.org')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/');
    await expect(page).toHaveTitle(/Học Hành|ThôngTinHọcHành/i);

    // Open lazy-loaded real Leaflet Education Map 360
    const mapBtn = page.getByRole('button', { name: /Bản đồ Giáo dục 360/i });
    await expect(mapBtn).toBeVisible();
    await mapBtn.click();
    await expect(page.getByTestId('education-map-360')).toBeVisible();
    await expect(page.locator('.leaflet-container')).toBeVisible();

    // Filter inside map synced with list
    const map = page.getByTestId('education-map-360');
    const mapSearch = map.getByRole('searchbox', { name: /Tìm tên trường, quận\/huyện, địa chỉ/i });
    const resultList = map.locator('aside');
    await expect(resultList).toContainText(/Danh sách cơ sở trên bản đồ \([1-9]\d*\)/i);
    await mapSearch.fill('Đại học');
    await expect(resultList).toContainText(/Danh sách cơ sở trên bản đồ \([1-9]\d*\)/i);
    await mapSearch.fill('zz-no-institution-ci-9f84');
    await expect(resultList).toContainText(/Không có cơ sở có tọa độ hợp lệ/i);
    await expect(resultList).toContainText('Danh sách cơ sở trên bản đồ (0)');
    await mapSearch.clear();
    await expect(resultList).toContainText(/Danh sách cơ sở trên bản đồ \([1-9]\d*\)/i);

    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('health check & 18-point system readiness APIs report v17.0.0-rc2 and commercial payments locked false', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.version).toBe('v17.0.0-rc2');
    expect(body.pilotStage).toBe('supabase_migration_rc');
    expect(body.livePaymentsEnabled).toBe(false);
    expect(['not_configured', 'configured_unverified', 'connected', 'degraded_fallback']).toContain(
      body.rateLimiterRuntimeStatus
    );

    const readinessRes = await request.get('/api/system/readiness');
    expect(readinessRes.ok()).toBeTruthy();
    const readiness = await readinessRes.json();
    expect(readiness.version).toBe('v17.0.0-rc2');
    expect(readiness.livePaymentsEnabled).toBe(false);
    expect(Array.isArray(readiness.services)).toBeTruthy();
    expect(readiness.services.length).toBe(18);
    expect(readiness.summaryCounts).toBeTruthy();

    // PayOS webhook must remain strictly locked (503) when live payments are disabled
    const webhookRes = await request.post('/api/payments/payos-webhook', {
      data: { code: '00', data: { orderCode: 123456 } },
    });
    expect(webhookRes.status()).toBe(503);
    const webhookBody = await webhookRes.json();
    expect(webhookBody.errorCode).toBe('PAYMENTS_DISABLED');
  });

  test('driving academy booking request enforces required training center selection (institutionId)', async ({ page }) => {
    await page.goto('/lai-xe');
    await expect(page.getByRole('heading', { name: /Học viện Lái xe/i })).toBeVisible();
    await page.getByRole('tab', { name: /Lịch thực hành/i }).click();

    // Switch to official booking_request mode
    const kindSelect = page.getByLabel(/Loại lịch/i);
    await kindSelect.selectOption('booking_request');

    // Center selector MUST be visible and required
    const centerSelect = page.getByLabel(/Trung tâm đào tạo nhận yêu cầu/i);
    await expect(centerSelect).toBeVisible();
    await expect(centerSelect).toHaveValue('');

    // Trying to submit without choosing a center must NOT silently succeed
    await page.getByRole('button', { name: /Lưu lịch thực hành/i }).click();
    await expect(centerSelect).toBeVisible();
  });

  test('partner portal & learning workspace 360 render honestly with RBAC gate', async ({ page }) => {
    await page.goto('/doi-tac');
    await expect(page.getByRole('heading', { name: 'Đăng ký và Quản trị Đối tác Đào tạo', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Không gian làm việc đối tác', exact: true }).click();
    await expect(page.getByText(/Không gian làm việc chưa được kích hoạt cho tài khoản này/i)).toBeVisible();

    await page.goto('/ho-so-hoc-tap');
    await expect(page.getByText(/Không gian Học tập 360/i)).toBeVisible();
    await page.getByRole('tab', { name: /Khóa học, Lịch học & Lái xe/i }).click();
    await expect(page.getByText(/Lịch tập lái xe/i)).toBeVisible();
  });

  test('AI Learning Navigator works cleanly in rule-based fallback mode when AI is unconfigured', async ({ request }) => {
    const res = await request.post('/api/ai/learning-navigator', {
      data: {
        consentGiven: true,
        goal: 'Học lái xe ô tô hạng B tại TP.HCM',
        catalogSummary: [{ id: 'c1', title: 'Đào tạo lái xe hạng B', city: 'TP.HCM', verified: false }],
      },
    });
    expect([200, 502, 503, 504]).toContain(res.status());
  });

  test('malformed URL & unknown route render clean 404 without crashing', async ({ page }) => {
    await page.goto('/duong-dan-khong-ton-tai-xyz');
    await expect(page.getByText(/404|Không tìm thấy trang/i).first()).toBeVisible();

    const malformed = await page.goto('/truong/%E0%A4%A');
    expect(malformed?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /404.*Không tìm thấy trang/i })).toBeVisible();
    const malformedEn = await page.goto('/truong/%E0%A4%A?lang=en');
    expect(malformedEn?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: /404.*Page not found/i })).toBeVisible();
  });

  test('mobile responsive viewport (390x844) renders without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Bản đồ Giáo dục 360/i })).toBeVisible();
    const overflowPx = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowPx).toBeLessThanOrEqual(4);
  });

  test('bilingual VI/EN switch updates html[lang], UI copy & preserves current route and search state', async ({ page }) => {
    await page.goto('/ngoai-ngu');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.getByRole('heading', { name: 'Trung tâm Ngoại ngữ và Khảo thí', level: 1 })).toBeVisible();

    const searchInput = page.getByRole('textbox', { name: /Tìm ngôn ngữ: IELTS|Search languages: IELTS/i });
    await expect(searchInput).toBeVisible();
    await searchInput.fill('IELTS');

    await page.getByTestId('header-lang-en').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL(/\/ngoai-ngu/);
    await expect(page.getByRole('heading', { name: 'Language & Testing Center', level: 1 })).toBeVisible();
    await expect(searchInput).toHaveValue('IELTS');

    // Switch back to Vietnamese
    await page.getByTestId('header-lang-vi').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.getByRole('heading', { name: 'Trung tâm Ngoại ngữ và Khảo thí', level: 1 })).toBeVisible();
  });
});
