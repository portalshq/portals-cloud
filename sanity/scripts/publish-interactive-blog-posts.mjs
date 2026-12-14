import {createClient} from '@sanity/client'
import dotenv from 'dotenv'
import path from 'path'
import {fileURLToPath} from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({path: path.resolve(__dirname, '../../.env'), quiet: true})

const client = createClient({
  projectId: 'bnqswm24',
  dataset: 'production',
  useCdn: false,
  apiVersion: '2026-07-01',
  token: process.env.SANITY_API_TOKEN,
})

let keyCount = 0
const key = () => `interactive${++keyCount}`

function textBlock(text, style = 'normal', listItem) {
  const children = text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) => {
      const bold = part.startsWith('**') && part.endsWith('**')
      return {
        _type: 'span',
        _key: key(),
        text: bold ? part.slice(2, -2) : part,
        marks: bold ? ['strong'] : [],
      }
    })
  return {
    _type: 'block',
    _key: key(),
    style,
    ...(listItem ? {listItem, level: 1} : {}),
    children,
    markDefs: [],
  }
}

function portableText(markdown) {
  const blocks = []
  for (const raw of markdown.trim().split(/\n\s*\n/)) {
    const lines = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    if (!lines.length) continue
    if (lines.length === 1 && lines[0].startsWith('## ')) {
      blocks.push(textBlock(lines[0].slice(3), 'h2'))
    } else if (lines.length === 1 && lines[0].startsWith('### ')) {
      blocks.push(textBlock(lines[0].slice(4), 'h3'))
    } else if (lines.every((line) => line.startsWith('- '))) {
      blocks.push(...lines.map((line) => textBlock(line.slice(2), 'normal', 'bullet')))
    } else if (lines.every((line) => /^\d+\. /.test(line))) {
      blocks.push(
        ...lines.map((line) => textBlock(line.replace(/^\d+\. /, ''), 'normal', 'number')),
      )
    } else if (lines.every((line) => line.startsWith('> '))) {
      blocks.push(textBlock(lines.map((line) => line.slice(2)).join(' '), 'blockquote'))
    } else {
      blocks.push(textBlock(lines.join(' ')))
    }
  }
  return blocks
}

// Research reviewed: Lurkit's creator-program setup, missions and rewards, reporting,
// creator-selection, paid-campaign, and evergreen-content guides. The articles below
// are original Portals guidance; no Lurkit product instructions or outcome claims are reused.
const posts = [
  {
    title: 'How to Design Audience Participation for Live Entertainment',
    slug: 'audience-participation-in-live-entertainment',
    definition:
      'Audience participation in live entertainment works when viewers can take a clear action, see how that action affects the experience, and understand what happens next. A vote alone is not enough: the choice needs visible consequences. Strong formats make participation easy to understand, fair at scale, and meaningful to the story without asking every viewer to act every minute.',
    excerpt:
      'Design live audience participation around clear actions, visible consequences, and a reason to return to the story.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'workflow-operations',
    priority: 1,
    tags: [
      'audience participation',
      'interactive entertainment',
      'live storytelling',
      'interactive shows',
    ],
    seo: {
      metaTitle: 'How to Design Audience Participation for Live Shows',
      metaDescription:
        'Learn how live shows can turn audience input into clear choices, visible consequences, and repeatable participation viewers want to return to.',
      keywords: [
        'audience participation',
        'interactive entertainment',
        'live audience interaction',
        'interactive storytelling',
      ],
    },
    keyTakeaways: [
      'Participation needs a clear action, a visible result, and a response from the show.',
      'A small number of legible choices is more useful than constant prompts.',
      'Collective input can give large audiences influence without giving every viewer a separate control.',
      'Measure whether participation changes viewing and return behavior, not only how many people clicked.',
    ],
    markdown: `A live chat can be busy while the show itself remains unchanged. Viewers are speaking around the program, but the program is not responding to them. Audience participation begins when a viewer action has a defined effect inside the experience—and the audience can see that effect.

That difference matters for interactive entertainment. A vote, prediction, submission, or collective goal is only a mechanic when the audience understands what it can change, when the decision closes, and what happened because of it.

## Start with the consequence

Before adding a poll or reward, write down the consequence in one sentence: “If the audience chooses A, the host will do B.” If that sentence is vague, the mechanic will feel cosmetic. If the result cannot be shown, the audience may not believe its input mattered.

Useful consequences are bounded. A vote might decide which route a character takes, which challenge a host attempts, what question a guest answers, or which community goal the show pursues. The audience can shape the experience without needing control over every detail.

## Four building blocks of a participation mechanic

1. **A clear action.** The viewer knows what to do and how long they have to do it.
2. **A fair rule.** The show explains how individual or group input is counted.
3. **A visible result.** The audience sees the decision, contribution, or progress take effect.
4. **A response.** The host or story acknowledges what happened and gives viewers a next step.

If any step is missing, participation can feel like a form, a popularity contest, or a button with no purpose. A short explanation before the action and a quick recap after it usually do more than adding more mechanics.

## Choose the right scale of influence

Not every action needs to change the whole story. Participation can operate at several levels:

- **Signal:** viewers react or register a preference, giving the host a read on the room.
- **Choice:** the group selects between a small set of outcomes.
- **Contribution:** viewers add ideas, questions, or material the creator can use.
- **Shared goal:** the audience works toward a visible threshold together.
- **Continuing consequence:** a result carries into a later episode or a persistent world.

Start with one level that fits the show. A first-time audience may need a simple choice with an immediate payoff. A returning community may enjoy decisions that carry forward, provided each episode still makes sense to newcomers.

## Make participation legible in a crowded room

Large audiences create practical limits. If every viewer can issue commands at once, the host may lose the thread and the story can become difficult to follow. Group choices, timed windows, rotating contributions, and moderated submissions let the crowd influence the experience while keeping the program readable.

Keep the option set short. Give viewers enough context to choose. Explain how ties, spam, inappropriate submissions, and late actions are handled. These details are part of the format: they shape whether viewers trust the result.

Participation should also have a quiet path. Viewers who prefer to watch should still be able to follow the story. A strong show makes taking part inviting, not compulsory.

## Measure whether the mechanic earned its place

Count more than messages or clicks. For each episode, track how many viewers were exposed to the invitation, how many took part, how quickly the group reached a decision, whether the consequence appeared on screen, and whether participants returned. Compare those measures across similar episodes and audience sizes.

The key question is not “Did people interact?” It is “Did this action make the experience more worth watching, sharing, or returning to?” If it adds friction without changing the show, simplify it or remove it.

The best participation mechanic is the one the audience can explain afterward: what it changed, why it mattered, and what might happen next.`,
    faqs: [
      {
        question: 'What makes an audience interaction meaningful?',
        answer:
          'Viewers take a clear action, the show applies a stated rule, and the audience can see the result affect the experience.',
      },
      {
        question: 'Does every viewer need to participate?',
        answer:
          'No. The show should remain understandable for people who prefer to watch, while making participation easy for those who want it.',
      },
      {
        question: 'How do you keep audience choices fair at scale?',
        answer:
          'Use clear time windows and counting rules, limit the choices, moderate open submissions, and explain how ties or invalid inputs are handled.',
      },
      {
        question: 'How should a creator measure participation?',
        answer:
          'Track exposure to the prompt, participation rate, consequence visibility, episode completion, and return behavior across comparable episodes.',
      },
    ],
    related: [
      'creator-led-channels',
      'measure-live-interactive-entertainment',
      'production-playbook-interactive-shows',
    ],
  },
  {
    title: 'Creator-Led Channels: Build Shows Audiences Return To',
    slug: 'creator-led-channels',
    definition:
      'A creator-led channel is a recurring live program built around a creator’s point of view, a recognizable format, and an audience that can return to influence what happens next. It is more than a stream schedule or a roster of creators: the channel gives viewers a repeatable reason to show up, participate, and follow the experience over time.',
    excerpt:
      'Turn a creator’s live presence into a recurring format with a clear promise, audience rituals, and a reason to return.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'workflow-operations',
    priority: 2,
    tags: [
      'creator-led channels',
      'live streaming',
      'interactive entertainment',
      'creator programs',
    ],
    seo: {
      metaTitle: 'Creator-Led Channels: Build Shows Viewers Return To',
      metaDescription:
        'A practical guide to recurring creator-led channels: format, cadence, audience rituals, recognition, and the measures that show whether viewers return.',
      keywords: [
        'creator-led channels',
        'creator programs',
        'live streaming',
        'audience retention',
      ],
    },
    keyTakeaways: [
      'A channel needs a recognizable promise, not just a creator and a schedule.',
      'Recurring segments help audiences know how to participate and what to expect.',
      'Creators stay engaged when communication, opportunities, and rewards are maintained.',
      'Track both audience return and creator retention over time.',
    ],
    markdown: `A creator can attract a crowd for one stream. A channel has to give that crowd a reason to come back. The difference is a repeatable promise: viewers know who is hosting, what kind of experience they will get, and how their presence can matter from one episode to the next.

That promise should be specific enough to recognize and flexible enough to evolve. “A live show where the audience helps solve a mystery” says more than “gaming every Friday.” The first gives creators and viewers a shared expectation; the second is only a time slot.

## Build the channel around a repeatable format

Start with four decisions:

- **Host:** whose taste, voice, or expertise gives the show its character?
- **Promise:** what will a viewer reliably experience here?
- **Participation:** what can the audience influence or contribute?
- **Payoff:** what changes or resolves before the episode ends?

These choices create a format the creator can make their own. A recurring opening question, a regular audience challenge, or a closing decision can become a ritual viewers recognize. The details can change each week while the structure keeps the show understandable.

## Give creators a reason to stay involved

A creator program is not sustained by a launch announcement. Creators need clear expectations, dependable communication, meaningful recognition, and opportunities that fit their work. A small, well-run recurring program can be healthier than a large membership list that receives no attention.

Make the operating rhythm visible. Share the next episode’s brief early enough to prepare. Explain how creator submissions or audience choices will be used. Close the loop on rewards and approvals. If a format is changing, tell creators what changes and what remains theirs to shape.

Rewards can include payment, access, promotion, useful resources, or a chance to influence the wider program. They should be clear before the work begins. Recognition matters, but it should not be used to disguise unpaid labor or uncertain terms.

## Build continuity without excluding new viewers

Return visits become more valuable when something carries forward: a character remembers a past choice, a community goal advances, or an unresolved question returns. Continuity creates anticipation, but it can also make a new viewer feel lost.

Use a short recap to explain the current stakes. Make the audience’s previous decision visible. Give newcomers a meaningful way to join the current episode, even if they missed the last one. The format should reward memory without requiring it.

## Keep the production rhythm sustainable

Repeatability depends on a manageable workload. Define what must be ready for every episode, what can vary, who approves sponsor material, and what happens if a planned interaction fails. Reuse show segments and production materials where they save time, while leaving the host room to respond naturally.

The creator should know the audience promise and participation rules; they do not need a script for every line. A strong format leaves space for improvisation inside clear boundaries.

## Know whether the channel is becoming a habit

Track viewers who return, participation by returning viewers, creator activity over time, and how often an episode reaches its promised payoff. Views can show reach; they cannot by themselves show whether a channel is building a relationship.

Review those signals with creators. Ask which segment felt natural, where viewers dropped out, and whether audience input changed the show in a way worth repeating. A creator-led channel grows when both the host and the audience can see a future for their involvement.`,
    faqs: [
      {
        question: 'What is a creator-led channel?',
        answer:
          'It is a recurring program shaped by a creator’s point of view, a recognizable format, and an audience relationship that can grow across episodes.',
      },
      {
        question: 'How is a creator channel different from a livestream schedule?',
        answer:
          'A schedule says when a stream happens. A channel also gives viewers a consistent promise, participation pattern, and payoff.',
      },
      {
        question: 'How can a creator program retain its members?',
        answer:
          'Set clear expectations, communicate regularly, deliver rewards on time, recognize good work, and keep offering opportunities that fit different creators.',
      },
      {
        question: 'Which metrics show whether viewers return?',
        answer:
          'Measure returning viewers by episode, participation by returning viewers, completion, and creator activity over several comparable periods.',
      },
    ],
    related: [
      'audience-participation-in-live-entertainment',
      'creator-fit-interactive-entertainment',
      'evergreen-live-interactive-shows',
    ],
  },
  {
    title: 'How to Match Creators to Interactive Entertainment',
    slug: 'creator-fit-interactive-entertainment',
    definition:
      'The right creator for an interactive show is the one whose style, community, and live instincts fit the format—not necessarily the creator with the largest following. Good matching considers how a host handles audience input, what viewers expect from the community, and whether the show’s pace and subject suit the creator’s strengths.',
    excerpt:
      'Choose hosts for interactive shows by format fit, community expectations, and live facilitation—not reach alone.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'workflow-operations',
    priority: 3,
    tags: ['creator selection', 'creator marketplace', 'interactive streaming', 'creator fit'],
    seo: {
      metaTitle: 'How to Match Creators to Interactive Shows',
      metaDescription:
        'Select hosts for interactive entertainment by matching their style, community expectations, and live facilitation skills to the show format.',
      keywords: [
        'creator selection',
        'creator marketplace',
        'interactive streaming',
        'creator fit',
      ],
    },
    keyTakeaways: [
      'Audience size is one input; format fit and live facilitation matter just as much.',
      'Match the show’s pace and level of audience control to the creator’s strengths.',
      'Use a small paid trial to evaluate the collaboration before expanding it.',
      'Make selection criteria and compensation clear to creators.',
    ],
    markdown: `A creator with a large audience can still be the wrong host for a live interactive show. The format may ask for quick facilitation, patient explanation, improvisation, or a community culture that does not match the creator’s usual work. Reach helps a program find viewers; fit helps the experience work once they arrive.

This changes how creators should be selected for interactive entertainment. A profile or follower count cannot show whether a person can turn audience input into a clear, engaging moment. The selection process needs to look at the show and the creator together.

## Match the format to the creator’s strengths

Start by describing the show in practical terms. Is it fast or reflective? Does the host explain rules, react to audience choices, interview guests, improvise, or keep a narrative moving? Does the audience make one major decision or contribute throughout?

Then look for evidence in the creator’s work:

- How do they respond when chat changes direction?
- Can they explain stakes without breaking the pace?
- Do viewers already expect to participate, or mostly to observe?
- Does the creator’s tone suit the subject and the audience’s age and interests?
- Can the creator handle uncertainty without making a decision feel arbitrary?

These are not universal rankings. A calm host may be ideal for a mystery that rewards careful attention; an energetic host may be better for a fast group challenge. The format should make use of the creator’s natural strengths instead of asking for a different persona.

## Understand the community, not only its size

Communities have norms. Some enjoy playful competition; others prefer discussion, expertise, or collaborative problem-solving. Learn how the creator moderates, how newcomers are welcomed, and what viewers already believe they are there to do.

For a channel with audience participation, also consider the community’s ability to follow shared rules. If viewers expect unlimited control, a format with only one vote per episode may disappoint. If they are used to watching quietly, constant prompts may feel intrusive. Set expectations before the first show and let the format teach the rest.

## Test the collaboration on a small scale

Use a paid trial with a defined brief. Give the creator enough context to understand the show, but leave room for their ideas. Agree on deliverables, review points, payment, usage rights, and how audience feedback will be handled before production begins.

After the trial, review the work together. Did viewers understand the participation mechanic? Did the host have room to react? Did the show reach its payoff? What did the creator learn about the audience? A short debrief often reveals more than a spreadsheet of profile statistics.

If the trial works, build a sequence of opportunities rather than treating it as a one-off transaction. If it does not, record why: the format may need to change, the brief may have been unclear, or the creator may simply be better suited to another role.

## Make the marketplace fair to creators

Selection criteria should be understandable and applied consistently. Do not hide the real scope behind vague promises of exposure. State how creators are paid, which results are measured, what can change during the show, and who owns the final material.

A healthy creator marketplace reduces the cost of finding a fit while preserving the human judgment that makes a collaboration good. The goal is not to sort people into a single score. It is to help a creator and a format recognize when they can make something audiences want to watch together.`,
    faqs: [
      {
        question: 'Should creator selection prioritize follower count?',
        answer:
          'Reach matters, but it should be considered alongside the creator’s style, community norms, and ability to host the specific format.',
      },
      {
        question: 'How do you assess a creator for live interactive content?',
        answer:
          'Review how they explain rules, handle audience input, moderate discussion, adapt to uncertainty, and deliver a clear payoff.',
      },
      {
        question: 'What should a creator trial include?',
        answer:
          'A defined brief, agreed deliverables and payment, clear usage terms, a small live or recorded test, and a joint review of audience response.',
      },
      {
        question: 'How can a creator marketplace be fair?',
        answer:
          'Publish clear selection criteria, scope, compensation, measurement rules, and content usage terms before creators commit.',
      },
    ],
    related: [
      'creator-led-channels',
      'interactive-entertainment-economics',
      'measure-live-interactive-entertainment',
    ],
  },
  {
    title: 'The Economics of Creator-Driven Interactive Shows',
    slug: 'interactive-entertainment-economics',
    definition:
      'The economics of an interactive show depend on whether the value created by an episode can cover its production, creator, distribution, moderation, and reward costs. A sustainable model makes each revenue source and cost visible, pays creators for their work, and treats audience actions as a source of value only when they lead to outcomes people willingly support.',
    excerpt:
      'Model creator-led interactive shows around real production costs, clear creator compensation, and value audiences choose to support.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'economics',
    priority: 4,
    tags: [
      'interactive entertainment economics',
      'creator compensation',
      'streaming revenue',
      'creator marketplace',
    ],
    seo: {
      metaTitle: 'The Economics of Creator-Driven Interactive Shows',
      metaDescription:
        'A practical model for show revenue, creator pay, production costs, audience rewards, and the measures that make interactive entertainment sustainable.',
      keywords: [
        'interactive entertainment economics',
        'creator compensation',
        'streaming revenue',
        'creator marketplace',
      ],
    },
    keyTakeaways: [
      'Calculate the full cost of an episode, including preparation and live operations.',
      'Separate guaranteed creator compensation from performance-based bonuses.',
      'Audience payments should be optional and tied to clear value.',
      'Evaluate contribution per episode before assuming bigger audiences mean profit.',
    ],
    markdown: `A live interactive show can attract viewers and still lose money. Audience attention has value, but producing a program also requires preparation, hosting, streaming, moderation, rewards, and distribution. Sustainable economics begin by making both sides of that equation visible.

There is no single revenue model for creator-driven entertainment. A sponsored episode, a paid event, a membership channel, and a free community show make money in different ways. Each should be evaluated against the costs it actually creates.

## Count the full cost of a show

Separate the costs into work that happens before the stream and work that happens during and after it:

- **Preparation:** concept development, writing, rehearsal, assets, and creator coordination.
- **Live production:** creator time, technical operations, streaming, model or media generation, and moderation.
- **Audience value:** prizes, perks, paid access, or materials that viewers receive.
- **Distribution:** editing, clips, promotion, and rights management after the live episode.

Then define the unit you are evaluating: one episode, one show season, or one audience cohort. A format that is expensive to invent but inexpensive to repeat may have poor first-episode economics and strong season economics. A one-off event cannot be evaluated on that same basis.

## Match revenue to the value delivered

Potential revenue can come from sponsorship, ticketed access, memberships, advertising, audience contributions, licensing, or a platform share. These sources are not interchangeable. A sponsor may pay for a defined placement or audience outcome; a viewer may pay for access or participation; a licensee may pay for the right to reuse a format.

Show the audience what a payment changes. A voluntary contribution can support a goal or unlock a shared benefit, but it should not imply that paying viewers own the story or can buy a guaranteed outcome unless that is truly part of the format. Paid participation should be clear, bounded, and easy to decline.

## Pay creators with a clear base and a fair upside

Creators take on preparation and performance work whether or not the audience converts. A guaranteed fee should cover the agreed scope. A bonus can reward a measurable outcome such as qualified referrals, paid attendance, or a sponsor-defined action, provided the measurement and cap are agreed in advance.

Purely performance-based pay shifts too much risk to creators and can encourage behavior that harms audience trust. A flat fee alone may also fail to recognize exceptional results. A hybrid can work when the creator knows the minimum, the target, the measurement window, and the payout date before agreeing.

## Use a simple contribution model

For each episode, calculate:

**Episode contribution = attributable revenue − direct episode costs**

Estimate revenue by source and use conservative assumptions for audience size, conversion, repeat purchase, and sponsor value. Compare scenarios rather than forecasting a single optimistic outcome. Include low, expected, and high cases for audience reach and conversion, and show which assumptions drive the result.

Do not treat views or chat messages as revenue. They become economically useful when there is evidence they improve sponsor value, repeat attendance, voluntary spending, or another outcome the business can measure.

## Let evidence choose what scales

Test one monetization path at a time when possible. Record the cost to produce and distribute an episode, the creator’s effective compensation, the share of viewers who take the paid action, and how many return. If an episode cannot cover its direct costs yet, identify whether it is acquiring a measurable future audience or building reusable material. Do not label a loss as an investment without stating what future value it is expected to create.

Interactive entertainment becomes a marketplace when creators, audiences, and rights-holders can each see what they contribute and what they receive. The economics are strongest when that exchange is understandable before the show begins.`,
    faqs: [
      {
        question: 'What costs should an interactive show include?',
        answer:
          'Include creative preparation, creator fees, live operations, streaming and generation, moderation, audience rewards, and post-show distribution.',
      },
      {
        question: 'Should creators be paid based on performance?',
        answer:
          'A guaranteed fee should cover agreed work. A clearly defined bonus can reward measurable outcomes, but paying only for performance can transfer too much risk to creators.',
      },
      {
        question: 'How do you calculate whether a show is profitable?',
        answer:
          'Subtract direct episode costs from revenue attributable to that episode, then evaluate audience conversion, repeat behavior, and costs across conservative scenarios.',
      },
      {
        question: 'Can audience participation generate revenue?',
        answer:
          'It can support sponsorship, paid access, memberships, or voluntary contributions when viewers understand the value and the payment does not misrepresent control over the show.',
      },
    ],
    related: [
      'creator-fit-interactive-entertainment',
      'measure-live-interactive-entertainment',
      'creator-led-channels',
    ],
  },
  {
    title: 'How to Measure Live Interactive Entertainment',
    slug: 'measure-live-interactive-entertainment',
    definition:
      'Measuring live interactive entertainment means following the audience from discovery through participation, visible consequence, return, and economic outcome. Views, clicks, and watch time show reach and attention; they do not explain whether viewers influenced the experience or came back. A useful measurement plan defines each stage and compares it across similar episodes.',
    excerpt:
      'Track the full audience journey—from discovery to participation, return visits, and measurable outcomes.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'economics',
    priority: 5,
    tags: [
      'interactive entertainment metrics',
      'audience engagement',
      'viewer retention',
      'live streaming analytics',
    ],
    seo: {
      metaTitle: 'How to Measure Live Interactive Entertainment',
      metaDescription:
        'Measure interactive shows beyond views with a practical framework for participation, visible consequences, return visits, and commercial outcomes.',
      keywords: [
        'interactive entertainment metrics',
        'audience engagement',
        'viewer retention',
        'live streaming analytics',
      ],
    },
    keyTakeaways: [
      'Measure exposure, participation, consequence, return, and commercial outcomes separately.',
      'Use denominators and time windows so metrics can be compared fairly.',
      'Report by episode, creator, format, and audience cohort where possible.',
      'Treat correlation as evidence to investigate, not proof of causation.',
    ],
    markdown: `A high view count can hide a weak interactive experience. The audience may have watched without seeing the participation prompt, ignored it, or left before the result appeared. To understand whether a format works, measure the full journey from discovery to return.

The same principle applies to creator campaigns: enrollment, completed work, clicks, views, and watch time each describe a different part of performance. For interactive shows, add the signals that explain whether viewers actually shaped what they watched.

## Build a five-stage measurement plan

### 1. Discovery

Track how people reached the episode: channel page, creator post, recommendation, referral link, or a clip. Use consistent campaign links and distinguish live viewers from on-demand viewers. Reach measures who had a chance to watch, not who was engaged.

### 2. Attention

Measure average viewing time, completion, and the point where viewers leave. Compare these measures with the show’s structure: did viewers stay through the participation window and its payoff? Watch time can indicate attention, but it cannot show why people stayed.

### 3. Participation

Define participation for the format: voting, submitting, predicting, contributing, or joining a shared goal. Track unique participants and participation rate: the number of viewers who took part divided by viewers who were actually exposed to the prompt. If exposure is unknown, say so; using total reach as the denominator can understate or distort the rate.

### 4. Consequence and return

Record whether audience input produced a visible result, how quickly the show responded, and whether participants returned for a later episode. Returning participants can be a stronger signal of habit than total interactions in one stream.

### 5. Commercial outcome

Track the outcomes that matter to the business: ticket purchase, membership, sponsor action, referral, subscription, or another defined conversion. Report the measurement window and attribution method. Views are not sales, and correlation between participation and a purchase does not establish that participation caused the purchase.

## Compare like with like

Break results down by episode, creator, format, source, and audience cohort when the sample is large enough to make the comparison meaningful. A new show and a mature channel have different baselines. A creator with a small community may generate stronger participation per viewer than a larger creator with more passive reach.

Keep the main definitions stable. If the team changes what counts as an active participant, annotate the change rather than comparing the new measure directly with the old one. Pair counts with rates and show the sample size.

## Use reporting to make a decision

Before a season begins, choose one primary outcome and a few supporting measures. For example, a pilot might aim to increase the share of viewers who participate and return, while also tracking episode cost and sponsor actions. Review the results with the creator and production team after each episode.

When a metric changes, ask what changed in the experience: the prompt, host, timing, audience, or payoff. Use the next episode to test one explanation. A dashboard can point to a question; it cannot answer the question by itself.

The goal is not to measure every interaction. It is to learn which formats attract the right audience, make participation worth the effort, and give people a reason to come back.`,
    faqs: [
      {
        question: 'Which metrics matter for interactive streaming?',
        answer:
          'Track discovery, attention, unique participants, participation rate among viewers exposed to the prompt, visible consequences, returning viewers, and relevant conversions.',
      },
      {
        question: 'Is watch time enough to measure engagement?',
        answer:
          'No. Watch time indicates attention but does not show whether viewers participated or influenced the program.',
      },
      {
        question: 'How should participation rate be calculated?',
        answer:
          'Divide unique viewers who took part by the viewers known to have seen the participation prompt during its active window.',
      },
      {
        question: 'Do higher participation rates prove that a show is better?',
        answer:
          'Not by themselves. Compare audience, format, sample size, retention, and outcomes; treat a correlation as a prompt for further testing.',
      },
    ],
    related: [
      'audience-participation-in-live-entertainment',
      'interactive-entertainment-economics',
      'evergreen-live-interactive-shows',
    ],
  },
  {
    title: 'Evergreen Content for Live Interactive Entertainment',
    slug: 'evergreen-live-interactive-shows',
    definition:
      'Evergreen content for live interactive entertainment is material that remains useful or compelling after the broadcast ends. A live episode can continue to attract viewers through a clear recap, searchable highlights, creator commentary, and updates that explain how audience choices changed the experience. The strongest formats plan for this second life without making the live event feel like an advertisement for clips.',
    excerpt:
      'Make live interactive shows discoverable after the stream with recaps, searchable highlights, and meaningful updates.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'workflow-operations',
    priority: 6,
    tags: ['evergreen content', 'live streaming', 'creator content', 'interactive storytelling'],
    seo: {
      metaTitle: 'Evergreen Content for Live Interactive Shows',
      metaDescription:
        'Plan recaps, highlights, and updates that help interactive live shows remain discoverable and understandable after the broadcast ends.',
      keywords: [
        'evergreen content',
        'live streaming',
        'creator content',
        'interactive storytelling',
      ],
    },
    keyTakeaways: [
      'Plan an afterlife for each episode before the live show begins.',
      'A clip needs enough context to explain the choice, stakes, and payoff.',
      'Keep interactive outcomes and audience contributions visible in replays.',
      'Update older material when its rules or story context change.',
    ],
    markdown: `A live show disappears quickly if the only record is a long replay. New viewers may not know where to begin, what the audience decided, or why a moment mattered. A well-designed interactive format creates useful material that can continue to attract and inform viewers after the broadcast.

This does not mean every show should be engineered for short clips. It means the creator and producer should know what a replay, recap, or highlight will need in order to make sense to someone who was not there live.

## Design for a second life

Before the episode, identify the moments that will help a future viewer understand it: the premise, the choice, the result, and the next question. The live experience should still work as a complete event, but the production plan can make those moments easier to find afterward.

Useful formats include:

- A concise recap that explains the current story and the audience’s last decision.
- Searchable guides or creator commentary that answer questions raised during the show.
- Highlights that show both the participation prompt and its consequence.
- Follow-up episodes that revisit a prior choice or show its effect.
- Short clips adapted for the platforms where a creator’s audience already spends time.

## Give clips enough context

A moment can be exciting to people who watched live and confusing to everyone else. A useful highlight makes the question clear, shows what viewers could do, and includes enough of the result to deliver a payoff. If the consequence happens later, add a brief explanation rather than implying that a vote directly caused an outcome it did not control.

Keep the creator’s voice in the edit. The aim is to help people discover the experience, not to flatten every format into the same promotional montage. Different platforms need different framing, length, captions, and calls to action.

## Preserve the audience’s contribution

When a choice carries forward, record what the audience chose and how the show responded. A replay can include a short preface; a new episode can open with the result. This makes the community’s contribution legible and gives returning viewers a reason to care about what comes next.

Be careful with edits. A clip should not remove the rule or context that made an outcome fair. If the audience chose between options, show what those options were. If the creator made the final decision, say so. Trust is part of the content’s long-term value.

## Keep useful material current

Some topics stay useful: a format explanation, a creator’s guide to the world, a character profile, or an overview of how viewers can participate. Other material goes stale when rules, tools, or story state change. Set a simple review habit for pages and videos that continue to receive traffic.

Use audience questions to find the next evergreen topic. Repeated confusion may point to a missing explainer. A popular moment may deserve a deeper creator breakdown. A choice that divided the audience may become a follow-up episode.

## Measure discovery after the live event

Track replay views, search and referral sources, completion, subscriptions or follows, and whether replay viewers later attend a live episode. Compare the effort spent making each asset with the audience it continues to bring in. That evidence helps decide what is worth repeating.

An interactive show’s story can continue after the stream. The best after-show material makes the original experience easier to discover, easier to understand, and more rewarding to revisit.`,
    faqs: [
      {
        question: 'What is evergreen content for a live show?',
        answer:
          'It is a recap, highlight, guide, or follow-up that remains useful or compelling after the original broadcast.',
      },
      {
        question: 'How can an interactive show make clips understandable?',
        answer:
          'Include the premise, the audience action, the stakes, and the visible result so a new viewer can follow the moment.',
      },
      {
        question: 'Should every livestream be edited into short videos?',
        answer:
          'No. Choose the formats that fit the creator and audience, and compare the production effort with ongoing discovery and return.',
      },
      {
        question: 'When should evergreen material be updated?',
        answer:
          'Update it when its instructions, rules, creator details, or story context no longer match the current experience.',
      },
    ],
    related: [
      'creator-led-channels',
      'measure-live-interactive-entertainment',
      'production-playbook-interactive-shows',
    ],
  },
  {
    title: 'A Production Playbook for Interactive Live Shows',
    slug: 'production-playbook-interactive-shows',
    definition:
      'A production playbook for an interactive live show gives creators and producers a shared plan for the premise, audience actions, show timing, moderation, sponsor commitments, and episode handoffs. It keeps the live experience understandable while leaving room for the host to improvise. A compact brief and a repeatable run of show can improve consistency without turning the program into a script.',
    excerpt:
      'Use a concise show brief, repeatable segments, clear participation rules, and a post-show review to produce stronger live formats.',
    publishedAt: '2026-12-08T11:00:00Z',
    updatedAt: '2026-12-08T11:00:00Z',
    cluster: 'workflow-operations',
    priority: 7,
    tags: [
      'live production',
      'interactive show production',
      'creator workflow',
      'creative operations',
    ],
    seo: {
      metaTitle: 'A Production Playbook for Interactive Live Shows',
      metaDescription:
        'Plan interactive live shows with a concise creative brief, clear audience rules, a flexible run of show, and a useful post-show review.',
      keywords: [
        'live production',
        'interactive show production',
        'creator workflow',
        'creative operations',
      ],
    },
    keyTakeaways: [
      'A short brief should explain the premise, audience role, stakes, and payoff.',
      'A run of show needs clear participation windows and transitions, not a line-by-line script.',
      'Creators need room to improvise inside transparent production and moderation rules.',
      'A consistent post-show review helps improve the next episode and preserve useful decisions.',
    ],
    markdown: `Interactive shows ask production teams to coordinate two things at once: a program that moves forward and an audience that can influence it. If the creator is unclear about the rules, or the audience cannot tell when its input matters, the show loses momentum.

A compact production playbook helps everyone share the same plan. It should keep the important decisions visible without scripting away the creator’s voice.

## Write a one-page show brief

Answer these questions before production begins:

- What is the premise and what does a new viewer need to know?
- Who is the host, and what makes this format feel like them?
- What can the audience change, contribute, or help achieve?
- When does participation open and close, and how is the result determined?
- What is the payoff for this episode, and what might carry into the next one?
- What sponsor, rights, safety, and moderation rules must be followed?

If the answers are hard to explain simply, resolve the confusion before adding more production detail. The brief should fit the creator’s working style and give the production team a shared reference.

## Plan a flexible run of show

Use a stable sequence that can accommodate unexpected audience responses:

1. Welcome viewers and establish the premise.
2. Explain the stakes and the available participation.
3. Open the interaction and give people time to respond.
4. Confirm the result and show its effect.
5. Close the episode with a recap and a reason to return.

The timing can change, but the audience should understand where it is in the experience. If a submission is delayed or a poll fails, have a fallback that keeps the episode moving and explain what happened.

## Define responsibilities before going live

Decide who watches audience submissions, who handles technical issues, who confirms a result, and who can pause the show. The host should not have to run the story, read every message, and resolve disputes at once.

For sponsored episodes, confirm the brief, placement, approval points, and usage rights before recording or going live. Explain which creative choices remain with the creator. This prevents late changes from weakening the show or creating a surprise for the audience.

## Prepare creators and audience members

Give creators the schedule, format, interaction rules, payment terms, and contact path for production questions. Make any rewards and eligibility criteria clear before work starts. For the audience, explain the interaction in plain language at the moment it matters; do not assume a newcomer has read a landing page.

Run a short rehearsal with the actual interaction. Check that the host can explain it, the result can be displayed, and the show has a next beat after the decision. A rehearsal should reveal confusing steps, not remove every spontaneous moment.

## Keep a useful record after the episode

After the show, note the approved format version, what changed, what the audience chose, where viewers lost the thread, and which materials are useful for the next episode. Share a short recap with the creator while the details are fresh.

Review a few measures with the team: participation, consequence visibility, viewer return, completion, production cost, and any sponsor or audience outcome. Choose one improvement to test next time. A consistent review turns each episode into a better starting point for the next one.

Good production does not make an interactive show feel controlled. It gives creators and audiences enough clarity to take risks together.`,
    faqs: [
      {
        question: 'What belongs in an interactive show brief?',
        answer:
          'The premise, creator role, audience actions, rules and timing, episode payoff, sponsor commitments, rights, and moderation requirements.',
      },
      {
        question: 'Does an interactive show need a full script?',
        answer:
          'Usually it needs a clear run of show and participation rules, while leaving the host room to respond naturally.',
      },
      {
        question: 'What should a team rehearse?',
        answer:
          'Practice the audience prompt, result display, transitions, moderation handoffs, and a fallback if the interaction or technology fails.',
      },
      {
        question: 'What should be reviewed after each episode?',
        answer:
          'Review audience understanding, participation, visible consequences, retention, production cost, and one improvement to test in the next episode.',
      },
    ],
    related: [
      'audience-participation-in-live-entertainment',
      'evergreen-live-interactive-shows',
      'creator-led-channels',
    ],
  },
]

async function publish() {
  if (!process.env.SANITY_API_TOKEN) throw new Error('SANITY_API_TOKEN is not configured')
  const existing = await client.fetch('*[_type == "blogPostDocument"]{_id, "slug": slug.current}')
  const slugToId = new Map(existing.map((doc) => [doc.slug, doc._id]))
  const postBySlug = new Map(posts.map((post) => [post.slug, post]))

  for (const post of posts) {
    const {markdown, related, ...fields} = post
    const document = {
      _type: 'blogPostDocument',
      status: 'published',
      ...fields,
      slug: {_type: 'slug', current: fields.slug},
      authors: [{name: 'Portals Editorial', role: 'Interactive entertainment research'}],
      body: portableText(markdown),
    }
    const currentId = slugToId.get(post.slug)
    const result = currentId
      ? await client.patch(currentId).set(document).commit()
      : await client.create(document)
    slugToId.set(post.slug, result._id)
    console.log(`${currentId ? 'updated' : 'published'} ${post.slug}`)
  }

  for (const post of posts) {
    const refs = post.related
      .map((slug) => postBySlug.get(slug))
      .filter(Boolean)
      .map((relatedPost) => ({_type: 'reference', _ref: slugToId.get(relatedPost.slug)}))
    await client.patch(slugToId.get(post.slug)).set({relatedPosts: refs}).commit()
  }
}

function preview() {
  const rendered = posts.map((post) => {
    const takeaways = post.keyTakeaways.map((item) => `- ${item}`).join('\n')
    const faqs = post.faqs
      .map((item) => `### ${item.question}\n\n${item.answer}`)
      .join('\n\n')
    return [
      `# ${post.title}`,
      `**Slug:** \`${post.slug}\`  `,
      `**Topic:** ${post.cluster}  `,
      `**Search title:** ${post.seo.metaTitle}  `,
      `**Search description:** ${post.seo.metaDescription}  `,
      `**Keywords:** ${post.seo.keywords.join(', ')}`,
      '',
      `> ${post.definition}`,
      '',
      `**Excerpt:** ${post.excerpt}`,
      '',
      '## Key takeaways',
      takeaways,
      '',
      '## Article',
      post.markdown,
      '',
      '## FAQs',
      faqs,
    ].join('\n')
  })
  console.log(rendered.join('\n\n---\n\n'))
}

if (process.argv.includes('--preview')) {
  preview()
} else {
  publish().catch((error) => {
    const message = error instanceof Error ? error.message : 'Unknown Sanity publishing error'
    console.error(`Interactive blog publishing failed: ${message}`)
    process.exitCode = 1
  })
}
