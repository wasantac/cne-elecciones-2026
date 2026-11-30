import type { APIRoute } from "astro";
import { getSnapshot } from "@/lib/providers";

export const prerender = false;

export const GET: APIRoute = async () => {
  const result = await getSnapshot();
  const status = result.data ? 200 : 502;
  return new Response(JSON.stringify(result), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=15, stale-while-revalidate=30",
    },
  });
};
