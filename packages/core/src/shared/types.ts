/**
 * Types shared by the server (endpoint definitions) and the client (typed API calls).
 * Nothing here runs at runtime except the `ENDPOINT` brand symbol.
 */
import type { FastifyReply, FastifyRequest } from "fastify";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type Method = (typeof HTTP_METHODS)[number];

/** An endpoint key, e.g. `"GET /users/:id"`. */
export type EndpointKey = `${Method} /${string}`;

/** `"GET /users/:id"` gives `"/users/:id"`. */
export type PathOf<K> = K extends `${Method} ${infer P extends string}` ? P : never;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type ParamNames<P extends string> = P extends `${string}:${infer Name}/${infer Rest}`
  ? Name | ParamNames<`/${Rest}`>
  : P extends `${string}:${infer Name}`
    ? Name
    : never;

/** `"/users/:id/posts/:postId"` gives `{ id: string; postId: string }`. */
export type PathParams<P extends string> = Simplify<{ [K in ParamNames<P>]: string }>;

/** A validator: a plain function or any object with `parse()` (Zod, Valibot pipes, ArkType...). */
export type Parser<T> = ((input: unknown) => T) | { parse(input: unknown): T };

export interface Context<P extends string = string, B = unknown, Q = unknown> {
  params: string extends P ? Record<string, string> : PathParams<P>;
  body: B;
  query: Q;
  request: FastifyRequest;
  reply: FastifyReply;
}

export type Handler<P extends string = string, B = unknown, Q = unknown, R = unknown> = (
  ctx: Context<P, B, Q>,
) => R | Promise<R>;

export const ENDPOINT: unique symbol = Symbol.for("thunderts.endpoint");

/** Endpoint built with `endpoint({ ... })`: validated body/query and a custom status code. */
export interface Endpoint<B = unknown, Q = unknown, R = unknown> {
  readonly [ENDPOINT]: true;
  body?: Parser<B>;
  query?: Parser<Q>;
  status?: number;
  handler: Handler<string, B, Q, R>;
}

/** Anything allowed as a value in `defineEndpoints({ ... })` for key `K`. */
export type EndpointDef<K = EndpointKey> =
  | Handler<PathOf<K>, unknown, unknown, any>
  | Endpoint<any, any, any>;

/** Any endpoint value, used where the key is not known. */
export type AnyEndpointDef = ((ctx: any) => unknown) | Endpoint<any, any, any>;

/** What JSON serialization does to a value: Dates become strings, functions disappear. */
export type Jsonify<T> = T extends Date
  ? string
  : T extends string | number | boolean | null
    ? T
    : T extends undefined | ((...args: any[]) => any) | symbol
      ? never
      : T extends { toJSON(): infer J }
        ? Jsonify<J>
        : T extends readonly (infer U)[]
          ? Jsonify<U>[]
          : T extends object
            ? { [K in keyof T as T[K] extends undefined | ((...args: any[]) => any) ? never : K]: Jsonify<T[K]> }
            : never;

type Serialized<R> = [Awaited<R>] extends [void] ? undefined : Jsonify<Awaited<R>>;

export type ResponseOf<D> =
  D extends Endpoint<any, any, infer R>
    ? Serialized<R>
    : D extends (...args: any[]) => infer R
      ? Serialized<R>
      : never;

export type BodyOf<D> = D extends Endpoint<infer B, any, any> ? (unknown extends B ? never : B) : never;
export type QueryOf<D> = D extends Endpoint<any, infer Q, any> ? (unknown extends Q ? never : Q) : never;
