import plugin from 'tailwindcss/plugin'

const FLUID_VIEWPORT_MIN_PX = 320
const FLUID_VIEWPORT_MAX_PX = 2560
const FLUID_MIN_BLEED_RATIO = 0.0523
const FLUID_MAX_BLEED_RATIO = 0.6218

const FLUID_RANGE_PATTERN = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/

function roundTo(value, decimals) {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function parseFluidRange(rawValue) {
  const match = FLUID_RANGE_PATTERN.exec(rawValue.trim())
  if (!match) {
    throw new Error(
      `Invalid fluid range \`${rawValue}\`. Expected \`[min,max]\` like \`p-fluid-[76,106]\`.`
    )
  }
  return { min: Number(match[1]), max: Number(match[2]) }
}

export function fluidClampValue(rawValue) {
  const { min, max } = parseFluidRange(rawValue)
  const delta = max - min
  const clampMin = roundTo(min - FLUID_MIN_BLEED_RATIO * delta, 2)
  const clampMax = roundTo(max + FLUID_MAX_BLEED_RATIO * delta, 2)
  const viewportSpanPx = FLUID_VIEWPORT_MAX_PX - FLUID_VIEWPORT_MIN_PX
  const slopeVw = roundTo(((clampMax - clampMin) / viewportSpanPx) * 100, 5)
  const interceptPx = roundTo(
    clampMin - (slopeVw * FLUID_VIEWPORT_MIN_PX) / 100,
    4
  )
  return `clamp(${clampMin}px, calc(${interceptPx}px + ${slopeVw}vw), ${clampMax}px)`
}

const FLUID_SINGLE_PROPERTY_UTILITIES = {
  'p-fluid': ['padding'],
  'px-fluid': ['padding-inline'],
  'p-x-fluid': ['padding-inline'],
  'py-fluid': ['padding-block'],
  'p-y-fluid': ['padding-block'],
  'pt-fluid': ['padding-top'],
  'pr-fluid': ['padding-right'],
  'pb-fluid': ['padding-bottom'],
  'pl-fluid': ['padding-left'],
  'ps-fluid': ['padding-inline-start'],
  'pe-fluid': ['padding-inline-end'],
  'm-fluid': ['margin'],
  'mx-fluid': ['margin-inline'],
  'my-fluid': ['margin-block'],
  'mt-fluid': ['margin-top'],
  'mr-fluid': ['margin-right'],
  'mb-fluid': ['margin-bottom'],
  'ml-fluid': ['margin-left'],
  'ms-fluid': ['margin-inline-start'],
  'me-fluid': ['margin-inline-end'],
  'gap-fluid': ['gap'],
  'gap-x-fluid': ['column-gap'],
  'gap-y-fluid': ['row-gap'],
  'w-fluid': ['width'],
  'h-fluid': ['height'],
  'min-w-fluid': ['min-width'],
  'min-h-fluid': ['min-height'],
  'max-w-fluid': ['max-width'],
  'max-h-fluid': ['max-height'],
  'size-fluid': ['width', 'height'],
  'inset-fluid': ['inset'],
  'inset-x-fluid': ['inset-inline'],
  'inset-y-fluid': ['inset-block'],
  'top-fluid': ['top'],
  'right-fluid': ['right'],
  'bottom-fluid': ['bottom'],
  'left-fluid': ['left'],
}

export default plugin(function fluidSpacingPlugin({ matchUtilities }) {
  for (const [utilityRoot, properties] of Object.entries(
    FLUID_SINGLE_PROPERTY_UTILITIES
  )) {
    matchUtilities(
      {
        [utilityRoot]: (rawValue) =>
          Object.fromEntries(
            properties.map((property) => [
              property,
              fluidClampValue(rawValue),
            ])
          ),
      },
      { type: 'any' }
    )
  }

  matchUtilities(
    {
      'space-y-fluid': (rawValue) => ({
        '> :not([hidden]) ~ :not([hidden])': {
          '--tw-space-y-reverse': '0',
          'margin-block-start': `calc(${fluidClampValue(rawValue)} * var(--tw-space-y-reverse))`,
          'margin-block-end': `calc(${fluidClampValue(rawValue)} * calc(1 - var(--tw-space-y-reverse)))`,
        },
      }),
      'space-x-fluid': (rawValue) => ({
        '> :not([hidden]) ~ :not([hidden])': {
          '--tw-space-x-reverse': '0',
          'margin-inline-start': `calc(${fluidClampValue(rawValue)} * var(--tw-space-x-reverse))`,
          'margin-inline-end': `calc(${fluidClampValue(rawValue)} * calc(1 - var(--tw-space-x-reverse)))`,
        },
      }),
    },
    { type: 'any' }
  )
})
