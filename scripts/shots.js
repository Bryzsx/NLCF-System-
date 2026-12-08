/* Screenshot the dashboards for visual review: node scripts/shots.js */
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });

  await p.goto("http://localhost:3000/");
  await p.fill('input[name="email"]', "bryce@gmail.com");
  await p.fill('input[name="name"]', "Bryce Corvera");
  await p.click('button:has-text("Sign In")');
  await p.waitForURL("**/dashboard");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "scripts/shot-dashboard.png" });

  await p.goto("http://localhost:3000/admin");
  await p.waitForSelector('h1:has-text("Control Panel")');
  await p.waitForTimeout(400);
  await p.screenshot({ path: "scripts/shot-admin.png", fullPage: true });

  const text = await p.evaluate(() => document.body.innerText.slice(0, 200));
  console.log("admin text:", JSON.stringify(text));
  await b.close();
  console.log("screenshots saved");
})();
