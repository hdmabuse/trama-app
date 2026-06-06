import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createCheckout, getSubscriptionStatus } from '@/lib/billing-service';

const PLAN_ID_MAP: Record<string, string> = {
  PRO: process.env.MERCADO_PAGO_PLAN_ID_PRO || '',
  TEAM: process.env.MERCADO_PAGO_PLAN_ID_TEAM || '',
};

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Nao autenticado' }, { status: 401 });
  }

  const body = await req.json();
  const plan = body.plan as 'PRO' | 'TEAM';

  if (!plan || !PLAN_ID_MAP[plan]) {
    return NextResponse.json({ error: 'Plano invalido' }, { status: 400 });
  }

  const status = await getSubscriptionStatus(session.user.id);
  if (status === 'active') {
    return NextResponse.json(
      { error: 'Ja existe uma assinatura ativa' },
      { status: 400 },
    );
  }

  try {
    const userEmail = session.user.email || '';
    const result = await createCheckout(session.user.id, userEmail, plan);

    return NextResponse.json({
      checkoutUrl: result.checkoutUrl,
      planId: result.planId,
      price: result.price,
    });
  } catch (error) {
    console.error('[BILLING_CHECKOUT]', error);
    return NextResponse.json(
      { error: 'Erro ao criar checkout' },
      { status: 500 },
    );
  }
}
