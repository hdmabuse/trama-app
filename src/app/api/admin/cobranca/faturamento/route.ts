import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const [receitaTotal, receitaMes, assinaturasAtivas, assinaturasCanceladas, pagamentosPendentes, pagamentosRecentes] =
    await Promise.all([
      prisma.payment.aggregate({ where: { status: "approved" }, _sum: { amount: true } }),
      prisma.payment.aggregate({
        where: { status: "approved", transactionDate: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        _sum: { amount: true },
      }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.subscription.count({ where: { status: "CANCELLED" } }),
      prisma.payment.count({ where: { status: "pending" } }),
      prisma.payment.findMany({
        where: { transactionDate: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        orderBy: { transactionDate: "desc" },
        select: {
          transactionDate: true,
          amount: true,
          status: true,
        },
      }),
    ]);

  const pagamentosPorDia: Record<string, { total: number; receita: number }> = {};
  for (const pg of pagamentosRecentes) {
    const dia = pg.transactionDate.toISOString().slice(0, 10);
    if (!pagamentosPorDia[dia]) pagamentosPorDia[dia] = { total: 0, receita: 0 };
    pagamentosPorDia[dia].total++;
    if (pg.status === "approved") pagamentosPorDia[dia].receita += pg.amount;
  }

  return NextResponse.json({
    receitaTotal: receitaTotal._sum.amount || 0,
    receitaMes: receitaMes._sum.amount || 0,
    assinaturasAtivas,
    assinaturasCanceladas,
    pagamentosPendentes,
    pagamentosPorDia: Object.entries(pagamentosPorDia)
      .map(([dia, v]) => ({ dia, total: v.total, receita: v.receita }))
      .sort((a, b) => b.dia.localeCompare(a.dia)),
  });
}
