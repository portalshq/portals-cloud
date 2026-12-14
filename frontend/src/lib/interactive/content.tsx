import React, { type ReactNode } from 'react'
import { cdnImageUrl } from '@/lib/cdn'

export type LinkAction = {
  readonly href: string
  readonly analyticsLabel: string
  readonly analyticsIntent?: string
}

export type FormatAvailability = 'pilot-ready' | 'concept'

export type InteractiveFormat = {
  readonly id: 'interactive-stories' | 'live-shows' | 'brand-experiences'
  readonly index: string
  readonly title: string
  readonly shortTitle: string
  readonly tagline: string
  readonly description?: string
  readonly buyers?: string
  readonly statusLabel?: string
  readonly availability: FormatAvailability
  readonly analyticsLabel: string
  readonly ctaAppearance?: 'default' | 'plain' | 'interactive'
  readonly ctaHref: string
  readonly imageSrc: string
  readonly imageAlt: string
  readonly mechanics: readonly string[]
  readonly placement?: string
}

export type EcosystemOffering = {
  readonly id: 'interactive' | 'production' | 'px'
  readonly index?: string
  readonly name: string
  readonly role?: string
  readonly headline?: string
  readonly description: string
  readonly analyticsLabel: string
  readonly href: string
  readonly accent?: string
  readonly image?: string
}

export type ProcessStepItem = {
  readonly index: string
  readonly title: string
  readonly description: string
}

export type InteractiveUseCase = {
  readonly index: string
  readonly segment: string
  readonly headline: string
  readonly proposition: string
  readonly exampleApplication: string
}

export type InteractiveFaqItem = {
  readonly question: string
  readonly answer: string
}

export type JournalTheme = {
  readonly index: string
  readonly theme: string
  readonly exampleHeadline: string
  readonly summary: string
}

export type CrossAwarenessPlacement = {
  readonly context: string
  readonly label: string
  readonly message: ReactNode
  readonly analyticsLabel: string
  readonly href: string
}

export const INTERACTIVE_FORMATS: readonly InteractiveFormat[] = [
  {
    id: 'interactive-stories',
    index: '01',
    title: 'Interactive Entertainment',
    shortTitle: 'Interactive Story Episodes',
    tagline: 'Stories shaped by audience decisions.',
    // description:
    //   'Give viewers a direct role in the narrative. Introduce meaningful choices, persistent character state, and shared outcomes across episodic releases.',
    // buyers: 'Animation studios, filmmakers, IP owners, and narrative creators.',
    statusLabel: 'Launch now',
    availability: 'pilot-ready',
    analyticsLabel: 'Launch your channel',
    ctaAppearance: 'interactive',
    // ctaHref: '/interactive/pilot?format=interactive-stories',
    ctaHref: '/account',
    imageSrc: '/eye-candy/optimized/dua-orbit-station-coat.webp',
    imageAlt: 'Cinematic narrative character standing inside an orbital station scene',
    placement: 'top',
    mechanics: [
      'Timed collective voting windows that branch the active scene',
      'Persistent character and location continuity backed by approved assets',
      'Producer-controlled pacing with automatic fallback outcomes',
    ],
  },
  // {
  //   id: 'live-shows',
  //   index: '02',
  //   title: 'Live Participatory Shows',
  //   shortTitle: 'Live Participatory Shows',
  //   tagline: 'Live entertainment built around the audience.',
  //   // description:
  //   //   'Create recurring live formats where people vote, decide, compete, or steer a shared moment together in real time.',
  //   // buyers: 'Digital studios, creators with communities, and entertainment production teams.',
  //   statusLabel: 'Coming Early 2027',
  //   availability: 'concept',
  //   analyticsLabel: 'Explore the concept',
  //   ctaHref: '/interactive/formats#live-shows',
  //   ctaAppearance: 'plain',
  //   imageSrc: '/eye-candy/optimized/station-emergency.webp',
  //   imageAlt: 'High-contrast red-lit live stage environment inside a transit hall',
  //   mechanics: [
  //     'Collective challenges and live audience-driven show beats',
  //     'Moderated viewer prompts and credited direction moments',
  //     'Exportable post-session participation and completion summaries',
  //   ],
  // },
  {
    id: 'brand-experiences',
    index: '03',
    title: 'Interactive Brand Experiences',
    shortTitle: 'Interactive Brand Experiences',
    tagline: 'Turn campaigns into experiences.',
    // description:
    //   'Invite audiences into a product reveal, branded story, or live campaign moment where collective participation shapes what unfolds.',
    // buyers: 'Creative agencies, brand entertainment divisions, and experiential marketing teams.',
    statusLabel: 'Spring 2027',
    availability: 'concept',
    analyticsLabel: 'Explore formats',
    ctaAppearance: 'plain',
    ctaHref: '/interactive/formats#brand-experiences',
    imageSrc: '/eye-candy/optimized/orbit-product.webp',
    imageAlt: 'Sculptural dark product artifact illuminated with warm amber rim light',
    mechanics: [
      'Guided brand reveal sequences with predefined audience decision moments',
      'Brand-safe approved asset releases with operator override controls',
      'Post-event engagement reporting tied to decision windows',
    ],
  },
] as const

export const PLATFORM_PILLARS = [
  {
    index: '01',
    title: 'Production memory',
    description:
      'Persistent characters, worlds, approved assets, versions, and sign-off provenance stay linked across episodes.',
  },
  {
    index: '02',
    title: 'Interactive runtime',
    description:
      'Timed decision windows, validated audience actions, shared state transitions, and deterministic fallbacks.',
  },
  {
    index: '03',
    title: 'Repeatable formats',
    description:
      'Reusable episode structures that creative teams can customize and launch within a predictable budget.',
  },
] as const

export const ECOSYSTEM_OFFERINGS: readonly EcosystemOffering[] = [
  {
    id: 'interactive',
    // index: '01',
    name: 'interactive entertainment',
    // role: 'Audience-facing experiences',
    // headline: 'Create experiences audiences can influence.',
    description:
      'Build and run live interactive entertainment using the toolkit for programmable content.',
    analyticsLabel: 'Explore Interactive',
    href: '/interactive',
    accent: `
    overflow-hidden transition-all border border-[var(--interactive-coral)]/50 hover:border-[var(--interactive-coral)]

    before:content-[''] before:pointer-events-none before:absolute before:inset-0 before:z-[1]
  before:bg-[radial-gradient(circle_at_top_right,var(--interactive-navy-surface),transparent_100%)]
  before:opacity-100 before:transition-opacity before:duration-[500ms]
  group-hover:before:opacity-50

  after:content-[''] after:pointer-events-none after:absolute after:inset-0 after:z-[2]
  after:bg-[radial-gradient(circle_at_top_right,var(--interactive-coral),transparent_100%)]
  after:opacity-0 after:transition-opacity after:duration-[500ms]
  group-hover:after:opacity-100
    `
  },
  {
    id: 'production',
    // index: '02',
    name: 'portals production',
    // role: 'Production infrastructure',
    // headline: 'Keep creative production moving.',
    description:
      'Project history, approvals, production context, and creative workflows for modern creative teams.',
    analyticsLabel: 'Explore Production',
    href: '/production',
    accent: `
    border border-white/50 bg-white/20 backdrop-blur-[12px] hover:
border-white hover:bg-white/25
`
  },
  {
    id: 'px',
    // index: '03',
    name: 'px',
    // role: 'Open entity foundation',
    // headline: 'Media production for agents.',
    description:
      'Your AI agents and creative tools into one persistent multimedia project.',
    analyticsLabel: 'Explore PX',
    href: '/px',
    accent: `
    bg-[var(--color-px-primary)] text-black
`
  },
] as const

export const HOMEPAGE_PROCESS_STEPS: readonly ProcessStepItem[] = [
  {
    index: '01',
    // title: 'Imagine',
    title: 'world creation',
    description: 'Start with a story, show, audience, or branded experience.',
  },
  {
    index: '02',
    // title: 'Produce',
    title: 'channel creation',
    description:
      'Configure content and interactions around a supported format.',
  },
  {
    index: '03',
    // title: 'Go Live',
    title: 'distribution',
    description:
      // 'Users discover interactive experiences where participation influences the outcome.',
      'Users discover interactive experiences.',
  },
  {
    index: '04',
    // title: 'Evolve',
    title: 'monetization',
    description:
      'Reward fans, review session analytics, and explore new revenue streams.',
  },
] as const

export const INTERACTIVE_USE_CASES: readonly InteractiveUseCase[] = [
  {
    index: '01',
    segment: 'AI-native studios and creative agencies',
    headline: 'Next-generation entertainment formats without developer costs.',
    proposition:
      'Package a fixed-scope interactive episode for client campaigns or original pitches using an existing supported template.',
    exampleApplication: 'Interactive product reveal or episodic client showcase.',
  },
  {
    index: '02',
    segment: 'Independent digital production studios',
    headline: 'Pilot an original live interactive show on a predictable budget.',
    proposition:
      'Test whether an audience participates in a story concept before committing to a multi-episode production build.',
    exampleApplication: 'Pilot episode with two live audience decision points.',
  },
  {
    index: '03',
    segment: 'Creators with established communities',
    headline: 'Turn passive viewers into participants in a shared story.',
    proposition:
      'Give an existing audience meaningful choices that steer characters and scenes during scheduled live sessions.',
    exampleApplication: 'Scheduled community episode with live collective voting.',
  },
  {
    index: '04',
    segment: 'Brand entertainment teams',
    headline: 'Test audience participation inside a live campaign moment.',
    proposition:
      'Keep every visual asset approved and brand-safe while giving audiences a real stake in how a launch unfolds.',
    exampleApplication: 'Live launch experience with brand-approved story branches.',
  },
] as const

export const INTERACTIVE_FAQS: readonly InteractiveFaqItem[] = [
  {
    question: 'Do we need developers?',
    answer:
      'No developers are required for the supported Interactive Pilot template. Portals guides setup and session execution with your creative team; custom integrations or bespoke interaction mechanics are scoped separately.',
  },
  {
    question: 'Can we use our own characters, stories, and creative assets?',
    answer:
      'Yes. You can bring your own characters, scenes, and creative assets provided they meet technical format requirements and you hold the appropriate rights to use them.',
  },
  {
    question: 'Is this a subscription?',
    answer:
      'No. The Interactive Pilot is a one-time $1,500 engagement with no annual contract and no required Portals Production subscription.',
  },
  {
    question: 'What does the pilot include?',
    answer:
      'The pilot includes one interactive experience built on an existing Portals format, one guided setup and creative briefing, up to two predefined audience decision moments, one rehearsal, one live session, client-supplied or pre-approved production assets, a post-event engagement report, and defined email support during the pilot.',
  },
  {
    question: 'How many people can participate?',
    answer:
      'Target audience capacity is confirmed during pilot onboarding based on your format and session schedule. We publish hard concurrency guarantees only after format-specific load testing.',
  },
  {
    question: 'Can we run multiple episodes?',
    answer:
      'Yes. Teams that want recurring episodes after a pilot can move into a separately scoped recurring channel program or custom production agreement.',
  },
  {
    question: 'Do we need Portals Production?',
    answer:
      'No. Interactive Channels and Portals Production are independently purchasable offerings. You can run an Interactive Pilot without adopting the production repository.',
  },
  {
    question: 'Who owns the resulting creative work?',
    answer:
      'Ownership, licensing, and usage rights for client-supplied assets and session outputs are defined explicitly in the interactive service agreement prior to kickoff.',
  },
] as const

export const BEARS_EXPERIENCE = {
  slug: 'bears',
  title: 'Bears',
  statusBadge: 'Reference prototype · interactive simulation on page',
  subtitle: 'An interactive entertainment experiment.',
  summary:
    'Built on Portals to test how persistent characters, a shared world, and timed collective audience decisions come together inside one live channel room.',
  mechanics: [
    {
      index: '01',
      name: 'Collective story choices',
      spec: '2 options · 20s decision window · 120s cadence',
      description:
        'Viewers choose between two narrative directions. The winning choice updates shared session state and determines what unfolds next.',
    },
    {
      index: '02',
      name: 'Audience direction guides',
      spec: 'Open prompt window · credited on-screen beats',
      description:
        'During scheduled guide windows, participants can propose a story beat. Moderated selections are acknowledged directly in the session.',
    },
    {
      index: '03',
      name: 'Operator controls & fallbacks',
      spec: 'Producer start/stop · deterministic fallback',
      description:
        'Producers control session timing and retain moderation and recovery overrides, with automatic fallback paths if participation drops.',
    },
  ],
  pxEntities: [
    { uri: 'px://bears/character/papa', role: 'Lead character · persistent visual sheet' },
    { uri: 'px://bears/character/atlas', role: 'Ensemble character' },
    { uri: 'px://bears/character/bramble', role: 'Ensemble character' },
    { uri: 'px://bears/character/canopy', role: 'Ensemble character' },
    { uri: 'px://bears/character/flora', role: 'Ensemble character' },
    { uri: 'px://bears/character/sunny', role: 'Ensemble character' },
    { uri: 'px://bears/location/forest', role: 'Primary world location' },
  ],
  honestProof: {
    stage: 'Level 1 — Working product proof',
    summary:
      'Bears runs as a real Portals channel application backed by persistent PX entities, timed audience choices, and shared session state. The interactive preview on this page is a clearly labeled simulation of that choice-to-outcome loop so you can test the mechanics immediately without waiting for a live broadcast window.',
    note: 'Live session attendance and engagement figures will be published here only after measured public and pilot sessions are recorded.',
  },
  productionFlow: [
    {
      stage: 'Production memory',
      detail: 'Approved character sheets and location references live as persistent PX entities.',
    },
    {
      stage: 'Approved release',
      detail: 'Each episode binds an immutable asset manifest to explicit interaction rules.',
    },
    {
      stage: 'Interactive runtime',
      detail: 'Validated audience votes update shared state and drive the next scene.',
    },
    {
      stage: 'Session archive',
      detail: 'Decision history and participation telemetry inform subsequent episodes.',
    },
  ],
} as const

export const INTERACTIVE_JOURNAL_THEMES: readonly JournalTheme[] = [
  {
    index: '01',
    theme: 'Format exploration',
    exampleHeadline: 'What makes an interactive episode different from a livestream?',
    summary:
      'Dissecting participation mechanics, pacing, and why meaningful cause-and-effect beats superficial chat polls.',
  },
  {
    index: '02',
    theme: 'Production practice',
    exampleHeadline: 'How to design an audience decision that meaningfully changes a story',
    summary:
      'Practical blueprints for bounding narrative branches, keeping visual continuity intact, and budgeting live episodes.',
  },
  {
    index: '03',
    theme: 'Industry and opportunity',
    exampleHeadline: 'What live voting and interactive-streaming experiments reveal',
    summary:
      'Signals from broadcast platforms, live events, and independent studios building repeatable participatory formats.',
  },
] as const

export const CROSS_AWARENESS_PLACEMENTS: Record<
  'interactiveLanding' | 'interactiveDemo' | 'productionPlatform',
  CrossAwarenessPlacement
> = {
  interactiveLanding: {
    context: 'Interactive landing page',
    label: 'Powered by Portals production infrastructure',
    message:
      'Need version control, asset provenance, and distributed workflow memory for your creative team—with or without interactive broadcasting?',
    analyticsLabel: 'Explore Portals Production',
    href: '/production',
  },
  interactiveDemo: {
    context: 'Bears showcase',
    label: 'Explore how this experience was produced',
    message:
      'Bears draws its characters and world continuity from persistent PX entities and Portals Production memory.',
    analyticsLabel: 'Explore Portals Production',
    href: '/production-memory',
  },
  productionPlatform: {
    context: 'Production platform',
    label: 'See what teams are building with portals',
    message: <>Turn campaigns, characters, and worlds into <span className="text-[var(--interactive-coral)]">interactive experiences</span> for live audiences.</>,
    analyticsLabel: 'Explore Live Interactive',
    href: '/interactive',
  },
} as const

export const HOMEPAGE_CONTENT = {
  hero: {
    headlineSansBefore: 'adaptive entertainment that earns every fan',
    subheadline:
      'Build and watch on the creator-driven interactive entertainment network.',
      primaryCta: {
        href: '/interactive',
        analyticsLabel: 'Get started',
        analyticsIntent: 'interactive_intent',
      },
      secondaryCta: {
        target: '_blank',
        href: 'https://channels.portals.works',
        analyticsLabel: `See what's on`,
        analyticsIntent: 'channels_discovery',
      },
      // supportingLine: 'Portals builds live interactive experiences where audiences participate in what happens next—and the production technology creative teams need to bring them to life.',
      // footnote: 'Interactive functionality and live-session availability are identified within each experience.',
  },
  shift: {
    // headline: <>our full-stack approach<br/>to interactive entertainment.</>,
    headline: <>The premier <br className="md:hidden"/>creator-driven <br className="hidden md:block"/>interactive entertainment network.</>,
    // lead: 'We build creator-powered experiences at the frontier of entertainment.',
    // lead: "We’re building the premier creator-driven interactive entertainment network.",
    // traditional: {
    //   analyticsLabel: 'Traditional media',
    //   headline: 'The audience watches.',
    //   description: 'The story follows a predetermined sequence from opening frame to credits.',
    // },
    // interactive: {
    //   analyticsLabel: 'Interactive media',
    //   headline: 'The audience participates.',
    //   description: 'Audience decisions influence the shared experience as it unfolds.',
    // },
  },
  showcase: {
    contextLabel: 'Showcase',
    headline: "Watch, and participate.",
    description:
      // 'See what happens when a story responds to the people watching it. Try a simulated decision from Bears—an original Portals prototype—to see how audience input shifts the scene.',
      'Audiences interact with shows in subtle and dramatic ways.',
    primaryCta: {
      href: '/interactive/channels/bears',
      analyticsLabel: "See what's on",
      analyticsIntent: 'bears_showcase',
    },
    // secondaryCta: {
    //   href: '/interactive#how-it-works',
    //   analyticsLabel: 'How it works',
    //   analyticsIntent: 'interactive_how_it_works',
    // },
    // footnote: 'Interactive functionality and live-session availability are identified within each experience.',
  },
  formats: {
    // contextLabel: 'Ship New Formats',
    headline: "Launch something audiences haven't experienced before.",
    // description:
    //   'From episodic storytelling to live events and branded entertainment, Portals is building repeatable formats for collective participation.',
    cta: {
      href: '/interactive/formats',
      analyticsLabel: 'Explore Interactive Entertainment',
      analyticsIntent: 'interactive_formats',
    },
    // footnote: 'Available production formats and custom capabilities vary by project.',
  },
  ecosystem: {
    // contextLabel: 'One creative system',
    headline: 'From the first idea to the live experience.',
    description:
      'Create, publish, and host diverse interactive formats with in-network distribution.',
    // closing: 'One company. Multiple ways to create.',
    // conceptualNote:
    //   'Conceptual system view. Interactive Channels, Portals Production, and PX can each be adopted independently.',
  },
  howItWorks: {
    // contextLabel: 'Make something interactive',
    headline: 'Deliver your concept in new formats.',
    // description:
    //   'You bring the creative vision. Portals provides a practical, fixed-scope path to pilot it with a real audience.',
    // cta: {
    //   href: '/interactive/pilot',
    //   analyticsLabel: 'Start an Interactive Pilot',
    //   analyticsIntent: 'interactive_pilot',
    // },
    description:
      'Create, publish, and host diverse interactive formats with in-network distribution.',
    cta: {
      href: '/interactive/formats',
      analyticsLabel: 'Explore Interactive Entertainment',
      analyticsIntent: 'interactive_formats',
    },
  },
  productionFeature: {
    contextLabel: 'The infrastructure behind the experience',
    headline: 'Creative production, built for what comes next.',
    lead: 'Every ambitious experience begins with a production process. Characters evolve, assets change, teams collaborate, and versions multiply.',
    body: 'Portals Production helps creative teams preserve approved versions, prompts, provenance, and continuity across distributed workflows and AI-assisted pipelines.',
    primaryCta: {
      href: '/production',
      analyticsLabel: 'Explore the Production Platform',
      analyticsIntent: 'production_platform',
    },
    secondaryCta: {
      href: '/px',
      analyticsLabel: 'Discover PX',
      analyticsIntent: 'px_discovery',
    },
    footnote: 'Production tooling is available independently of Interactive Channels.',
  },
  journal: {
    contextLabel: 'Notes from the next medium',
    headline: 'The future of entertainment is being written now.',
    description:
      'Essays, format breakdowns, and observations on audience participation, live storytelling, and AI-native creative production.',
    primaryCta: {
      href: '/journal/interactive',
      analyticsLabel: 'Read the Journal',
      analyticsIntent: 'journal_interactive',
    },
    secondaryCta: {
      href: '/newsletter',
      analyticsLabel: 'Subscribe for Updates',
      analyticsIntent: 'newsletter_subscribe',
    },
    footnote: 'Ideas, experiments, and observations from the frontier of interactive media.',
  },
  finalCta: {
    // contextLabel: 'Build what comes next',
    headline: 'Ship next-generation entertainment experiences.',
    description:
      'A new kind of show. An interactive story. A live brand experience. Portals works with creative production teams to deliver next-generation experiences using the latest technologies.',
    primaryCta: {
      href: '/account',
      analyticsLabel: 'Launch your channel',
      analyticsIntent: 'interactive_conversion',
    },
    secondaryCta: {
      href: '/production',
      analyticsLabel: 'Explore Production Tools',
      analyticsIntent: 'production_discovery',
    },
    // secondaryCta: {
    //   href: 'https://channels.portals.works',
    //   label: (
    //     <>
    //       Watch channels
    //       <ArrowUpRight aria-hidden="true" size={18} strokeWidth={1.8} />
    //     </>
    //   ),
    //   analyticsIntent: 'channels_discovery',
    //   appearance: 'default',
    // },
    // supportingLine: 'For creators, studios, production companies, and brands.',
  },
} as const

export const INFRASTRUCTURE_LANDING_CONTENT = {
  hero: {
    headlineSansBefore: 'compute that scales with audience.',
    subheadline:
      '$0 cold compute cost means you only pay for airtime to live audiences.*',
    supportingLine: '*Subject to platform terms and conditions. Compute costs do not include platform AI usage. Other charges may apply.',
    primaryCta: {
      href: '/account',
      analyticsLabel: 'Launch your channel',
      analyticsIntent: 'interactive_conversion',
    },
    secondaryCta: {
      target: '_blank',
      href: 'https://channels.portals.works',
      analyticsLabel: 'See channels',
      analyticsIntent: 'channels_discovery',
    },
  },
}

export const INTERACTIVE_LANDING_CONTENT = {
  hero: {
    headlineSansBefore: 'entertainment your audience can change.',
    subheadline:
      <>Deploy stories, shows, and branded experiences into live interactive media. <br className="hidden lg:inline"/>Produce, pilot, and launch audience-driven entertainment on purpose-built interactive platforms. Built for teams scaling the next generation of interactive content.</>,
    primaryCta: {
      href: '/account',
      analyticsLabel: 'Launch now',
      analyticsIntent: 'interactive_conversion',
    },
    secondaryCta: {
      href: '#experience-proof',
      analyticsLabel: 'See it in action',
      analyticsIntent: 'interactive_demo_jump',
    },
  },
  features: [
    {heading: "Content Viewership",
      image: cdnImageUrl('group_screen.png'),
      description: "Capture deep audience engagement. Stream complex data narratives directly to user devices with high-definition quality."
    },
    {heading: "Audience Participation",
      image: cdnImageUrl('group_sofa.png'),
      description: "Bi-directional interaction pipelines. Process concurrent user touchpoints to direct content in real-time."
    },
    {
      heading: "Content Production",
      image: cdnImageUrl('group_activity.png'),
      description: "Launch agent-driven and author-driven tracks with administrative real-time controls."
    },
    {
      heading: "Stories & Streams (WIP)",
      image: cdnImageUrl('group_night.png'),
      description: "Distributed narrative nodes. Ensure continuity and persistent IP addressing across globally synchronized streaming clusters."
    },
  ],
  proof: {
    contextLabel: 'Experience the difference',
    headline: 'Watch a choice change what happens next.',
    description:
      'If the promise is that audiences influence entertainment, you should see cause and effect immediately. Step through a simulated two-beat decision loop modeled on Bears.',
    sequenceSteps: [
      '01 Audience watches the opening scene',
      '02 Experience opens a timed choice',
      '03 Viewers cast collective votes',
      '04 Shared session state updates',
      '05 Next scene unfolds from the result',
    ],
  },
  formats: {
    contextLabel: 'Explore the possibilities',
    headline: 'Configurable formats built for production budgets.',
    description:
      'Lead with one working, repeatable interactive story format today—and expand as your audience responds. We separate supported pilot templates from custom format concepts.',
  },
  howItWorks: {
    contextLabel: 'Our full-stack approach',
    headline: 'Go from creative concept to live broadcast.',
    description:
      'Bring your concept; preview a session, and launch your experience. No developers required.',
  },
  useCases: {
    // contextLabel: 'Built for your kind of production',
    headline: 'Built for AI-friendly creative teams expanding their media portfolios.',
    description:
      'Designed first for agile studios, agencies, independent producers, and creators who want to test participatory entertainment with a defined scope.',
  },
  finalCta: {
    contextLabel: 'Ready to create something interactive?',
    headline: 'Launch your first interactive experience with Portals.',
    description:
      'One fixed-price pilot. Clear deliverables. Real audience participation—without an annual commitment.',
    primaryCta: {
      href: '/account',
      analyticsLabel: 'Launch your channel',
      analyticsIntent: 'launch_channel',
    },
    secondaryCta: {
      href: '/interactive/infrastructure',
      analyticsLabel: 'Explore Infrastructure',
      analyticsIntent: 'explore_infrastructure',
    },
  },
} as const
