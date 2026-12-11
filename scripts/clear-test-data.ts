/* Removes data created by the automated tests (scripts/e2e.js):
   - borrowing requests whose activity starts with "Test "
     (their equipment lines, signatures and custody logs cascade)
   - inventory items whose name starts with "E2E " that no request refers to
   Real requests, equipment and all user accounts are left untouched.
   Run: npm run db:clear-test   (uses DATABASE_URL from .env) */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const requests = await prisma.borrowRequest.deleteMany({
    where: { activity: { startsWith: "Test " } },
  });
  const equipment = await prisma.equipment.deleteMany({
    where: { name: { startsWith: "E2E " }, requestItems: { none: {} } },
  });

  // Notifications pointing at requests that no longer exist (dangling links)
  const [notifs, existing] = await Promise.all([
    prisma.notification.findMany({
      where: { link: { startsWith: "/dashboard/requests/" } },
      select: { id: true, link: true },
    }),
    prisma.borrowRequest.findMany({ select: { id: true } }),
  ]);
  const alive = new Set(existing.map((r) => r.id));
  const dangling = notifs
    .filter((n) => !alive.has((n.link ?? "").replace("/dashboard/requests/", "")))
    .map((n) => n.id);
  const removedNotifs = await prisma.notification.deleteMany({
    where: { id: { in: dangling } },
  });

  console.log(
    `Removed ${requests.count} test request(s), ${equipment.count} test inventory item(s) and ${removedNotifs.count} stale notification(s).`
  );
}

main().finally(() => prisma.$disconnect());
