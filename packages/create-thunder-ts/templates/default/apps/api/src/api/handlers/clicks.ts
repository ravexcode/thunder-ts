import { db } from "../../db.js";

/** The app keeps one counter row. */
const COUNTER_ID = 1;

/** How many clicks are saved. */
export async function total() {
  const counter = await db.counter.findUnique({ where: { id: COUNTER_ID } });
  return { total: counter?.value ?? 0 };
}

/** Save one click and return the new total. */
export async function add() {
  const counter = await db.counter.upsert({
    where: { id: COUNTER_ID },
    create: { id: COUNTER_ID, value: 1 },
    update: { value: { increment: 1 } },
  });
  return { total: counter.value };
}
