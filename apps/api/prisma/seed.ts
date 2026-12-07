import { db } from "../src/db.js";

await db.user.upsert({
  where: { email: "ada@thunderts.dev" },
  update: {},
  create: {
    email: "ada@thunderts.dev",
    name: "Ada Lovelace",
    posts: { create: [{ title: "Hello ThunderTS", body: "First post.", published: true }] },
  },
});
await db.user.upsert({
  where: { email: "alan@thunderts.dev" },
  update: {},
  create: { email: "alan@thunderts.dev", name: "Alan Turing" },
});

console.log("Seeded.");
await db.$disconnect();
