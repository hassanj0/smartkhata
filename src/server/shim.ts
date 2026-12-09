/* Standalone replacements for the Muse space SDK server surface.
   defineAction simply keeps the action config; src/server/index.ts
   validates requests/responses with the same zod schemas and calls
   the handler with a ctx backed by MySQL/SQLite + disk blobs. */
import { z } from "zod";

export { z };

export type Ctx = {
  db: <T>() => any;
  blobs: {
    put: (key: string, bytes: Uint8Array, opts?: { contentType?: string; public?: boolean }) => Promise<void>;
    getUrl: (key: string, opts?: { expiresInSeconds?: number; public?: boolean }) => Promise<string>;
    list: (prefix: string) => Promise<{ key: string; createdAtMs: number }[]>;
    delete: (key: string) => Promise<void>;
  };
  inference: {
    complete: (prompt: string, opts: { schema: any; images?: { dataBase64: string; mimeType: string }[] }) => Promise<any>;
  };
  invalidateQueries: () => void;
};

export type ActionsModule = Record<string, ReturnType<typeof defineAction>>;

export function defineAction(config: {
  description: string;
  request: any;
  response: any;
  handler: (ctx: Ctx, args: any) => Promise<any>;
}) {
  return config;
}
