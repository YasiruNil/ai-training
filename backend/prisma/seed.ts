import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Seed admin user
  const adminPasswordHash = await bcrypt.hash("admin123456", 12);
  await prisma.user.upsert({
    where: { email: "admin@ynservices.com" },
    update: {},
    create: {
      email: "admin@ynservices.com",
      phone: "+94771234567",
      fullName: "System Admin",
      passwordHash: adminPasswordHash,
      role: "admin",
    },
  });

  console.log("✅ Seed completed: admin user created");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
