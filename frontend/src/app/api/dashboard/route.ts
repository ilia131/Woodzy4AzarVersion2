import { cookies } from "next/headers";
import { sessionCookie } from "@/lib/session";
import { authorized, BackendError } from "@/lib/private-api";
import type { DashboardData } from "@/features/dashboard/contracts";

const noStore = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  if (!(await cookies()).has(sessionCookie("access"))) return Response.json(null, { status: 401, headers: noStore });
  const read = <T,>(path: string): Promise<T> => authorized(path, "GET", undefined, request.signal);
  const optional = async <T,>(path: string): Promise<T | null> => {
    try { return await read<T>(path); }
    catch { return null; }
  };
  try {
    const [overview, orders, payments, addresses, notifications, searches, favorites, views] = await Promise.all([
      read<DashboardData["overview"]>("dashboard/overview/"),
      optional<DashboardData["orders"]>("orders/?page_size=5"),
      optional<DashboardData["payments"]>("payments/?page_size=5"),
      optional<DashboardData["addresses"]>("addresses/?page_size=5"),
      optional<DashboardData["notifications"]>("dashboard/notifications/"),
      optional<DashboardData["searches"]>("dashboard/searches/"),
      optional<DashboardData["favorites"]>("dashboard/favorites/?page_size=5"),
      optional<DashboardData["views"]>("dashboard/views/"),
    ]);
    const data: DashboardData = { overview, orders, payments, addresses, notifications, searches, favorites, views };
    return Response.json(data, { headers: noStore });
  } catch (error) {
    return Response.json(null, { status: error instanceof BackendError ? error.status : 503, headers: noStore });
  }
}
