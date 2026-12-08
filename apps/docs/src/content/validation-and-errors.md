# Validation and errors

## Validate with endpoint()

Wrap a handler in `endpoint()` to validate its body or query. Any parser works: a function, or any object with a `parse()` method such as a Zod schema.

```ts
import { endpoint, conflict } from "@thunderts/core/server";
import { z } from "zod";

const CreateUser = z.object({
  email: z.email(),
  name: z.string().min(1).max(80),
});

export const create = endpoint({
  body: CreateUser,
  status: 201,
  handler: async ({ body }) => {
    // body is { email: string; name: string }
    if (await db.user.findUnique({ where: { email: body.email } })) {
      throw conflict(`Email ${body.email} is taken`);
    }
    return db.user.create({ data: body });
  },
});
```

The `body` type also reaches the frontend, so `api("POST /users", { body })` is checked against the schema.

For a query string, coerce the types, because query values arrive as strings:

```ts
const ListQuery = z.object({
  q: z.string().optional(),
  take: z.coerce.number().int().min(1).max(100).default(50),
});

export const list = endpoint({ query: ListQuery, handler: ({ query }) => /* … */ });
```

## Validation failures

When a parser throws an error with an `issues` array, as Zod does, the response is a `400`:

```json
{ "error": "Validation failed", "details": [{ "path": ["email"], "message": "Invalid email address" }] }
```

## HTTP errors

Throw an `HttpError` to answer with a status code:

| Helper | Status |
| --- | --- |
| `badRequest(message?, details?)` | 400 |
| `unauthorized(message?)` | 401 |
| `forbidden(message?)` | 403 |
| `notFound(message?)` | 404 |
| `conflict(message?)` | 409 |
| `new HttpError(status, message, details?)` | any |

The body is `{ "error": message, "details": details }`.

> **Warning:** Any other thrown error becomes a `500` with the body `{ "error": "Internal server error" }`. The real message goes to the log only, so internals never leak to clients.

Unknown routes under `/api` answer with a JSON `404`.
