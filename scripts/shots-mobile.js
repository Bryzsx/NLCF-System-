/* Mobile-viewport screenshots for responsive review: node scripts/shots-mobile.js
   Requires dev server on :3000. Saves scripts/shot-mobile-*.png */
const { chromium } = require("playwright");

const PAGES = [
  ["login", "/", false],
  ["dashboard", "/dashboard", true],
  ["new-request", "/dashboard/requests/new", true],
  ["admin", "/admin", true],
  ["inventory", "/admin/inventory", true],
  ["reports", "/admin/reports", true],
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(20000);

  // Sign in via the dev form
  await p.goto("http://localhost:3000/");
  if (p.url().includes("login") || (await p.locator('input[name="email"]').count())) {
    await p.fill('input[name="email"]', "bryce@gmail.com");
    await p.fill('input[name="name"]', "Bryce Corvera");
    await p.click('button:has-text("Sign In")');
    await p.waitForURL("**/dashboard");
  }

  const overflow = [];
  for (const [name, path, authed] of PAGES) {
    await p.goto(`http://localhost:3000${path}`);
    await p.waitForTimeout(900);
    const scrollW = await p.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
    );
    const vw = await p.evaluate(() => window.innerWidth);
    if (scrollW > vw + 1) overflow.push(`${name}: scrollWidth=${scrollW} > viewport=${vw}`);
    await p.screenshot({
      path: `scripts/shot-mobile-${name}.png`,
      fullPage: true,
    });
    console.log(`shot ${name} (${path}) scrollWidth=${scrollW}`);
  }

  await b.close();
  if (overflow.length) {
    console.log("HORIZONTAL OVERFLOW:");
    overflow.forEach((o) => console.log("  " + o));
    process.exitCode = 1;
  } else {
    console.log("no horizontal overflow at 375px");
  }
})();
