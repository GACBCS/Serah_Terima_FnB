import { getCurrentUser } from "@/lib/auth";
import { readPhoto } from "@/lib/storage";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/photos/[...key]">,
) {
  const user = await getCurrentUser();
  if (!user) return new Response("unauthorized", { status: 401 });
  const { key } = await ctx.params;
  const body = await readPhoto(key.join("/"));
  if (!body) return new Response("not found", { status: 404 });
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}
