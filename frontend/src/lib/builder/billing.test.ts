import type Stripe from 'stripe'
import {afterEach, expect, it, vi} from 'vitest'
import {fulfillBuilderCheckout, priceFor} from './billing'
import {creditPurchase} from './store'

vi.mock('./store', async importOriginal => ({
  ...await importOriginal<typeof import('./store')>(),
  creditPurchase: vi.fn(),
}))

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

function checkout(overrides: Partial<Stripe.Checkout.Session> = {}) {
  return {
    id: 'cs_test_builder', mode: 'payment', payment_status: 'paid',
    metadata: {customer_account_id: 'test-account', pack_id: 'pro'},
    ...overrides,
  } as Stripe.Checkout.Session
}

it('does not grant credits for an unpaid or non-payment session', async () => {
  await fulfillBuilderCheckout(checkout({payment_status: 'unpaid'}))
  await fulfillBuilderCheckout(checkout({mode: 'subscription'}))
  expect(creditPurchase).not.toHaveBeenCalled()
})

it('uses server-defined pack quantities and the Checkout session as the idempotency key', async () => {
  await fulfillBuilderCheckout(checkout())
  expect(creditPurchase).toHaveBeenCalledExactlyOnceWith({key: 'account:test-account', anonymous: false}, 5000, 'cs_test_builder')
  await expect(fulfillBuilderCheckout(checkout({metadata: {customer_account_id: 'test-account', pack_id: 'invalid'}})))
    .rejects.toThrow('Invalid builder checkout metadata')
})

it('keeps pack pricing in server environment configuration', () => {
  vi.stubEnv('STRIPE_PRICE_BUILDER_CREDITS_STARTER', 'price_starter')
  vi.stubEnv('STRIPE_PRICE_BUILDER_CREDITS_PRO', 'price_pro')
  expect([priceFor('starter'), priceFor('pro')]).toEqual(['price_starter', 'price_pro'])
})
