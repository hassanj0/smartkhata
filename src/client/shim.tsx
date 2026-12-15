/* Standalone replacements for the Muse space SDK client surface. */
import { MutationCache, QueryClient } from "@tanstack/react-query";
import fieldsData from "./fields.json";

export const spaceQueryClient = new QueryClient({
  mutationCache: new MutationCache({
    onSuccess: () => {
      void spaceQueryClient.invalidateQueries();
    },
  }),
  defaultOptions: {
    // networkMode "always": offline mutations must run (and queue
    // below) instead of pausing inside React Query until reconnect,
    // where closing the app would lose them.
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1, networkMode: "always" },
    mutations: { networkMode: "always" },
  },
});

export function SafeAreaTopScrim({ backgroundColor }: { backgroundColor?: string }) {
  return (
    <div
      aria-hidden
      style={{
        height: "env(safe-area-inset-top, 0px)",
        backgroundColor: backgroundColor ?? "transparent",
      }}
    />
  );
}

export async function bytesToBase64(bytes: Uint8Array): Promise<string> {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function fileToBase64(file: File): Promise<{ dataBase64: string; mimeType: string }> {
  return {
    dataBase64: await bytesToBase64(new Uint8Array(await file.arrayBuffer())),
    mimeType: file.type || "application/octet-stream",
  };
}

/* Input limits generated from the server action schemas (fields.json),
   so form inputs carry the same maxLength/min/max as the server. */
export function actionFields<T>(): any {
  return fieldsData;
}

export type ApiResponse<TApi, TName extends keyof TApi> = Awaited<ReturnType<TApi[TName]>>;
export type ApiRequest<TApi, TName extends keyof TApi> = Parameters<TApi[TName]>[0];

/* ------------------------------------------------------------------ */
/* Offline mode                                                        */
/*                                                                     */
/* Adds made with no internet (khata entry, new customer/supplier,    */
/* invoice, cash entry, expense, stock add/edit) are queued in        */
/* localStorage with a client-generated clientId. The server dedupes  */
/* on clientId, so retries never create duplicates. The queue         */
/* survives closing the app and flushes in order when internet        */
/* returns (online event, app start, or manual Sync now). Offline     */
/* customers/invoices get temporary negative ids; when they sync,     */
/* later queued items referencing the temp id are rewritten to the    */
/* real server id.                                                    */
/* ------------------------------------------------------------------ */

export const OFFLINE_QUEUE_KEY = "smartkhata-offline-queue";
const OFFLINE_IDMAP_KEY = "smartkhata-offline-idmap";
export const OFFLINE_EVENT = "smartkhata-offline-queue-changed";

export type QueuedItem = {
  qid: string;
  action: string;
  args: Record<string, unknown>;
  tempId: number;
  createdAt: number;
  // Legacy items queued by older versions: { type: "khata" | "cash", ... }
  type?: string;
  [key: string]: unknown;
};

const QUEUEABLE = new Set([
  "addEntry", "addParty", "createInvoice",
  "addCashEntry", "addExpense", "updateExpense", "saveStockItem",
]);

function readQueue(): QueuedItem[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function writeQueue(queue: QueuedItem[]) {
  try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue)); } catch { /* ignore */ }
  try { window.dispatchEvent(new CustomEvent(OFFLINE_EVENT, { detail: { count: queue.length } })); } catch { /* ignore */ }
}

export function offlineQueue(): QueuedItem[] {
  return readQueue();
}

export function removeQueuedItem(qid: string) {
  writeQueue(readQueue().filter((item) => item.qid !== qid));
}

export function removeQueuedByTempId(tempId: number) {
  writeQueue(readQueue().filter((item) => item.tempId !== tempId));
}

function readIdMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(OFFLINE_IDMAP_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map && typeof map === "object" ? map : {};
  } catch { return {}; }
}

function saveIdMap(map: Record<string, number>) {
  try { localStorage.setItem(OFFLINE_IDMAP_KEY, JSON.stringify(map)); } catch { /* ignore */ }
}

/* Rewrite temporary (negative) party ids to real server ids once the
   offline customer has synced. */
function resolveTempIds(args: Record<string, unknown>): Record<string, unknown> {
  const map = readIdMap();
  const out = { ...args };
  for (const key of ["partyId", "khataPartyId"]) {
    const value = out[key];
    if (typeof value === "number" && value < 0 && map[String(value)]) {
      out[key] = map[String(value)];
    }
  }
  return out;
}

function newClientId(): string {
  try { return crypto.randomUUID(); } catch { return `c${Date.now()}-${Math.random().toString(36).slice(2, 12)}`; }
}

let tempCounter = 0;
function newTempId(): number {
  // Negative, unique per device, stable enough across reopen via time.
  tempCounter += 1;
  return -(Date.now() % 1_000_000_000) * 10 - tempCounter;
}

function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /fetch|network|offline|load failed|connection/i.test(msg);
}

/* Synthetic success response so the screen flow completes offline
   (navigate to the new customer, show/print the invoice, undo toast). */
function syntheticResult(action: string, args: Record<string, unknown>, tempId: number): any {
  if (action === "createInvoice") {
    const items = Array.isArray(args.items) ? (args.items as any[]) : [];
    const subtotal = items.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
    const afterDiscount = Math.max(0, subtotal - (Number(args.discount) || 0));
    const total = afterDiscount + (afterDiscount * (Number(args.taxPercent) || 0)) / 100;
    return {
      invoice: {
        id: tempId, shopId: Number(args.shopId ?? 0), number: 0,
        partyId: Number(args.partyId ?? 0),
        customerName: String(args.customerName ?? ""), customerPhone: String(args.customerPhone ?? ""),
        date: String(args.date ?? ""), theme: String(args.theme ?? "green"), items,
        subtotal, discount: Number(args.discount) || 0, taxPercent: Number(args.taxPercent) || 0,
        total, paid: Math.min(Number(args.paid) || 0, total), note: String(args.note ?? ""),
      },
      offlineQueued: true,
    };
  }
  if (action === "updateExpense") return { ok: true, offlineQueued: true };
  return { id: tempId, offlineQueued: true };
}

async function rawCall(action: string, args: Record<string, unknown>): Promise<any> {
  const res = await fetch("./actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    const error = new Error(
      (data && typeof data.error === "string" && data.error) ||
        "Something went wrong. Please try again.",
    ) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  return data;
}

let flushing: Promise<{ synced: number; remaining: number }> | null = null;

/* Flush the offline queue in order. Stops at the first network
   failure (still offline); a server validation error drops that one
   item so a single bad record cannot block everything behind it —
   the count change is surfaced by the pending banner. */
export function flushOfflineQueue(token: string): Promise<{ synced: number; remaining: number }> {
  if (flushing) return flushing;
  flushing = (async () => {
    let synced = 0;
    try {
      for (;;) {
        const queue = readQueue();
        if (queue.length === 0) break;
        const item = queue[0] as QueuedItem;
        // Normalize legacy items from older app versions.
        let action = item.action;
        let args: Record<string, unknown> = { ...(item.args ?? {}) };
        if (!action && item.type === "khata") {
          action = "addEntry";
          args = { partyId: item.partyId, direction: item.direction, amount: item.amount, detail: item.detail ?? "", date: item.date, dueDate: item.dueDate ?? "" };
        } else if (!action && item.type === "cash") {
          action = "addCashEntry";
          args = { shopId: item.shopId ?? 0, direction: item.direction, amount: item.amount, detail: item.detail ?? "", date: item.date };
        }
        if (!action) { writeQueue(queue.slice(1)); continue; }
        args = resolveTempIds(args);
        // A queued entry for a customer who has not synced yet (temp
        // id with no mapping) must wait for the addParty ahead of it.
        const partyRef = typeof args.partyId === "number" ? args.partyId : 0;
        const khataRef = typeof args.khataPartyId === "number" ? args.khataPartyId : 0;
        if (partyRef < 0 || khataRef < 0) break;
        try {
          const result = await rawCall(action, { ...args, token });
          const realId = action === "createInvoice" ? result?.invoice?.id : result?.id;
          if (item.tempId && typeof realId === "number" && realId > 0) {
            const map = readIdMap();
            map[String(item.tempId)] = realId;
            saveIdMap(map);
          }
          writeQueue(readQueue().filter((q) => q.qid !== item.qid && q !== item));
          synced += 1;
        } catch (error) {
          if (isNetworkError(error)) break;
          // Server rejected this record (validation): drop it so the
          // rest of the queue can sync.
          writeQueue(readQueue().filter((q) => q.qid !== item.qid && q !== item));
        }
      }
    } finally {
      flushing = null;
    }
    const remaining = readQueue().length;
    if (synced > 0) void spaceQueryClient.invalidateQueries();
    return { synced, remaining };
  })();
  return flushing;
}

/* Typed RPC client: POST ./actions { action, args } -> JSON result.
   Server errors come back as { error: "readable message" }.
   Queueable adds fall back to the offline queue on network failure. */
export function createActionClient<TActions>(): {
  [K in keyof TActions]: (args: any) => Promise<any>;
} {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        return async (args: Record<string, unknown> = {}) => {
          const queueable = QUEUEABLE.has(prop);
          const withClientId = queueable && !args.clientId
            ? { ...args, clientId: newClientId() }
            : args;
          try {
            return await rawCall(prop, resolveTempIds(withClientId));
          } catch (error) {
            if (!queueable || !isNetworkError(error)) throw error;
            const tempId = newTempId();
            const { token: _token, ...queuedArgs } = withClientId;
            const item: QueuedItem = {
              qid: newClientId(),
              action: prop,
              args: queuedArgs,
              tempId,
              createdAt: Date.now(),
            };
            writeQueue([...readQueue(), item]);
            return syntheticResult(prop, withClientId, tempId);
          }
        };
      },
    },
  ) as any;
}
