'use client'

import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from 'react'
import Link from 'next/link'
import { trackEvent } from '@/lib/leads/analytics-client'
import { cn } from '@/lib/utils'

function smoothScrollTo(hash: string) {
  const element = globalThis.document.querySelector(hash)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

type SharedProps = {
  children: ReactNode
  className?: string
  appearance?: 'default' | 'plain' | 'interactive'
  analyticsLabel?: string
  analyticsIntent?: string
  analyticsUseCase?: string
}

type LinkProps = SharedProps & {
  href: string
} & Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'children' | 'className' | 'href'
>

type ButtonProps = SharedProps & {
  href?: never
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>

type CTAButtonProps = LinkProps | ButtonProps

const defaultClasses =
  'inline-flex t-p-sm-sans justify-center items-center rounded h-48 gap-x-9 px-16 transition-[background-color,border-color,color,transform] duration-240 cursor-pointer interactive-focus'

const appearanceClasses = {
  default: `md:min-w-180 w-fit border border-white/50 bg-white/8 backdrop-blur-[32px] text-white hover:bg-white/16 hover:border-white/80`,
  plain: `gap-x-9 w-fit px-0 underline decoration-2 underline-offset-4 text-white hover:text-[var(--interactive-coral-hover)]`,
  interactive: `md:min-w-180 w-fit px-24 border border-transparent bg-[var(--interactive-coral)] text-[var(--interactive-coral-fg)] font-medium hover:bg-[var(--interactive-coral-hover)] active:scale-[0.97] motion-reduce:active:scale-100`,
}

export function CTAButton(props: CTAButtonProps) {
  const {
    appearance = 'default',
    analyticsLabel,
    analyticsIntent,
    analyticsUseCase,
    children,
    className = '',
    ...elementProps
  } = props
  const classes = [defaultClasses, appearanceClasses[appearance], className].join(' ')
  const content = (
    <span className="inline-flex text-inherit items-center gap-x-9">
      {children}
    </span>
  )

  if ('href' in elementProps && typeof elementProps.href === 'string') {
    const { onClick, ...anchorProps } = elementProps
    const isSamePageAnchor = elementProps.href.startsWith('#')
    // Internal routes go through next/link for client-side navigation.
    // Hash, mailto:, tel:, and external hrefs stay plain anchors.
    const Element = elementProps.href.startsWith('/') ? Link : 'a'

    return (
      <Element
        {...anchorProps}
        data-analytics-cta="true"
        className={cn(classes)}
        onClick={(event) => {
          void trackEvent('cta_clicked', {
            cta_label: analyticsLabel || String(elementProps.href),
            intent: analyticsIntent,
            use_case: analyticsUseCase,
            destination: elementProps.href,
          })

          // Only handle smooth scroll for same-page anchors (href starts with #)
          // Cross-page links with hashes should navigate normally
          if (isSamePageAnchor) {
            event.preventDefault()
            smoothScrollTo(elementProps.href)
          }

          onClick?.(event)
        }}
      >
        {content}
      </Element>
    )
  }

  const { onClick, ...buttonProps } = elementProps
  return (
    <button
      {...buttonProps}
      data-analytics-cta="true"
      className={cn(classes)}
      onClick={(event) => {
        if (analyticsLabel) {
          void trackEvent('cta_clicked', {
            cta_label: analyticsLabel,
            intent: analyticsIntent,
            use_case: analyticsUseCase,
          })
        }
        onClick?.(event)
      }}
    >
      {content}
    </button>
  )
}
