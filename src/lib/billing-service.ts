import * as billing from './billing';
import * as legacy from './mercadopago';
import { prisma } from './db';

const PLAN_ID_MAP: Record<string, string> = {
  PRO: process.env.MERCADO_PAGO_PLAN_ID_PRO || '',
  TEAM: process.env.MERCADO_PAGO_PLAN_ID_TEAM || '',
};

const PLAN_PRICES: Record<string, number> = {
  FREE: 0,
  PRO: 3900,
  TEAM: 9900,
};

function isBillingConfigured(): boolean {
  return !!(process.env.BILLING_URL || process.env.NEXT_PUBLIC_BILLING_URL);
}

export async function createCheckout(
  userId: string,
  userEmail: string,
  plan: 'PRO' | 'TEAM',
): Promise<{ checkoutUrl: string; planId: string; price: number }> {
  if (isBillingConfigured()) {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new Error('User not found');

      let customer = await billing.getCustomerByProjectId(userId);
      if (!customer) {
        customer = await billing.createCustomer({
          projectCustomerId: userId,
          email: userEmail,
          name: user.name || undefined,
        });
      }

      const plans = await billing.listPlans();
      const targetPlan = plans.find(
        (p) => p.name.toLowerCase() === plan.toLowerCase(),
      );
      if (!targetPlan) throw new Error(`Plano ${plan} nao encontrado no billing`);

      const checkout = await billing.createSubscription({
        customerId: customer.id,
        planId: targetPlan.id,
        gateway: 'simulator',
        successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/success`,
        cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/error`,
      });

      return {
        checkoutUrl: checkout.checkout_url,
        planId: targetPlan.id,
        price: targetPlan.price_cents,
      };
    } catch (err) {
      console.warn('[billing] servico indisponivel, usando fallback MP direto:', (err as Error).message);
    }
  }

  return legacy.createSubscriptionCheckout(userId, userEmail, plan);
}

export async function cancelCurrentSubscription(userId: string): Promise<void> {
  if (isBillingConfigured()) {
    try {
      const customer = await billing.getCustomerByProjectId(userId);
      if (customer) {
        const sub = await billing.getSubscriptionByCustomer(customer.id);
        if (sub) {
          await billing.billingCancelSubscription(sub.id);
          return;
        }
      }
    } catch (err) {
      console.warn('[billing] servico indisponivel, fallback MP direto:', (err as Error).message);
    }
  }

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['ACTIVE', 'PAST_DUE'] } },
  });
  if (sub) {
    await legacy.cancelSubscription(sub.mercadoPagoId);
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { cancelAtPeriodEnd: true },
    });
  }
}

export async function getCurrentSubscription(userId: string): Promise<{
  plan: string;
  status: string;
  currentPeriodEnd: Date | null;
  currentPeriodStart: Date | null;
  cancelAtPeriodEnd: boolean;
} | null> {
  if (isBillingConfigured()) {
    try {
      const customer = await billing.getCustomerByProjectId(userId);
      if (customer) {
        const sub = await billing.getSubscriptionByCustomer(customer.id);
        if (sub) {
          return {
            plan: sub.plan.name.toUpperCase(),
            status: sub.status.toUpperCase(),
            currentPeriodEnd: sub.current_period_end ? new Date(sub.current_period_end) : null,
            currentPeriodStart: sub.current_period_start ? new Date(sub.current_period_start) : null,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          };
        }
      }
      return null;
    } catch (err) {
      console.warn('[billing] servico indisponivel, fallback DB local:', (err as Error).message);
    }
  }

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['ACTIVE', 'PAST_DUE', 'CANCELLED'] } },
    orderBy: { createdAt: 'desc' },
  });
  if (!sub) return null;
  return {
    plan: sub.plan,
    status: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd,
    currentPeriodStart: sub.currentPeriodStart,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
  };
}

export async function upgradeSubscription(
  userId: string,
  userEmail: string,
  targetPlan: 'PRO' | 'TEAM',
): Promise<{ checkoutUrl: string; planId: string; price: number }> {
  const current = await getCurrentSubscription(userId);
  if (current && ['ACTIVE', 'PENDING'].includes(current.status)) {
    const currentLevel = { FREE: 0, PRO: 1, TEAM: 2 }[current.plan] || 0;
    const targetLevel = { PRO: 1, TEAM: 2 }[targetPlan];
    if (targetLevel <= currentLevel) {
      throw new Error('Plano selecionado nao e um upgrade');
    }
    await cancelCurrentSubscription(userId);
  }

  return createCheckout(userId, userEmail, targetPlan);
}

export async function getSubscriptionStatus(
  userId: string,
): Promise<'active' | 'inactive' | 'none'> {
  if (isBillingConfigured()) {
    try {
      const customer = await billing.getCustomerByProjectId(userId);
      if (!customer) return 'none';
      const sub = await billing.getSubscriptionByCustomer(customer.id);
      if (!sub) return 'none';
      if (sub.status === 'active' || sub.status === 'trialing') return 'active';
      return 'inactive';
    } catch {
      return 'none';
    }
  }

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['ACTIVE', 'PAST_DUE'] } },
  });
  if (!sub) return 'none';
  if (sub.status === 'ACTIVE') return 'active';
  return 'inactive';
}

export { PLAN_PRICES, PLAN_ID_MAP };
