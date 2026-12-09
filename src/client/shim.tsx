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
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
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

/* Typed RPC client: POST ./actions { action, args } -> JSON result.
   Server errors come back as { error: "readable message" }. */
export function createActionClient<TActions>(): {
  [K in keyof TActions]: (args: any) => Promise<any>;
} {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        return async (args: unknown = {}) => {
          const res = await fetch("./actions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: prop, args }),
          });
          const data = (await res.json().catch(() => null)) as any;
          if (!res.ok) {
            throw new Error(
              (data && typeof data.error === "string" && data.error) ||
                "Something went wrong. Please try again.",
            );
          }
          return data;
        };
      },
    },
  ) as any;
}
