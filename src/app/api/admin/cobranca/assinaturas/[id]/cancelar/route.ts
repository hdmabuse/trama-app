import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { BILLING_BASE, BILLING_API_KEY } from "@/lib/billing";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const sub = await prisma.subscription.findUnique({ where: { id: params.id } });
  if (!sub) return NextResponse.json({ error: "Assinatura não encontrada" }, { status: 404 });

  await prisma.subscription.update({
    where: { id: params.id },
    data: { status: "CANCELLED" },
  });

  try {
    await fetch(`${BILLING_BASE}/subscriptions/${params.id}/cancel`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${BILLING_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });
  } catch {}

  return NextResponse.json({ ok: true });
}
