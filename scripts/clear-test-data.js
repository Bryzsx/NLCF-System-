/* Removes data created by the automated tests (scripts/e2e.js):
   - borrowing requests whose activity starts with "Test "
     (their equipment lines, signatures and custody logs cascade)
   - inventory items whose name starts with "E2E "
   Real requests, equipment and all user accounts are left untouched.
   Run: npm run db:clear-test */
const path = require("path");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "..", "prisma", "dev.db"));
db.pragma("foreign_keys = ON");

const run = db.transaction(() => {
  const requests = db.prepare("DELETE FROM BorrowRequest WHERE activity LIKE 'Test %'").run().changes;
  // Only inventory items no remaining (real) request refers to
  const equipment = db
    .prepare(
      `DELETE FROM Equipment WHERE name LIKE 'E2E %'
       AND id NOT IN (SELECT equipmentId FROM RequestEquipment WHERE equipmentId IS NOT NULL)`
    )
    .run().changes;
  return { requests, equipment };
});

const { requests, equipment } = run();
console.log(`Removed ${requests} test request(s) and ${equipment} test inventory item(s).`);
db.close();
