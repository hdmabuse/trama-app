import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);
  const offset = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.subscription.count(),
    prisma.subscription.findMany({
      skip: offset,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
  ]);

  const mapped = rows.map((s) => ({
    id: s.id,
    user_id: s.userId,
    user_name: s.user.name,
    user_email: s.user.email,
    plan: s.plan,
    status: s.status,
    mp_sub_id: s.mercadoPagoId,
    inicio_em: s.currentPeriodStart.toISOString(),
    expira_em: s.currentPeriodEnd.toISOString(),
    cancel_at_period_end: s.cancelAtPeriodEnd,
    criado_em: s.createdAt.toISOString(),
    ultimo_pagamento: s.payments[0] || null,
  }));

  return NextResponse.json({ rows: mapped, total, page, limit });
}
