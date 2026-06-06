import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BILLING_BASE, BILLING_API_KEY } from "@/lib/billing";

async function requestToBilling(method: string, path: string, body?: unknown) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${BILLING_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${BILLING_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    return res.json();
  } catch {
    clearTimeout(timeoutId);
    return null;
  }
}

const FALLBACK_PLANOS = [
  { id: "free", name: "Free", description: "Para testes e uso básico", preco: 0, moeda: "BRL", intervalo: "month", recursos: [], ativo: true },
  { id: "pro", name: "Pro", description: "Para pesquisadores individuais", preco: 39, moeda: "BRL", intervalo: "month", recursos: [], ativo: true },
  { id: "team", name: "Team", description: "Para grupos de pesquisa", preco: 99, moeda: "BRL", intervalo: "month", recursos: [], ativo: true },
];

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const billingData = await requestToBilling("GET", "/plans");
  if (billingData?.plans) return NextResponse.json(billingData.plans);
  return NextResponse.json(FALLBACK_PLANOS);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!(session?.user as any)?.isAdmin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  const data = await req.json();
  const result = await requestToBilling("POST", "/plans", data);
  if (result) return NextResponse.json(result, { status: 201 });
  return NextResponse.json({ error: "Billing service indisponível" }, { status: 503 });
}
