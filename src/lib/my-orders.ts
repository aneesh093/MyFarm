import "server-only";
import { cookies } from "next/headers";

// Guest orders placed from this browser, newest first, so "My orders" works without signing in.
const ORDERS_COOKIE = "myfarm_orders";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function readMyOrderIds(): Promise<string[]> {
  const raw = (await cookies()).get(ORDERS_COOKIE)?.value ?? "";
  return raw.split(",").filter((id) => UUID.test(id));
}

export async function rememberOrder(id: string) {
  const ids = [id, ...(await readMyOrderIds()).filter((x) => x !== id)].slice(0, 20);
  (await cookies()).set(ORDERS_COOKIE, ids.join(","), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
