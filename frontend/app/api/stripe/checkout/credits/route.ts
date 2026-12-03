import {createStripePlatformClient} from '@portalshq/platform-billing'
import {type NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {publicOrigin} from '@/lib/account/route.server'
import {actor, builderDryRun, failure, json, limit, mutation} from '@/lib/builder/access'
import {priceFor} from '@/lib/builder/billing'
import {BuilderError, builderEvent} from '@/lib/builder/store'
import {accountPath} from '@/lib/leads/account-paths'

export const runtime = 'nodejs'
export async function POST(request: NextRequest) {
  try {
    mutation(request)
    const input = z.object({accountId: z.string().min(1).max(160), pack: z.enum(['starter', 'pro'])}).parse(await json(request))
    const {owner, account, user} = await actor(request, input.accountId, 'billing')
    if (!account || !user) throw new BuilderError(401, 'auth_required', 'Sign in to purchase credits.')
    const price = priceFor(input.pack)
    const key = process.env.STRIPE_SECRET_KEY
    if (!price || !key || builderDryRun()) throw new BuilderError(503, 'checkout_unavailable', 'Credit purchases are not available in this environment.')
    await limit(request, 'checkout', 5)
    const returnUrl = new URL(accountPath(account.id), publicOrigin(request))
    const checkout = await createStripePlatformClient(key).checkout.sessions.create({
      mode: 'payment', line_items: [{price, quantity: 1}],
      ...(account.stripeCustomerId ? {customer: account.stripeCustomerId} : {customer_email: user.email}),
      success_url: `${returnUrl.href}?credits=success`, cancel_url: `${returnUrl.href}?credits=cancelled`,
      metadata: {product_type: 'builder-credits', customer_account_id: account.id, user_id: user.id, pack_id: input.pack},
    })
    if (!checkout.url) throw new Error('Stripe did not supply a checkout URL')
    await builderEvent(owner, 'channel_credits_checkout_started')
    return NextResponse.json({url: checkout.url})
  } catch (error) { return failure(error) }
}
