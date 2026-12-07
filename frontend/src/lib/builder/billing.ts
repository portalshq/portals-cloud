import type Stripe from 'stripe'
import {accountOwner} from './access'
import {creditPurchase} from './store'

export const packs = {starter: 1000, pro: 5000} as const
export type Pack = keyof typeof packs
export function priceFor(pack: Pack) {
  return pack === 'starter' ? process.env.STRIPE_PRICE_BUILDER_CREDITS_STARTER : process.env.STRIPE_PRICE_BUILDER_CREDITS_PRO
}
export async function fulfillBuilderCheckout(session: Stripe.Checkout.Session) {
  if (session.payment_status !== 'paid' || session.mode !== 'payment') return
  const {customer_account_id: accountId, pack_id: pack} = session.metadata ?? {}
  if (!accountId || (pack !== 'starter' && pack !== 'pro')) throw new Error('Invalid builder checkout metadata')
  await creditPurchase(accountOwner(accountId, session.metadata?.user_id), packs[pack], session.id)
}
