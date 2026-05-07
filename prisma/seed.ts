import { PrismaClient, PreferredLanguage, ResponseMode } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type SeedUser = {
  email: string;
  name: string;
  password: string;
  preferredLanguage: PreferredLanguage;
  responseMode: ResponseMode;
};

const SEED_USERS: SeedUser[] = [
  {
    email: "admin@admin.com",
    name: "Admin",
    password: "admin",
    preferredLanguage: PreferredLanguage.MIXED,
    responseMode: ResponseMode.EXPLANATION,
  },
  {
    email: "demo@mariama.app",
    name: "Demo Mariama",
    password: "demo1234",
    preferredLanguage: PreferredLanguage.WOLOF,
    responseMode: ResponseMode.VOICE_SHORT,
  },
];

async function main() {
  for (const u of SEED_USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash, name: u.name },
      create: {
        email: u.email,
        name: u.name,
        passwordHash,
        profile: {
          create: {
            preferredLanguage: u.preferredLanguage,
            responseMode: u.responseMode,
            saveHistory: true,
          },
        },
      },
    });
    // eslint-disable-next-line no-console
    console.log(`Seeded user: ${user.email}`);
  }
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
