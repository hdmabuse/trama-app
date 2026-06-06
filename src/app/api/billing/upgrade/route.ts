import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { upgradeSubscription } from '@/lib/billing-service';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Nao autenticado' }, { status: 401 });
  }

  const body = await req.json();
  const targetPlan = body.plan as 'PRO' | 'TEAM';

  if (!targetPlan || !['PRO', 'TEAM'].includes(targetPlan)) {
    return NextResponse.json({ error: 'Plano invalido' }, { status: 400 });
  }

  try {
    const userEmail = session.user.email || '';
    const result = await upgradeSubscription(
      session.user.id,
      userEmail,
      targetPlan,
    );

    return NextResponse.json({
      checkoutUrl: result.checkoutUrl,
      planId: result.planId,
      price: result.price,
    });
  } catch (error) {
    const msg = (error as Error).message;
    if (msg.includes('nao e um upgrade')) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error('[BILLING_UPGRADE]', error);
    return NextResponse.json(
      { error: 'Erro ao processar upgrade' },
      { status: 500 },
    );
  }
}
