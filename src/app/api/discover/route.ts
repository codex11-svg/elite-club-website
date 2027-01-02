import type { NextRequest } from "next/server";
import { authorizeAdminRequest, readContentForAuth } from "@/lib/serverAuth";
import { database, hasPrivateStore } from "@/lib/privateStore";
import { boardKey, readBoard } from "@/lib/discoverStore";
import { validateEntry, type Entry } from "@/lib/discover";

function reply(body: object, status = 200) {
  return Response.json(body, {status, headers: {"Cache-Control":"no-store"}});
}

async function manage(req: NextRequest) {
  if (!hasPrivateStore()) return reply({error:"Private storage unavailable."},503);
  const auth = authorizeAdminRequest(req, await readContentForAuth());
  if (!auth.ok || !auth.session.isOwner) return reply({error:"Owner access required."},403);
  const board = await readBoard();
  if (req.method === "GET") return reply(board);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply({error:"JSON required."},415);
  const body = await req.json().catch(() => null);
  const stale = () => reply({error:"Another change was saved. Reload the editor before continuing."},409);
  if (body?.version !== board.version) return stale();
  const index = board.items.findIndex(item => item.id === body.id);
  if (body.id && index < 0) return stale();
  if (body.action === "delete" && index >= 0) {
    board.items.splice(index,1);
  } else if (body.action === "save" && body.item) {
    const data = body.item;
    const field = (key: string) => typeof data[key] === "string" ? data[key].trim() : "";
    const item: Entry = {
      id: index < 0 ? crypto.randomUUID() : board.items[index].id,
      collection: data.collection, title: field("title"), category: field("category"),
      description: field("description"), credit: field("credit"), link: field("link"),
      source: field("source"), image: field("image"), date: field("date"),
      draft: data.draft !== false, featured: data.featured === true,
    };
    const error = validateEntry(item);
    if (error) return reply({error},400);
    if (index < 0) board.items.unshift(item);
    else board.items[index] = item;
  } else return reply({error:"Invalid action."},400);
  board.version++;
  const result = await database().query(
    `INSERT INTO elite_private.documents(key,data) VALUES ($1,$2)
     ON CONFLICT(key) DO UPDATE SET data=excluded.data, updated_at=now()
     WHERE (elite_private.documents.data->>'version')::int=$3`,
    [boardKey, JSON.stringify(board), body.version]);
  return result.rowCount ? reply(board) : stale();
}

async function handler(req: NextRequest) {
  try { return await manage(req); }
  catch { return reply({error:"Could not access the collection. Try again."},503); }
}
export { handler as GET, handler as POST };
