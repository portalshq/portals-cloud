import { describe, expect, it } from 'vitest'
import { LAUNCH_NAV_LINKS, resolveHeaderNavigation } from './navigation'

describe('Launch navigation and contextual CTA routing', () => {
  it('exposes the four launch navigation destinations', () => {
    expect(LAUNCH_NAV_LINKS.map((link) => link.label)).toEqual([
      'Interactive',
      'Production',
      'PX',
      'Journal',
    ])
  })

  it('routes company homepage primary CTA to /interactive', () => {
    const config = resolveHeaderNavigation('/')
    expect(config.lane).toBe('company')
    expect(config.activeNavHref).toBeNull()
    expect(config.action.href).toBe('/interactive')
    expect(config.action.appearance).toBe('interactive')
    expect(config.hidden).toBe(false)
  })

  it('routes interactive funnel pages to /interactive/pilot and pilot page to #pilot-intake', () => {
    const landing = resolveHeaderNavigation('/interactive/')
    expect(landing.lane).toBe('interactive')
    expect(landing.activeNavHref).toBe('/interactive')
    expect(landing.action.href).toBe('/interactive/pilot')
    expect(landing.action.label).toBe('Start a pilot')

    const bears = resolveHeaderNavigation('/interactive/channels/bears')
    expect(bears.lane).toBe('interactive')
    expect(bears.action.href).toBe('/interactive/pilot')

    const pilot = resolveHeaderNavigation('/interactive/pilot/')
    expect(pilot.lane).toBe('interactive')
    expect(pilot.action.href).toBe('#pilot-intake')
    expect(pilot.action.label).toBe('Request pilot')
  })

  it('routes journal pages cleanly and hides header on standalone /newsletter', () => {
    const journal = resolveHeaderNavigation('/journal/interactive')
    expect(journal.lane).toBe('journal')
    expect(journal.activeNavHref).toBe('/journal/interactive')
    expect(journal.action.href).toBe('/interactive/pilot')
    expect(journal.hidden).toBe(false)

    const newsletter = resolveHeaderNavigation('/newsletter/')
    expect(newsletter.hidden).toBe(true)
  })

  it('preserves production lane CTA routing for /production, /px, and legacy production subpages', () => {
    const production = resolveHeaderNavigation('/production')
    expect(production.lane).toBe('production')
    expect(production.activeNavHref).toBe('/production')
    expect(production.action.href).toBe('#pricing')
    expect(production.action.appearance).toBe('default')

    const px = resolveHeaderNavigation('/px')
    expect(px.activeNavHref).toBe('/px')
    expect(px.action.href).toBe('/production#pricing')

    const memory = resolveHeaderNavigation('/production-memory')
    expect(memory.activeNavHref).toBe('/production')
    expect(memory.action.href).toBe('/production#pricing')

    const contact = resolveHeaderNavigation('contact')
    expect(contact.activeNavHref).toBeNull()
    expect(contact.action.href).toBe('/production#pricing')

    const blank = resolveHeaderNavigation('   ')
    expect(blank.lane).toBe('company')
  })
})
