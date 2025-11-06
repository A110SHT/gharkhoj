const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Usage: node autofill.js [scope]
// scope: full_house (default) | units
const SCOPE = process.argv[2] || 'full_house';
const BASE = process.env.BASE_URL || 'http://localhost:5174';
const API_BASE = process.env.API_BASE || 'http://localhost:5087/api';
// Add units configuration knobs
const UNITS_COUNT = Number(process.env.UNITS_COUNT || 10);
const UNITS_PER_FLOOR = Number(process.env.UNITS_PER_FLOOR || 2);
// Add property create count
const PROPERTY_COUNT = Number(process.env.PROPERTY_COUNT || 10);
// Login credentials (can be overridden by env or CLI if needed)
const LOGIN_EMAIL = process.env.LOGIN_EMAIL || 'agentdai@yopmail.com';
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD || 'Test@123';

// Attach and fill for Full House flow
async function fillFullHouse(page, imageFiles = [], iteration = 1) {
  if (page.isClosed()) throw new Error('Page is closed before fillFullHouse');
  console.log('Filling full-house form...');
  await page.fill('#title', `Automated Property #${iteration} - Cozy 2BHK`);
  await page.fill('#description', 'Test property auto-filled from script');

  // Images: display-image-upload (single) and image-upload (multiple)
  if (imageFiles?.length) {
    const display = imageFiles[0];
    if (display) {
      const input = await page.$('#display-image-upload');
      if (input) await input.setInputFiles(display);
    }
    const additional = imageFiles.slice(1);
    if (additional.length) {
      const imgInput = await page.$('#image-upload');
      if (imgInput) await imgInput.setInputFiles(additional);
    }
  }

  await selectByOption(page, 'Rental Scope', 'Full House').catch(()=>{});
  await page.fill('#price', '15000');
  await selectByOption(page, 'Bedrooms', '2').catch(()=>{});
  await selectByOption(page, 'Bathrooms', '1').catch(()=>{});
  await page.fill('#area', '850');
  await page.fill('#city', 'Kathmandu');
  await page.fill('#state', 'Bagmati');
  await page.fill('#zipCode', '44600');
  await page.fill('#country', 'Nepal');
  await page.fill('#address', 'Automated test address');
  await page.fill('#waterPrice', '20');
  await page.fill('#electricityPrice', '14');
}

// Attach and fill for Units flow
async function fillUnits(page, imageFiles = [], iteration = 1) {
  if (page.isClosed()) throw new Error('Page is closed before fillUnits');
  console.log('Filling units form...');
  await page.fill('#title', `Automated Units Property #${iteration}`);
  await page.fill('#description', 'Auto-filled units test');
  await selectByOption(page, 'Rental Scope', 'Units').catch(()=>{});

  const totalUnits = UNITS_COUNT;
  const perFloor = Math.max(1, UNITS_PER_FLOOR);
  const floorsToAdd = Math.ceil(totalUnits / perFloor);
  let createdUnits = 0;

  for (let floorIndex = 0; floorIndex < floorsToAdd; floorIndex++) {
    await page.click('button:has-text("Add Floor")');
    await page.waitForSelector(`#floor-${floorIndex}`, { timeout: 5000 });
    await page.fill(`#floor-${floorIndex}`, String(floorIndex + 1));

    const unitsThisFloor = Math.min(perFloor, totalUnits - createdUnits);
    for (let unitIndex = 0; unitIndex < unitsThisFloor; unitIndex++) {
      // Click the "Add Unit" button inside the specific floor block
      await page.locator('button:has-text("Add Unit")').nth(floorIndex).click();
      await page.waitForSelector(`#unitLabel-${floorIndex}-${unitIndex}`, { timeout: 5000 });

      const unitLabel = `Unit ${floorIndex + 1}${String.fromCharCode(65 + unitIndex)}`;
      await page.fill(`#unitLabel-${floorIndex}-${unitIndex}`, unitLabel);
      await page.fill(`#unitBedrooms-${floorIndex}-${unitIndex}`, '2');
      await page.fill(`#unitBathrooms-${floorIndex}-${unitIndex}`, '1');
      await page.fill(`#unitArea-${floorIndex}-${unitIndex}`, '650');
      await page.fill(`#unitRent-${floorIndex}-${unitIndex}`, '12000');
      await page.fill(`#unitDeposit-${floorIndex}-${unitIndex}`, '24000');

      if (imageFiles?.length) {
        const unitPhotoInput = await page.$(`#unit-photo-upload-${floorIndex}-${unitIndex}`);
        if (unitPhotoInput) {
          await unitPhotoInput.setInputFiles(imageFiles.slice(0, Math.min(2, imageFiles.length)));
        }
      }

      createdUnits++;
    }
  }

  // Location and address details
  await page.fill('#city', 'Kathmandu');
  await page.fill('#state', 'Bagmati');
  await page.fill('#zipCode', '44600');
  await page.fill('#country', 'Nepal');
  await page.fill('#address', 'Automated units address');

  // Property-level images
  if (imageFiles?.length) {
    const display = imageFiles[0];
    if (display) {
      const input = await page.$('#display-image-upload');
      if (input) await input.setInputFiles(display);
    }
    const additional = imageFiles.slice(1);
    if (additional.length) {
      const imgInput = await page.$('#image-upload');
      if (imgInput) await imgInput.setInputFiles(additional);
    }
  }
}

// Helper: open a custom Select component by its label text
async function openSelect(page, labelText) {
  const label = await page.$(`text=/${labelText}/i`);
  if (label) {
    const parent = await label.evaluateHandle((el) => el.closest('div'));
    if (parent) {
      try {
        const trigger = await parent.$('button, [role="button"], [data-state]');
        if (trigger) { await trigger.click(); return; }
      } catch (e) {}
    }
  }
  try { const trigger = await page.$('button[role="combobox"], [data-toggle="select"]'); if (trigger) { await trigger.click(); return; } } catch (e) {}
  try { await page.click(`text=${labelText}`); return; } catch(e) {}
}

// Helper: open select by label and choose an option by visible text
async function selectByOption(page, labelText, optionText, opts = { timeout: 5000 }) {
  console.log(`Selecting option '${optionText}' for '${labelText}'`);
  await openSelect(page, labelText);
  try {
    await page.waitForSelector(`text=${optionText}`, { timeout: opts.timeout });
    await page.locator(`text=${optionText}`).first().click({ timeout: opts.timeout });
    await page.waitForTimeout(300);
  } catch (e) {
    try { await page.locator(`role=option[name="${optionText}"]`).first().click({ timeout: 2000 }); } catch (e2) { throw e2; }
  }
}

// Scrape image URLs by opening a page and extracting <img> srcs
async function scrapeImageUrlsWithPage(context, pageUrl, max = 6) {
  const page = await context.newPage();
  try {
    await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });
    let srcs = await page.$$eval('img', imgs => imgs.map(i => i.getAttribute('src') || i.getAttribute('data-src') || '').filter(Boolean));
    srcs = Array.from(new Set(srcs))
      .map(s => { try { return new URL(s, pageUrl).toString(); } catch { return null; } })
      .filter(u => u && (u.endsWith('.jpg') || u.endsWith('.jpeg') || u.endsWith('.png') || u.includes('upload') || u.includes('cdn')))
      .slice(0, max);
    return srcs;
  } catch (e) {
    console.warn('scrapeImageUrlsWithPage failed for', pageUrl, e?.message || e);
    return [];
  } finally {
    try { await page.close(); } catch(e) {}
  }
}

// Download image URLs to a directory and return local file paths
async function downloadImages(requestContext, urls, destDir, maxCount = 6) {
  try {
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    try { for (const f of fs.readdirSync(destDir)) { try { fs.unlinkSync(path.join(destDir, f)); } catch {} } } catch {}
    const files = [];
    for (const url of urls.slice(0, maxCount * 3)) {
      try {
        const r = await requestContext.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!r.ok()) continue;
        const ct = (r.headers()['content-type'] || '').toLowerCase();
        if (!ct.startsWith('image/')) continue;
        const buffer = await r.body();
        if (buffer.length > 4.5 * 1024 * 1024) { console.warn('[autofill] Skipping large image:', url, `${(buffer.length/1024/1024).toFixed(2)}MB`); continue; }
        const extFromType = ct.includes('jpeg') ? '.jpg' : ct.includes('png') ? '.png' : ct.includes('webp') ? '.webp' : ct.includes('gif') ? '.gif' : '';
        const extFromUrl = url.match(/\.(jpg|jpeg|png|gif|webp)(?:\?|#|$)/i)?.[0] || '';
        const ext = extFromUrl || extFromType || '.jpg';
        const name = `img_${Date.now()}_${Math.floor(Math.random()*10000)}${ext}`;
        const outPath = path.join(destDir, name);
        fs.writeFileSync(outPath, Buffer.from(buffer));
        files.push(outPath);
        if (files.length >= maxCount) break;
      } catch (e) {
        console.warn('[autofill] Failed downloading image', url, e);
      }
    }
    return files;
  } catch (e) { console.error('downloadImages failed', e?.message || e); return []; }
}

async function saveDebugArtifacts(page, namePrefix) {
  try {
    const now = Date.now();
    const screenshot = `${namePrefix}-${now}.png`;
    const htmlFile = `${namePrefix}-${now}.html`;
    if (!page.isClosed()) {
      await page.screenshot({ path: screenshot, fullPage: true }).catch(()=>{});
      const html = await page.content().catch(()=>'<no-html>');
      fs.writeFileSync(htmlFile, html, 'utf8');
      console.error(`Saved debug artifacts: ${screenshot}, ${htmlFile}`);
    }
  } catch (e) { console.error('Failed to save debug artifacts:', e); }
}

async function run() {
  const browser = await chromium.launch({ headless: process.env.HEADLESS === '1' || process.env.HEADLESS === 'true' });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Prefer direct API login
  let tokenFromApi = null;
  try {
    console.log(`Attempting API login at ${API_BASE}/auth/login`);
    const apiResp = await context.request.post(`${API_BASE}/auth/login`, { data: { email: LOGIN_EMAIL, password: LOGIN_PASSWORD } });
    if (apiResp.ok()) { const json = await apiResp.json().catch(() => null); if (json?.token) tokenFromApi = json.token; }
    else { console.warn('API login failed:', apiResp.status(), await apiResp.text().catch(()=>'')); }
  } catch (e) { console.warn('API login attempt errored:', e?.message || e); }

  if (tokenFromApi) {
    await page.goto(`${BASE}`, { waitUntil: 'networkidle' });
    await page.evaluate((token) => localStorage.setItem('auth_token', token), tokenFromApi);
    await page.reload({ waitUntil: 'networkidle' });
  } else {
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await page.fill('#email', LOGIN_EMAIL);
    await page.fill('#password', LOGIN_PASSWORD);
    const loginResponsePromise = page.waitForResponse(resp => resp.url().includes('/auth/login') && resp.request().method() === 'POST', { timeout: 10000 }).catch(() => null);
    await page.click('button:has-text("Sign In")');
    const loginResp = await loginResponsePromise;
    if (loginResp) { try { const body = await loginResp.json(); if (body?.token) { await page.evaluate((t) => localStorage.setItem('auth_token', t), body.token); await page.reload({ waitUntil: 'networkidle' }); } } catch {} }
    const hasToken = await page.evaluate(() => !!localStorage.getItem('auth_token'));
    if (!hasToken) { await saveDebugArtifacts(page, 'debug-login-failed'); }
  }

  // Navigate to add-property
  try {
    await page.goto(`${BASE}/dashboard/add-property`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#title', { timeout: 15000 });
  } catch (err) {
    console.warn('Navigation or selector wait failed, retrying...', err?.message || err);
    try { await page.goto(`${BASE}/dashboard/add-property`, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#title', { timeout: 15000 }); } catch (err2) { await saveDebugArtifacts(page, 'autofill-error'); return; }
  }

  // Scrape and download example images
  const sampleSite = process.env.SAMPLE_SITE || 'https://www.realestateinnepal.com/category/for-sale/apartment-for-sale/';
  let downloadedFiles = [];
  try {
    const urls = await scrapeImageUrlsWithPage(context, sampleSite, 6);
    if (urls.length) { const tmp = path.join(__dirname, 'tmp-images'); downloadedFiles = await downloadImages(context.request, urls, tmp); console.log('Downloaded images:', downloadedFiles); }
  } catch (e) { console.warn('Image scrape/download failed:', e?.message || e); }

  for (let i = 1; i <= PROPERTY_COUNT; i++) {
    try {
      await page.goto(`${BASE}/dashboard/add-property`, { waitUntil: 'networkidle' });
      await page.waitForSelector('#title', { timeout: 15000 });

      if (SCOPE === 'units') await fillUnits(page, downloadedFiles, i);
      else await fillFullHouse(page, downloadedFiles, i);

      const createReq = page.waitForResponse(resp => resp.url().includes('/properties') && resp.request().method() === 'POST', { timeout: 20000 }).catch(() => null);
      const uploadReq = page.waitForResponse(resp => resp.url().includes('/properties/') && resp.url().includes('/images') && resp.request().method() === 'POST', { timeout: 30000 }).catch(() => null);
      await page.click('button:has-text("List Property")');
      const createResp = await createReq;
      const uploadResp = await uploadReq;
      console.log(`[autofill ${i}/${PROPERTY_COUNT}] Create status:`, createResp ? createResp.status() : 'no-response');
      console.log(`[autofill ${i}/${PROPERTY_COUNT}] Images upload status:`, uploadResp ? uploadResp.status() : 'no-response');
      if (!uploadResp) { await saveDebugArtifacts(page, `autofill_upload_missing_${i}`); }
    } catch (err) {
      console.warn(`[autofill ${i}] Submission failed:`, err?.message || err);
      await saveDebugArtifacts(page, `autofill_error_${i}`);
    }
    await page.waitForTimeout(500);
  }

  console.log('Multi-property fill attempted. Close browser to finish.');
}

run().catch(err => { console.error(err); process.exit(1); });