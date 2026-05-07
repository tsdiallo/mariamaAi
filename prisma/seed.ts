import { PrismaClient, PreferredLanguage, ResponseMode } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@mariama.app";
  const passwordHash = await bcrypt.hash("demo1234", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo Mariama",
      passwordHash,
      profile: {
        create: {
          preferredLanguage: PreferredLanguage.WOLOF,
          responseMode: ResponseMode.VOICE_SHORT,
          saveHistory: true,
        },
      },
    },
  });

  // eslint-disable-next-line no-console
  console.log("Seeded demo user:", user.email);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
