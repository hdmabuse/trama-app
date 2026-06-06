import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BILLING_BASE, BILLING_API_KEY } from "@/lib/billing";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const data = await req.json();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${BILLING_BASE}/plans/${params.id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${BILLING_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) return NextResponse.json({ error: "Erro ao atualizar plano" }, { status: res.status });
    const result = await res.json();
    return NextResponse.json(result);
  } catch {
    clearTimeout(timeoutId);
    return NextResponse.json({ error: "Billing service indisponível" }, { status: 503 });
  }
}
