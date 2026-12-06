export const FAQ_CATEGORIES = [
  'general',
  'assessment',
  'pilot',
  'security',
] as const

export type FaqCategory = (typeof FAQ_CATEGORIES)[number]

export type FaqItem = {
  question: string
  answer: string
  categories: FaqCategory[]
}

export const faqs: FaqItem[] = [
  {
    question: 'What does a production workflow assessment measure?',
    answer:
      'It checks whether one live AI production loses capacity to context reconstruction, incorrect inputs, or approved production state that cannot transfer between creators. Your result identifies the capability most worth fixing first; it does not commit you to a pilot or meeting.',
    categories: ['assessment'],
  },
  {
    question: 'Is the assessment free?',
    answer:
      'Yes. The assessment and downloadable result are free.', 
    categories: ['assessment'],
  },
  {
    question: 'Is the customized pilot plan free?',
    answer:
      "Yes. There's no cost for the customized pilot plan or security details.",
    categories: ['assessment'],
  },
  {
    question: 'When do I pay for a production pilot?',
    answer:
      `The pilot fee applies after your team approves your plan and commercial terms and chooses to conduct the production pilot. 
      Use the pilot room to invite team members, review and accept terms, pay, and reserve the launch date.`,
    categories: ['assessment'],
  },
  {
    question: 'When is a meeting required?',
    answer:
      'A review meeting is available when the pilot request demands a non-standard requirement. No call is required for a standard pilot.',
    categories: ['assessment'],
  },
  {
    question: 'What is production memory?',
    answer:
      'Production memory is the complete organizational record of creative work and how it was made.',
    categories: ['general'],
  },
  {
    question: 'Should I read the Production Memory Brief?',
    answer:
      'It is for creative operations leaders and production leaders in organizations producing high volumes of AI-assisted work.',
    categories: ['general'],
  },
  {
    question: 'What is portals?',
    answer:
      'Portals is the production repository for AI\u2011native creative organizations. It preserves the history and context behind important AI-generated assets so teams can find, understand, reproduce, and extend their work.',
    categories: ['general'],
  },
  {
    question: 'Is production memory the same as a DAM?',
    answer:
      'No. Portals is a production storage and agent memory system that preserves the production context, history, and approvals behind your projects.',
    categories: ['general', 'assessment'],
  },
  // {
  //   question: 'Do I need portals to use the guide?',
  //   answer:
  //     'No. The guide includes minimum practices that teams can implement using folders, spreadsheets, documentation, approval logs, and handoff procedures.',
  //   categories: ['general'],
  // },
  {
    question: 'Does portals replace creative tools?',
    answer:
      'No. Portals unifies the production stack. Teams continue using their preferred generation, editing, review, storage, and delivery tools.',
    categories: ['general'],
  },
  {
    question: 'What does a production pilot prove?',
    answer:
      'A pilot proves that portals makes your team faster, cheaper, and infinitely more collaborative through faster retrieval, stronger reproducibility, controlled extensions, better knowledge transfer, and reduced production risk.',
    categories: ['general'],
  },
  {
    question: 'how is this different from a free trial?',
    answer:
      'The fee funds configuration, onboarding, and evaluation on real production work. The agreed success test determines whether the workflow improves enough to justify deployment.',
    categories: ['pilot'],
  },
  {
    question: 'what should happen {firstValuePhrase|at first value}?',
    answer:
      'your repository is configured, your team is onboarded, and your first live production asset is successfully mapped with full prompt, model, and approval context.',
    categories: ['pilot'],
  },
  {
    question: 'what does the {pricePhrase|pilot fee} cover?',
    answer:
      'The fee covers repository configuration, the agreed integration or export path, team onboarding, support during {periodPhrase|the pilot}, and a final evaluation. Custom integration development is separately scoped.',
    categories: ['pilot'],
  },
  {
    question: 'which projects should we choose for the pilot?',
    answer:
      'select one active workflow with high iteration cycles (e.g., active ad campaigns, recurring social assets) and one completed historical project that you frequently need to reference or extend.',
    categories: ['pilot'],
  },
  // {
  //   question: 'does the pilot fee apply to an annual agreement?',
  //   answer:
  //     'yes. when you transition to an annual contract or pilot extension within the agreed decision window, the $5,000 fee is fully credited toward your annual deployment. the annual deployment scope, price, credit terms, and decision window are defined before the pilot starts.',
  //   categories: ['pilot'],
  // },
  {
    question: 'what happens after {periodPhrase|the pilot}?',
    answer:
      'we review the metrics together and make a clear choice: deploy portals, extend the pilot under defined terms, or conclude it is not the right fit.',
    categories: ['pilot'],
  },
  {
    question: 'do you claim soc 2 or iso certification today?',
    answer:
      'no. the brief states the current security posture without claiming formal soc 2, iso, or other certifications that portals has not earned.',
    categories: ['security'],
  },
  {
    question: 'is private customer data used to train models?',
    answer:
      'no. private customer data is not used as model-training material without written customer permission.',
    categories: ['security'],
  },
  {
    question: 'how is customer data isolated?',
    answer:
      'portals uses logical organization boundaries so customer workspaces, assets, metadata, permissions, and production history are scoped to their organization.',
    categories: ['security'],
  },
  {
    question: 'can my team export or delete their data?',
    answer:
      'yes. the brief documents the export process and deletion handling, including where retention, backups, and contractual requirements can affect timing.',
    categories: ['security'],
  },
  {
    question: 'what happens during a security review?',
    answer:
      'portals shares the public brief, confirms deployment-specific details, reviews requested controls, and documents any contractual commitments separately.',
    categories: ['security'],
  },
]

export type FaqEntry = {
  question: string
  answer: string
}

const TOKEN_PATTERN = /\{([a-zA-Z]+)(?:\|([^}]*))?\}/g

function resolveTokens(text: string, values: Record<string, string>): string {
  return text.replace(
    TOKEN_PATTERN,
    (_match, name: string, fallback?: string) =>
      values[name] || fallback || '',
  )
}

export function getFaqsByCategories(
  categories: FaqCategory[],
  values: Record<string, string> = {},
): FaqEntry[] {
  const wanted = new Set(categories)
  return faqs
    .filter((faq) => faq.categories.some((category) => wanted.has(category)))
    .map((faq) => ({
      question: resolveTokens(faq.question, values),
      answer: resolveTokens(faq.answer, values),
    }))
}
