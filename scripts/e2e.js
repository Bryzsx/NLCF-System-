/* End-to-end test for Phase 2: login → create request → sign → approve chain.
   Run: node scripts/e2e.js   (requires dev server on :3000) */
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";

function log(step, ok = true, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${step}${extra ? " — " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}

async function drawSignature(page) {
  // Retry: drawing must happen after React hydration attaches pointer handlers
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.waitForTimeout(800);
    const canvas = page.locator("canvas").first();
    await canvas.waitFor({ state: "visible", timeout: 15000 });
    await canvas.scrollIntoViewIfNeeded(); // mouse events must be inside the viewport
    await page.waitForTimeout(200);
    const box = await canvas.boundingBox();
    if (!box) throw new Error("canvas has no bounding box");
    const { x, y, width, height } = box;
    await page.mouse.move(x + width * 0.15, y + height * 0.6);
    await page.mouse.down();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      await page.mouse.move(
        x + width * (0.15 + t * 0.7),
        y + height * (0.6 - Math.sin(t * Math.PI * 2) * 0.25)
      );
    }
    await page.mouse.up();
    // "Clear" enables only once React registers the drawing
    const clearBtn = page.locator('button:has-text("Clear")').first();
    if (await clearBtn.isEnabled()) return;
    console.log(`  (draw attempt ${attempt + 1} not registered, retrying…)`);
  }
  throw new Error("could not draw signature after retries");
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);

  try {
    // ── 1. Login via dev form ──────────────────────────────
    await page.goto(`${BASE}/login`);
    await page.fill('input[name="email"]', "bryce@gmail.com");
    await page.fill('input[name="name"]', "Bryce Corvera");
    await page.click('button:has-text("Sign In")');
    await page.waitForURL("**/dashboard", { timeout: 30000 });
    log("dev login → /dashboard", page.url().includes("/dashboard"));

    // ── 2. New request form ────────────────────────────────
    await page.locator('aside a:has-text("New Request")').click();
    await page.waitForURL("**/requests/new");
    await page.fill('input[name="activity"]', "Test E2E Church Anniversary");
    await page.fill('input[name="ministry"]', "Multimedia Ministry - Test");
    await page.fill('input[name="dateFrom"]', "2026-10-24");
    await page.fill('input[name="venue"]', "San Vicente Old Barangay Hall");
    await page.click('button:has-text("+ Add item")');
    await page.fill('input[placeholder*="Instrument Cable"]', "HDMI Cable (test)");
    log("form filled");

    // ── 3. Submit ──────────────────────────────────────────
    await page.click('button:has-text("Create Request")');
    await page.waitForURL(/\/dashboard\/requests\/(?!new)[a-z0-9]+/);
    const detailUrl = page.url();
    await page.waitForSelector('text=Waiting for borrower signature');
    log("request created", true, detailUrl.replace(BASE, ""));

    // ── 4. Borrower draws signature ────────────────────────
    await page.waitForSelector('button:has-text("Sign Agreement")');
    await drawSignature(page);
    await page.click('button:has-text("Sign Agreement")');
    await page.waitForSelector('text=Music Leader review', { timeout: 20000 });
    log("borrower signed → Music Leader review");

    // ── 5. Music Leader approves ───────────────────────────
    await page.waitForSelector('button:has-text("Approve & Sign")');
    await drawSignature(page);
    await page.click('button:has-text("Approve & Sign")');
    await page.waitForSelector('text=Director review', { timeout: 20000 });
    log("music leader approved → Director review");

    // ── 6. Director approves ───────────────────────────────
    await page.waitForSelector('button:has-text("Approve & Sign")');
    await drawSignature(page);
    await page.click('button:has-text("Approve & Sign")');
    await page.waitForSelector('text=Approved — awaiting release', {
      timeout: 20000,
    });
    log("director approved → Approved — awaiting release");

    // ── 7. All three signatures displayed ──────────────────
    const sigs = await page.locator('img[alt^="Signature of"]').count();
    log("3 signatures shown", sigs === 3, `found ${sigs}`);

    // ── 8. Dashboard shows the request ─────────────────────
    await page.goto(`${BASE}/dashboard`);
    await page.waitForSelector('text=Test E2E Church Anniversary');
    await page.waitForSelector('text=Approved — awaiting release');
    log("dashboard lists request with status");

    // ── 9. Admin panel ─────────────────────────────────────
    await page.goto(`${BASE}/admin`);
    await page.waitForSelector('h1:has-text("Control Panel")');
    await page.waitForSelector('text=All caught up');
    await page.waitForSelector('#approvals:has-text("Test E2E Church Anniversary")', {
      state: "detached",
    });
    log("admin: approvals queue empty after full approval");
    await page.waitForSelector('#release:has-text("Test E2E Church Anniversary")');
    log("admin: approved request listed under Ready to release");

    const stats = await page.locator("text=Waiting for me").count();
    log("admin stats visible", stats > 0);

    // ── 10. Custodian releases equipment ────────────────────
    await page.goto(detailUrl);
    await page.waitForSelector('button:has-text("Confirm Release")');
    await page.fill('input[name="date"]', "2026-10-24");
    await page.fill('input[name="time"]', "16:00");
    await page.click('button:has-text("Confirm Release")');
    // Scope to #custody: the terms paragraph also contains "equipment released"
    await page.waitForSelector('#custody >> text=Equipment released', { timeout: 20000 });
    await page.waitForSelector('button:has-text("Confirm Release")', {
      state: "detached",
    });
    log("release logged → status RELEASED");

    // Admin "Out on Loan" panel sees it
    await page.goto(`${BASE}/admin`);
    await page.waitForSelector('#on-loan:has-text("Test E2E Church Anniversary")');
    log("admin Out on loan panel lists the request");

    // ── 11. Custodian checks equipment back in ──────────────
    await page.goto(detailUrl);
    await page.waitForSelector('button:has-text("Confirm Return")');
    await page.fill('input[name="date"]', "2026-10-25");
    await page.selectOption('select[name="returnStatus"]', "COMPLETE_ISSUES");
    await page.fill(
      'textarea[name="remarks"]',
      "All items returned — stand missing one screw"
    );
    const condReturn = await page.locator("text=released: Good").count();
    log("return form shows released condition", condReturn > 0);
    await page.click('button:has-text("Confirm Return")');
    await page.waitForSelector('#custody >> text=Equipment returned', { timeout: 20000 });
    await page.waitForSelector('button:has-text("Confirm Return")', {
      state: "detached",
    });
    log("return logged → status RETURNED");

    const returnShown = await page
      .locator("text=Complete — with issues")
      .count();
    log("return status shown in log", returnShown > 0);
    const remarksShown = await page
      .locator("text=stand missing one screw")
      .count();
    log("remarks shown in log", remarksShown > 0);

    // ── 12. Inventory page ──────────────────────────────────
    await page.goto(`${BASE}/admin/inventory`);
    await page.waitForSelector('h1:has-text("Equipment Inventory")');
    await page.fill('input[name="name"]', "E2E Test Microphone");
    await page.selectOption('select[name="category"]', "MUSICAL");
    await page.click('button:has-text("+ Add item")');
    await page.waitForSelector("text=E2E Test Microphone");
    log("inventory: item added");
    await page.click('button:has-text("Save")');
    await page.waitForTimeout(500);
    log("inventory: edit save works");

    // ── 12b. Phase 4: print / PDF, borrower history, reports ─
    await page.goto(detailUrl);
    await page.click('a:has-text("Print / PDF")');
    await page.waitForURL("**/print/requests/**");
    await page.waitForSelector('h1:has-text("Equipment Borrowing and Accountability Agreement")');
    // :visible — Next keeps the previous route mounted (hidden) for instant back-nav
    const printSigs = await page.locator('img[alt^="Signature of"]:visible').count();
    log("print page shows 3 signatures", printSigs === 3, `found ${printSigs}`);
    const printShell = await page.locator("aside:visible").count();
    log("print page has no app sidebar", printShell === 0);
    log(
      "print page shows return remarks",
      (await page.locator("text=stand missing one screw").count()) > 0
    );
    const pdf = await page.pdf({ format: "A4" });
    log("agreement renders to PDF", pdf.length > 10000, `${pdf.length} bytes`);

    await page.goto(`${BASE}/admin/borrowers`);
    await page.waitForSelector('h1:has-text("Borrower History")');
    await page.waitForSelector("text=Bryce Corvera");
    log("borrower list shows borrower");
    await page.locator('a:has-text("History →")').first().click();
    await page.waitForURL(/\/admin\/borrowers\/[a-z0-9]+/);
    await page.waitForSelector("text=Test E2E Church Anniversary");
    log(
      "borrower history shows return outcome",
      (await page.locator("text=Complete — with issues").count()) > 0
    );

    await page.goto(`${BASE}/admin/reports?from=2026-10-01&to=2026-10-31`);
    await page.waitForSelector('h1:has-text("Reports")');
    log(
      "reports list return problems",
      (await page.locator("text=stand missing one screw").count()) > 0
    );
    const csvRes = await page.request.get(
      `${BASE}/admin/reports/export?from=2026-10-01&to=2026-10-31`
    );
    const csv = await csvRes.text();
    log(
      "CSV export contains request",
      csvRes.ok() && csv.includes("Test E2E Church Anniversary") && csv.startsWith("﻿Reference"),
      `HTTP ${csvRes.status()}`
    );

    // ── 13. Reject flow ────────────────────────────────────
    await page.goto(`${BASE}/dashboard/requests/new`);
    await page.fill('input[name="activity"]', "Test Reject Flow");
    await page.fill('input[name="ministry"]', "Worship Team - Test");
    await page.fill('input[name="dateFrom"]', "2026-11-01");
    await page.fill('input[name="venue"]', "Main Sanctuary");
    await page.click('button:has-text("+ Add instrument")');
    await page.fill('input[placeholder*="Instrument Cable"]', "Keyboard (test)");
    await page.click('button:has-text("Create Request")');
    await page.waitForURL(/\/dashboard\/requests\/(?!new)[a-z0-9]+/);
    await page.waitForSelector('button:has-text("Sign Agreement")');
    await drawSignature(page);
    await page.click('button:has-text("Sign Agreement")');
    await page.waitForSelector('button:has-text("Approve & Sign")');

    await page.click('summary:has-text("Reject this request instead")');
    await page.fill('textarea[name="reason"]', "Equipment unavailable on that date");
    await page.click('button:has-text("Reject Request")');
    await page.waitForSelector('text=This request was rejected', { timeout: 20000 });
    const reasonShown = await page.locator(
      'text=Equipment unavailable on that date'
    ).count();
    log("reject flow shows reason", reasonShown > 0);
    await page.waitForSelector('text=Music Leader review', {
      state: "detached",
    });
    log("rejected status applied");

    // ── 14. Inventory linking: release marks item Out, damaged return → Maintenance
    const tag = Date.now().toString(36);
    const linkedName = `E2E Linked Mic ${tag}`;
    await page.goto(`${BASE}/admin/inventory`);
    await page.fill('input[name="name"]', linkedName);
    await page.click('button:has-text("+ Add item")');
    await page.waitForSelector(`text=${linkedName}`);
    await page.goto(`${BASE}/dashboard/requests/new`);
    await page.fill('input[name="activity"]', "Test Inventory Link");
    await page.fill('input[name="ministry"]', "Worship Team - Test");
    await page.fill('input[name="dateFrom"]', "2026-11-08");
    await page.fill('input[name="venue"]', "Main Sanctuary");
    await page.fill('input[placeholder*="Instrument Cable"]', linkedName);
    await page.click('button:has-text("Create Request")');
    await page.waitForURL(/\/dashboard\/requests\/(?!new)[a-z0-9]+/);
    const linkUrl = page.url();
    const stages = [
      ["Sign Agreement", "Music Leader review"],
      ["Approve & Sign", "Director review"],
      ["Approve & Sign", "Approved — awaiting release"],
    ];
    for (const [btn, next] of stages) {
      await page.waitForSelector(`button:has-text("${btn}")`);
      await drawSignature(page);
      await page.click(`button:has-text("${btn}")`);
      await page.waitForSelector(`text=${next}`, { timeout: 20000 });
    }
    await page.click('button:has-text("Confirm Release")');
    // Scope to #custody: the agreement terms also contain "equipment released"
    await page.waitForSelector('#custody >> text=Equipment released', { timeout: 20000 });
    await page.waitForSelector('button:has-text("Confirm Release")', {
      state: "detached",
    });
    await page.goto(`${BASE}/admin/inventory?status=OUT`);
    log("released item shows Out in inventory", (await page.locator(`text=${linkedName}`).count()) > 0);
    await page.goto(linkUrl);
    await page.waitForSelector('button:has-text("Confirm Return")');
    await page.selectOption('select[aria-label^="Return condition"]', "Damaged");
    await page.click('button:has-text("Confirm Return")');
    await page.waitForSelector('#custody >> text=Equipment returned', { timeout: 20000 });
    await page.waitForSelector('button:has-text("Confirm Return")', {
      state: "detached",
    });
    await page.goto(`${BASE}/admin/inventory?status=MAINTENANCE`);
    log("damaged return sends item to Maintenance", (await page.locator(`text=${linkedName}`).count()) > 0);

    // ── 15. Borrower cancels a request ─────────────────────
    await page.goto(`${BASE}/dashboard/requests/new`);
    await page.fill('input[name="activity"]', "Test Cancel Flow");
    await page.fill('input[name="ministry"]', "Worship Team - Test");
    await page.fill('input[name="dateFrom"]', "2026-11-15");
    await page.fill('input[name="venue"]', "Main Sanctuary");
    await page.fill('input[placeholder*="Instrument Cable"]', "Extension Cord (test)");
    await page.click('button:has-text("Create Request")');
    await page.waitForURL(/\/dashboard\/requests\/(?!new)[a-z0-9]+/);
    page.once("dialog", (d) => d.accept());
    await page.click('button:has-text("Cancel request")');
    await page.waitForSelector("text=This request was cancelled", { timeout: 20000 });
    log("borrower can cancel a request");

    // ── 16. Users & Roles page ─────────────────────────────
    await page.goto(`${BASE}/admin/users`);
    await page.waitForSelector('h1:has-text("Users & Roles")');
    log("users page loads", (await page.locator("text=bryce@gmail.com").count()) > 0);

    // ── 17. 404 page ───────────────────────────────────────
    await page.goto(`${BASE}/dashboard/requests/does-not-exist`);
    log("missing request shows 404 page", (await page.locator("text=Page not found").count()) > 0);

    console.log(process.exitCode ? "\nSOME TESTS FAILED" : "\nALL TESTS PASSED");
  } catch (err) {
    console.error("FAIL  unexpected error:", err.message);
    await page.screenshot({ path: "scripts/e2e-failure.png", fullPage: true });
    console.error("screenshot saved: scripts/e2e-failure.png");
    process.exitCode = 1;
  } finally {
    await browser.close();
  }

  // Leave the database clean after a passing run (keep data to debug failures)
  if (!process.exitCode && !process.env.KEEP_TEST_DATA) {
    require("child_process").execSync("npx tsx scripts/clear-test-data.ts", { stdio: "inherit" });
  }
})();
