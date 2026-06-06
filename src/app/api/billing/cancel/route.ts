import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { cancelCurrentSubscription } from '@/lib/billing-service';

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Nao autenticado' }, { status: 401 });
  }

  try {
    await cancelCurrentSubscription(session.user.id);
    return NextResponse.json({ message: 'Assinatura cancelada' });
  } catch (error) {
    console.error('[BILLING_CANCEL]', error);
    return NextResponse.json(
      { error: 'Erro ao cancelar assinatura' },
      { status: 500 },
    );
  }
}
