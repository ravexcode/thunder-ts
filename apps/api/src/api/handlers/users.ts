import { endpoint, notFound, conflict, type Context } from "@thunderts/core/server";
import { z } from "zod";
import { db } from "../../db.js";

const CreateUser = z.object({
  email: z.email(),
  name: z.string().min(1).max(80),
});

const UpdateUser = CreateUser.partial();

const ListQuery = z.object({
  q: z.string().optional(),
  take: z.coerce.number().int().min(1).max(100).default(50),
});

export const list = endpoint({
  query: ListQuery,
  handler: ({ query }) =>
    db.user.findMany({
      where: query.q ? { name: { contains: query.q } } : undefined,
      take: query.take,
      orderBy: { id: "asc" },
      include: { _count: { select: { posts: true } } },
    }),
});

export async function show({ params }: Context<"/users/:id">) {
  const user = await db.user.findUnique({
    where: { id: Number(params.id) },
    include: { posts: { orderBy: { createdAt: "desc" } } },
  });
  if (!user) throw notFound(`User ${params.id} not found`);
  return user;
}

export const create = endpoint({
  body: CreateUser,
  status: 201,
  handler: async ({ body }) => {
    const exists = await db.user.findUnique({ where: { email: body.email } });
    if (exists) throw conflict(`Email ${body.email} is taken`);
    return db.user.create({ data: body });
  },
});

export const update = endpoint({
  body: UpdateUser,
  handler: async ({ params, body }) => {
    const id = Number(params.id);
    if (!(await db.user.findUnique({ where: { id } }))) throw notFound();
    return db.user.update({ where: { id }, data: body });
  },
});

export async function remove({ params }: Context<"/users/:id">) {
  const id = Number(params.id);
  if (!(await db.user.findUnique({ where: { id } }))) throw notFound();
  await db.user.delete({ where: { id } });
}
