const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Usage: node autofill.js [scope]
// scope: full_house (default) | units

const SCOPE = process.argv[2] || 'full_house';
const BASE = process.env.BASE_URL || 'http://localhost:5173';

// Login credentials (can be overridden by env or CLI if needed)
const LOGIN_EMAIL = process.env.LOGIN_EMAIL || 'landlord2@yopmail.com';
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD || 'Test@123';

async function fillFullHouse(page, imageFiles = []) {
  try {
    if (page.isClosed()) throw new Error('Page is closed before fillFullHouse');
    console.log('Filling full-house form...');
    await page.fill('#title', 'Cozy 2BHK for Rent - Automated');
    await page.fill('#description', 'Test property auto-filled from script');
    // Attach images if available: display-image-upload (single) and image-upload (multiple)
    if (imageFiles && imageFiles.length) {
      try {
        const display = imageFiles[0];
        if (display) {
          const input = await page.$('#display-image-upload');
          if (input) await input.setInputFiles(display);
        }
        const additional = imageFiles.slice(1);
        if (additional.length) {
          const imgInput = await page.$('#image-upload');
          if (imgInput) await imgInput.setInputFiles(additional.map(f => ({ name: path.basename(f), mimeType: 'image/jpeg', buffer: fs.readFileSync(f) })));
        }
      } catch (e) { console.warn('Failed to attach images to full house form', e?.message || e); }
    }
  // Select rental scope full_house via visible text in select (component is custom, use click)
    await selectByOption(page, 'Rental Scope', 'Full House').catch(()=>{});
  // Price, bedrooms, bathrooms, area
  await page.fill('#price', '25000');
  // bedrooms select: use select content items
    await selectByOption(page, 'Bedrooms', '2').catch(()=>{});
    await selectByOption(page, 'Bathrooms', '1').catch(()=>{});
    await page.fill('#area', '850');
  // Location
  await page.fill('#city', 'Kathmandu');
  await page.fill('#state', 'Bagmati');
  await page.fill('#zipCode', '44600');
  await page.fill('#country', 'Nepal');
  await page.fill('#address', 'Automated test address');
  // Utilities
    await page.fill('#waterPrice', '20');
    await page.fill('#electricityPrice', '8');
  } catch (err) {
    console.error('Error while filling full-house form:', err?.message || err);
    try { await saveDebugArtifacts(page, 'fillFullHouse-error'); } catch (e) {}
    throw err;
  }
}

// Scrape image URLs by opening the page in a browser page and extracting <img> src attributes
async function scrapeImageUrlsWithPage(context, pageUrl, max = 6) {
  const page = await context.newPage();
  try {
    await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });
    // Collect img srcs and data-srcs
    let srcs = await page.$$eval('img', imgs => imgs.map(i => i.getAttribute('src') || i.getAttribute('data-src') || '').filter(Boolean));
    // Normalize and filter
    srcs = Array.from(new Set(srcs))
      .map(s => {
        try { return new URL(s, pageUrl).toString(); } catch { return null; }
      })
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
async function downloadImages(requestContext, urls, destDir) {
  try {
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
    // Clean existing files in destDir to avoid stale non-image files
    try {
      const existing = fs.readdirSync(destDir);
      for (const f of existing) {
        try { fs.unlinkSync(path.join(destDir, f)); } catch(e) {}
      }
    } catch (e) {}
    const files = [];
    let i = 0;
    for (const url of urls) {
      try {
        const r = await requestContext.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!r.ok()) continue;
        const ct = (r.headers()['content-type'] || '').toLowerCase();
        if (!ct.startsWith('image/')) { console.warn('Skipped non-image URL:', url, ct); continue; }
        const buffer = await r.body();
        // Derive extension from content-type
        let ext = '.jpg';
        if (ct.includes('jpeg')) ext = '.jpg';
        else if (ct.includes('png')) ext = '.png';
        else if (ct.includes('webp')) ext = '.webp';
        else if (ct.includes('gif')) ext = '.gif';
        else {
          const fromPath = path.extname(new URL(url).pathname).split('?')[0];
          if (fromPath) ext = fromPath;
        }
        const filePath = path.join(destDir, `img-${Date.now()}-${i}${ext}`);
        fs.writeFileSync(filePath, Buffer.from(buffer));
        files.push(filePath);
        i += 1;
      } catch (e) {
        console.warn('Failed to download', url, e?.message || e);
      }
    }
    return files;
  } catch (e) {
    console.error('downloadImages failed', e?.message || e);
    return [];
  }
}

// Helper: open a custom Select component by its label text. It attempts a few strategies
async function openSelect(page, labelText) {
  // Strategy 1: Find label element and click the next element that looks like a trigger
  const label = await page.$(`text=/${labelText}/i`);
  if (label) {
    // Try sibling/select trigger
    const parent = await label.evaluateHandle((el) => el.closest('div'));
    if (parent) {
      try {
        const trigger = await parent.$('button, [role="button"], [data-state]');
        if (trigger) {
          await trigger.click();
          return;
        }
      } catch (e) {}
    }
  }

  // Strategy 2: click a visible SelectTrigger by aria role or common classes
  try {
    const trigger = await page.$('button[role="combobox"], [data-toggle="select"]');
    if (trigger) { await trigger.click(); return; }
  } catch (e) {}

  // Strategy 3: fallback to clicking the label text (some libraries make label clickable)
  try { await page.click(`text=${labelText}`); return; } catch(e) {}

  // If none matched, do nothing
}

// Helper: open select by label and choose an option by visible text
async function selectByOption(page, labelText, optionText, opts = { timeout: 5000 }) {
  console.log(`Selecting option '${optionText}' for '${labelText}'`);
  // Open the select trigger
  await openSelect(page, labelText);

  // Wait for option to appear in the DOM and click it
  try {
    await page.waitForSelector(`text=${optionText}`, { timeout: opts.timeout });
    const option = page.locator(`text=${optionText}`).first();
    await option.click({ timeout: opts.timeout });
    console.log(`Clicked option '${optionText}'`);
    // small delay for UI to settle
    await page.waitForTimeout(300);
  } catch (e) {
    console.warn(`Failed to select option '${optionText}' for '${labelText}':`, e?.message || e);
    // Try a fallback: click by role option
    try {
      const opt2 = page.locator(`role=option[name="${optionText}"]`).first();
      await opt2.click({ timeout: 2000 });
      console.log(`Clicked option via role '${optionText}'`);
    } catch (e2) {
      console.error(`Fallback also failed for option '${optionText}'`);
      throw e2;
    }
  }
}

async function fillUnits(page, imageFiles = []) {
  try {
    if (page.isClosed()) throw new Error('Page is closed before fillUnits');
    console.log('Filling units form...');
    await page.fill('#title', 'Apartment Building - Automated Units');
    await page.fill('#description', 'Auto-filled units test');
  // Choose Units scope
  await selectByOption(page, 'Rental Scope', 'Units').catch(()=>{});
  // Add a floor
  await page.click('button:has-text("Add Floor")');
  // Wait for floor inputs
  await page.waitForSelector('input[id^="floor-"]');
  // Fill first floor number
  await page.fill('input[id^="floor-"]', '1');
  // Add a unit
  await page.click('button:has-text("Add Unit")');
  await page.waitForSelector('input[id^="unitLabel-"]');
  // Fill unit details
  await page.fill('input[id^="unitLabel-"]', 'Unit A');
  await page.fill('input[id^="unitBedrooms-"]', '2');
  await page.fill('input[id^="unitBathrooms-"]', '1');
  await page.fill('input[id^="unitArea-"]', '650');
  await page.fill('input[id^="unitRent-"]', '12000');
  await page.fill('input[id^="unitDeposit-"]', '24000');
  // Location
  await page.fill('#city', 'Kathmandu');
  await page.fill('#state', 'Bagmati');
  await page.fill('#zipCode', '44600');
  await page.fill('#country', 'Nepal');
    await page.fill('#address', 'Automated units address');
    // Attach images to display/additional and first unit if available
    if (imageFiles && imageFiles.length) {
      try {
        const display = imageFiles[0];
        if (display) {
          const input = await page.$('#display-image-upload');
          if (input) await input.setInputFiles(display);
        }
        const additional = imageFiles.slice(1);
        if (additional.length) {
          const imgInput = await page.$('#image-upload');
          if (imgInput) await imgInput.setInputFiles(additional.map(f => ({ name: path.basename(f), mimeType: 'image/jpeg', buffer: fs.readFileSync(f) })));
        }
        // For unit photos, try clicking choose photos for first unit and set input
        const unitPhotoInput = await page.$('input[id^="unit-photo-upload-"]');
        if (unitPhotoInput) {
          await unitPhotoInput.setInputFiles(imageFiles.map(f => ({ name: path.basename(f), mimeType: 'image/jpeg', buffer: fs.readFileSync(f) })));
        }
      } catch (e) { console.warn('Failed to attach images to units form', e?.message || e); }
    }
  } catch (err) {
    console.error('Error while filling units form:', err?.message || err);
    try { await saveDebugArtifacts(page, 'fillUnits-error'); } catch (e) {}
    throw err;
  }
}

async function saveDebugArtifacts(page, namePrefix) {
  try {
    const now = Date.now();
    const screenshot = `${namePrefix}-${now}.png`;
    const htmlFile = `${namePrefix}-${now}.html`;
    if (!page.isClosed()) {
      await page.screenshot({ path: screenshot, fullPage: true }).catch(()=>{});
      const html = await page.content().catch(()=>'<no-html>');
      require('fs').writeFileSync(htmlFile, html, 'utf8');
      console.error(`Saved debug artifacts: ${screenshot}, ${htmlFile}`);
    } else {
      console.error('Cannot save artifacts, page is closed');
    }
  } catch (e) {
    console.error('Failed to save debug artifacts:', e);
  }
}

async function run() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  // Prefer direct API login (bypasses UI/CORS). Use API_BASE env or default to local backend.
  const API_BASE = process.env.API_BASE || 'http://localhost:5087/api';
  let tokenFromApi = null;
  try {
    console.log(`Attempting API login at ${API_BASE}/auth/login`);
    const apiResp = await context.request.post(`${API_BASE}/auth/login`, {
      data: { email: LOGIN_EMAIL, password: LOGIN_PASSWORD }
    });
    if (apiResp.ok()) {
      const json = await apiResp.json().catch(() => null);
      console.log('API login response:', apiResp.status(), json);
      if (json && json.token) tokenFromApi = json.token;
    } else {
      const text = await apiResp.text().catch(() => '');
      console.warn('API login failed:', apiResp.status(), text);
    }
  } catch (e) {
    console.warn('API login attempt errored:', e && e.message ? e.message : e);
  }

  if (tokenFromApi) {
    // Set token directly into localStorage for the app and navigate
    await page.goto(`${BASE}`, { waitUntil: 'networkidle' });
    await page.evaluate((token) => localStorage.setItem('auth_token', token), tokenFromApi);
    // Let the app pick up auth state
    await page.reload({ waitUntil: 'networkidle' });
  } else {
    // Fallback to UI login attempt
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    // Fill login form
    await page.fill('#email', LOGIN_EMAIL);
    await page.fill('#password', LOGIN_PASSWORD);
    // Click Sign In and wait for response or navigation
    const loginResponsePromise = page.waitForResponse(resp => resp.url().includes('/auth/login') && resp.request().method() === 'POST', { timeout: 10000 }).catch(() => null);
    await page.click('button:has-text("Sign In")');
    const loginResp = await loginResponsePromise;
    if (loginResp) {
      let body = {};
      try {
        body = await loginResp.json();
      } catch (e) {
        try { body = await loginResp.text(); } catch(e) { body = {}; }
      }
      console.log('Login response:', loginResp.status(), body);

      if (body && body.token) {
        await page.evaluate((token) => { localStorage.setItem('auth_token', token); }, body.token);
        await page.reload({ waitUntil: 'networkidle' });
      }
    } else {
      console.warn('No /auth/login network response detected within timeout (UI fallback).');
    }

    // If still not authenticated, capture debug artifacts
    const hasToken = await page.evaluate(() => !!localStorage.getItem('auth_token'));
    if (!hasToken) {
      const now = Date.now();
      const screenshotPath = `debug-login-failed-${now}.png`;
      const htmlPath = `debug-login-failed-${now}.html`;
      try {
        await page.screenshot({ path: screenshotPath, fullPage: true });
        const html = await page.content();
        const fs = require('fs');
        fs.writeFileSync(htmlPath, html, 'utf8');
        console.error(`Login appears to have failed. Saved screenshot to ${screenshotPath} and HTML to ${htmlPath}`);
      } catch (e) {
        console.error('Failed to save debug artifacts:', e);
      }
      // Continue anyway so script can still attempt to fill the add-property page (maybe auth not required for dev)
    }
  }

  // Navigate to add-property
  try {
    await page.goto(`${BASE}/dashboard/add-property`, { waitUntil: 'networkidle' });

    // Wait for form (longer timeout). If it fails, we'll retry once.
    await page.waitForSelector('#title', { timeout: 10000 });
  } catch (err) {
    console.warn('Initial navigation or selector wait failed, retrying...', err?.message || err);
    try {
      // Log current URL for debugging
      console.log('Current page URL:', page.url());
      // Try a direct navigation again
      await page.goto(`${BASE}/dashboard/add-property`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#title', { timeout: 15000 });
    } catch (err2) {
      console.error('Retry also failed. Saving debug artifacts.');
      try { await page.screenshot({ path: 'autofill-error.png', fullPage: true }); } catch (e) {}
      try { const html = await page.content(); require('fs').writeFileSync('autofill-error.html', html); } catch (e) {}
      // keep browser open for manual inspection, then exit
      console.error('Exiting due to navigation failure. Check autofill-error.png and autofill-error.html');
      return;
    }
  }

  // Because the app uses custom Select components, we'll set rental scope by calling the React select's change via DOM if possible
  // Add data-testid hooks where available - we'll fallback to clicking items by text

  // Scrape and download example images from the public site to attach
  const sampleSite = process.env.SAMPLE_SITE || 'https://www.realestateinnepal.com/category/for-rent/house-for-rent/';
  let downloadedFiles = [];
  try {
  const urls = await scrapeImageUrlsWithPage(context, sampleSite, 6);
    if (urls.length) {
      const tmp = path.join(__dirname, 'tmp-images');
      downloadedFiles = await downloadImages(context.request, urls, tmp);
      console.log('Downloaded images:', downloadedFiles);
    } else {
      console.log('No images scraped from sample site');
    }
  } catch (e) {
    console.warn('Image scrape/download failed:', e?.message || e);
  }

  if (SCOPE === 'units' || SCOPE === 'units') {
    await fillUnits(page, downloadedFiles);
  } else {
    await fillFullHouse(page, downloadedFiles);
  }

  // Submit form
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle' }).catch(()=>{}),
    page.click('button:has-text("List Property")')
  ]).catch(()=>{});

  console.log('Form fill attempted. Close browser to finish.');
  // leave browser open so user can verify
}

run().catch(err => { console.error(err); process.exit(1); });
