import type { APIRoute } from "astro";
import { getSnapshot } from "@/lib/providers";
import { liveCacheHeaders } from "@/lib/cache-headers";

export const prerender = false;

export const GET: APIRoute = async () => {
  const result = await getSnapshot();
  const status = result.data ? 200 : 502;
  return new Response(JSON.stringify(result), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...liveCacheHeaders(status === 200 && !result.stale, result.data?.refreshSeconds ?? 30),
    },
  });
};
