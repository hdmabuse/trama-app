const BILLING_BASE = process.env.NEXT_PUBLIC_BILLING_URL || process.env.BILLING_URL || 'http://localhost:3212';
const BILLING_API_KEY = process.env.BILLING_API_KEY || 'bill_dev_default_key_abc123';

interface BillingPlan {
  id: string;
  name: string;
  price_cents: number;
  currency: string;
  interval: string;
  features: string[];
}

interface BillingCustomer {
  id: string;
  project_customer_id: string;
  email: string;
  name: string | null;
  created_at: string;
}

interface BillingSubscription {
  id: string;
  customer_id: string;
  plan_id: string;
  plan: BillingPlan;
  status: string;
  gateway: string;
  gateway_subscription_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
}

interface BillingCheckout {
  subscription_id: string;
  status: string;
  checkout_url: string;
  gateway: string;
}

export async function billingCancelSubscription(id: string): Promise<void> {
  await request('POST', `/subscriptions/${id}/cancel`);
}

async function request<T>(
  method: string,
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const url = `${BILLING_BASE}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${BILLING_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: res.statusText }));
      throw Object.assign(new Error(errBody.error || 'Billing error'), {
        status: res.status,
        body: errBody,
      });
    }

    return res.json() as Promise<T>;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export async function listPlans(): Promise<BillingPlan[]> {
  const res = await request<{ plans: BillingPlan[] }>('GET', '/plans');
  return res.plans;
}

export async function createCustomer(input: {
  projectCustomerId: string;
  email: string;
  name?: string;
}): Promise<BillingCustomer> {
  return request<BillingCustomer>('POST', '/customers', {
    project_customer_id: input.projectCustomerId,
    email: input.email,
    name: input.name,
  });
}

export async function getCustomerByProjectId(
  projectCustomerId: string,
): Promise<BillingCustomer | null> {
  try {
    const res = await request<{ customers: BillingCustomer[] }>(
      'GET',
      `/customers?q=${encodeURIComponent(projectCustomerId)}`,
    );
    return res.customers.find(
      (c) => c.project_customer_id === projectCustomerId,
    ) || null;
  } catch {
    return null;
  }
}

export async function createSubscription(input: {
  customerId: string;
  planId: string;
  gateway?: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<BillingCheckout> {
  return request<BillingCheckout>('POST', '/subscriptions', {
    customer_id: input.customerId,
    plan_id: input.planId,
    gateway: input.gateway || 'mercadopago',
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
  });
}

export async function getSubscription(
  id: string,
): Promise<BillingSubscription> {
  return request<BillingSubscription>('GET', `/subscriptions/${id}`);
}

export async function getSubscriptionByCustomer(
  customerId: string,
): Promise<BillingSubscription | null> {
  try {
    const res = await request<{ subscriptions: BillingSubscription[] }>(
      'GET',
      `/subscriptions?customer_id=${customerId}`,
    );
    return res.subscriptions[0] || null;
  } catch {
    return null;
  }
}

export {
  BILLING_BASE,
  BILLING_API_KEY,
};
export type {
  BillingPlan,
  BillingCustomer,
  BillingSubscription,
  BillingCheckout,
};
