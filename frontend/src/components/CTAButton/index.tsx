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
  size?: 'large' | 'regular'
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
  'inline-flex shrink-0 t-p-sm-sans justify-center items-center gap-x-9 transition-[background-color,border-color,color,transform] duration-90 cursor-pointer interactive-focus'

const sizeClasses = {
  regular: 'h-[42px] rounded-sm px-12 md:min-w-180 min-w-32',
  large: 'h-[56px] rounded-sm px-16 md:min-w-200 min-w-40 whitespace-normal',
}

const appearanceClasses = {
  default: `w-fit border border-white/60 bg-white/8 backdrop-blur-[1.2px] text-white hover:bg-white/20 hover:border-white/90 duration-119`,
  plain: `gap-x-9 w-fit px-0 md:px-12 underline decoration-2 text-white underline-offset-4`,
  interactive: cn(
    "relative w-fit px-24 normal-case tracking-tight rounded-button!",
  "transition-[box-shadow,background-color] duration-210",
  "backdrop-blur-[1.45px] hover:backdrop-blur-[1.39px]",
  "bg-[color-mix(in_srgb,var(--interactive-coral)_57%,transparent)]",
  "hover:bg-[color-mix(in_srgb,var(--interactive-coral)_51%,transparent)]",
  "active:bg-[color-mix(in_srgb,var(--interactive-coral)_34%,transparent)]",
  // Base shadow
  "shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--interactive-coral-deep)_40%,white_33%),inset_0_0_8px_0px_transparent,inset_0_12px_16px_4px_color-mix(in_srgb,var(--interactive-coral)_47%,transparent)]",
  // Hover shadow
  "hover:shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--interactive-coral-deep)_75%,white_37%),inset_0_0_8px_0px_color-mix(in_srgb,var(--interactive-coral-deep)_99%,_black_33%),inset_0_9px_33px_4px_color-mix(in_srgb,var(--interactive-coral)_34%,_white_53%)]",
  // Active shadow
  "active:shadow-[inset_0_1px_1px_color-mix(in_srgb,var(--interactive-coral-deep)_40%,white_33%),inset_0_0_8px_0px_color-mix(in_srgb,var(--interactive-coral-deep)_40%,white_33%),inset_0_12px_16px_4px_transparent]"
)
}

export function CTAButton(props: CTAButtonProps) {
  const {
    appearance = 'default',
    size = 'regular',
    analyticsLabel,
    analyticsIntent,
    analyticsUseCase,
    children,
    className = '',
    ...elementProps
  } = props
  const classes = [defaultClasses, sizeClasses[size], appearanceClasses[appearance], className].join(' ')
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
