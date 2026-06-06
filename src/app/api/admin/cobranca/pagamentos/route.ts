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
    prisma.payment.count(),
    prisma.payment.findMany({
      skip: offset,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        subscription: {
          select: {
            user: { select: { id: true, name: true, email: true } },
            plan: true,
          },
        },
      },
    }),
  ]);

  const mapped = rows.map((pg) => ({
    id: pg.id,
    assinatura_id: pg.subscriptionId,
    user_name: pg.subscription.user.name,
    user_email: pg.subscription.user.email,
    plan: pg.subscription.plan,
    valor: pg.amount,
    moeda: pg.currency,
    status: pg.status,
    mp_payment_id: pg.mercadoPagoPaymentId,
    forma_pagamento: pg.paymentMethod,
    parcelas: pg.installments,
    criado_em: pg.createdAt.toISOString(),
    pago_em: pg.transactionDate.toISOString(),
  }));

  return NextResponse.json({ rows: mapped, total, page, limit });
}
