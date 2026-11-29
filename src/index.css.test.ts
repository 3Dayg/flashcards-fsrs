import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import './index.css'

function mountTypeOptionFixture() {
  document.body.innerHTML = `
    <form class="card-form panel">
      <fieldset class="field type-picker">
        <legend>Card type</legend>
        <div class="type-options" role="radiogroup" aria-label="Card type">
          <label class="type-option">
            <input type="radio" name="card-type" value="open" checked />
            <span>Open question</span>
          </label>
          <label class="type-option">
            <input type="radio" name="card-type" value="trueFalse" />
            <span>True / false</span>
          </label>
          <label class="type-option">
            <input type="radio" name="card-type" value="multiple" />
            <span>Multiple choice</span>
          </label>
        </div>
      </fieldset>
      <fieldset class="field">
        <legend>Multiple-choice options</legend>
        <div class="option-editor">
          <label class="option-row">
            <input type="checkbox" checked aria-label="Mark option 1 as correct" />
            <input type="text" value="Option 1" />
          </label>
        </div>
      </fieldset>
    </form>
  `
}

function mountSessionFixture() {
  document.body.innerHTML = `
    <div class="app-shell session-active">
      <header class="topbar">
        <div class="brand-block">
          <p class="brand">Flashcards FSRS</p>
        </div>
        <nav class="nav" aria-label="Primary">
          <button type="button" class="nav-link active">Study</button>
        </nav>
      </header>
      <main class="main">
        <section class="study-layout study-layout-session">
          <header class="session-bar">
            <div class="session-bar-progress">
              <span class="eyebrow">Card 1 of 5</span>
              <span class="muted small">5 left</span>
            </div>
            <button type="button" class="button ghost compact">End session</button>
          </header>
          <div class="panel study-stage session-stage">
            <div class="session-stage-body">
              <h2 class="question">Sample question</h2>
            </div>
            <div class="session-stage-actions">
              <p class="muted small">Pick an option</p>
            </div>
          </div>
        </section>
      </main>
      <footer class="footer muted small">
        <p>Footer copy</p>
      </footer>
    </div>
    <button type="button" class="button primary token-probe">Probe</button>
    <div class="panel token-panel">Panel</div>
  `
}

function rootToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

describe('card type picker styles', () => {
  beforeEach(() => {
    mountTypeOptionFixture()
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not style type-option radios as full-width text fields', () => {
    const radios = Array.from(
      document.querySelectorAll<HTMLInputElement>('.type-option input[type="radio"]'),
    )
    expect(radios).toHaveLength(3)

    for (const radio of radios) {
      const style = getComputedStyle(radio)
      expect(style.width).not.toBe('100%')
      expect(style.paddingTop).toBe('0px')
      expect(style.paddingRight).toBe('0px')
      expect(style.paddingBottom).toBe('0px')
      expect(style.paddingLeft).toBe('0px')
      expect(style.borderTopWidth).toBe('0px')
      expect(style.backgroundColor === 'rgba(0, 0, 0, 0)' || style.backgroundColor === 'transparent').toBe(
        true,
      )
    }

    expect(document.body.textContent).toContain('Open question')
    expect(document.body.textContent).toContain('True / false')
    expect(document.body.textContent).toContain('Multiple choice')
  })

  it('keeps option-row checkboxes compact beside text inputs', () => {
    const radio = document.querySelector<HTMLInputElement>(
      '.option-row input[type="checkbox"]',
    )
    const text = document.querySelector<HTMLInputElement>(
      '.option-row input[type="text"]',
    )

    expect(radio).not.toBeNull()
    expect(text).not.toBeNull()

    const radioStyle = getComputedStyle(radio!)
    const textStyle = getComputedStyle(text!)

    expect(radioStyle.width).not.toBe('100%')
    expect(radioStyle.paddingTop).toBe('0px')
    expect(textStyle.width).toBe('100%')
  })

  it('resets fieldset chrome so custom tiles are not double-bordered', () => {
    const fieldset = document.querySelector<HTMLFieldSetElement>('fieldset.field')
    expect(fieldset).not.toBeNull()

    const style = getComputedStyle(fieldset!)
    expect(style.borderTopWidth).toBe('0px')
    expect(style.borderRightWidth).toBe('0px')
    expect(style.borderBottomWidth).toBe('0px')
    expect(style.borderLeftWidth).toBe('0px')
    expect(style.paddingTop).toBe('0px')
    expect(style.marginTop).toBe('0px')
  })
})

describe('session immersion layout', () => {
  beforeEach(() => {
    mountSessionFixture()
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('hides topbar and footer while a session is active', () => {
    const topbar = document.querySelector<HTMLElement>('.app-shell.session-active .topbar')
    const footer = document.querySelector<HTMLElement>('.app-shell.session-active .footer')

    expect(topbar).not.toBeNull()
    expect(footer).not.toBeNull()
    expect(getComputedStyle(topbar!).display).toBe('none')
    expect(getComputedStyle(footer!).display).toBe('none')
  })

  it('gives the session stage the flex grow so the card owns the viewport', () => {
    const layout = document.querySelector<HTMLElement>('.study-layout-session')
    const stage = document.querySelector<HTMLElement>('.session-stage')
    const bar = document.querySelector<HTMLElement>('.session-bar')

    expect(layout).not.toBeNull()
    expect(stage).not.toBeNull()
    expect(bar).not.toBeNull()

    const layoutStyle = getComputedStyle(layout!)
    const stageStyle = getComputedStyle(stage!)
    const barStyle = getComputedStyle(bar!)

    expect(layoutStyle.display).toBe('flex')
    expect(layoutStyle.flexDirection).toBe('column')
    expect(stageStyle.flexGrow).toBe('1')
    expect(barStyle.flexGrow).toBe('0')
  })

  it('keeps session chrome compact instead of a stacked progress panel', () => {
    const bar = document.querySelector<HTMLElement>('.session-bar')
    const panel = document.querySelector<HTMLElement>('.token-panel')
    expect(bar).not.toBeNull()
    expect(panel).not.toBeNull()
    expect(bar!.classList.contains('panel')).toBe(false)

    const barStyle = getComputedStyle(bar!)
    const panelStyle = getComputedStyle(panel!)
    const barPadY =
      Number.parseFloat(barStyle.paddingTop) +
      Number.parseFloat(barStyle.paddingBottom)
    const panelPadY =
      Number.parseFloat(panelStyle.paddingTop) +
      Number.parseFloat(panelStyle.paddingBottom)

    expect(barPadY).toBeLessThanOrEqual(8)
    expect(barPadY).toBeLessThan(panelPadY)
  })

  it('keeps the card stage scrollable without shrinking choices under the grade panel', () => {
    const stage = document.querySelector<HTMLElement>('.session-stage')
    const body = document.querySelector<HTMLElement>('.session-stage-body')
    const actions = document.querySelector<HTMLElement>('.session-stage-actions')
    const main = document.querySelector<HTMLElement>('.app-shell.session-active .main')

    expect(stage).not.toBeNull()
    expect(body).not.toBeNull()
    expect(actions).not.toBeNull()
    expect(main).not.toBeNull()

    const stageStyle = getComputedStyle(stage!)
    const bodyStyle = getComputedStyle(body!)
    const actionsStyle = getComputedStyle(actions!)
    const mainStyle = getComputedStyle(main!)

    // Shell stays locked; the card is the scroll container.
    expect(mainStyle.overflow).toBe('hidden')
    expect(stageStyle.overflowY).toBe('auto')
    expect(bodyStyle.flexShrink).toBe('0')
    expect(actionsStyle.flexShrink).toBe('0')
    expect(Number.parseFloat(actionsStyle.marginTop) || 0).toBe(0)
  })
})

describe('design token wiring', () => {
  beforeEach(() => {
    mountSessionFixture()
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('exposes the shared space, type, radius, and touch tokens', () => {
    expect(rootToken('--space-1')).toBe('0.25rem')
    expect(rootToken('--space-4')).toBe('1rem')
    expect(rootToken('--space-6')).toBe('2rem')
    expect(rootToken('--text-xs')).toBe('0.72rem')
    expect(rootToken('--text-md')).toBe('1rem')
    expect(rootToken('--radius-sm')).toBe('10px')
    expect(rootToken('--radius-lg')).toBe('18px')
    expect(rootToken('--touch-min')).toBe('44px')
    expect(rootToken('--session-bar-h')).toBe('2.75rem')
    expect(rootToken('--teal')).toBe('#0f6b5c')
  })

  it('applies token-backed padding and touch targets on shared surfaces', () => {
    const panel = document.querySelector<HTMLElement>('.token-panel')
    const button = document.querySelector<HTMLElement>('.token-probe')
    expect(panel).not.toBeNull()
    expect(button).not.toBeNull()

    const panelStyle = getComputedStyle(panel!)
    const buttonStyle = getComputedStyle(button!)
    const root = getComputedStyle(document.documentElement)
    const padY = root.getPropertyValue('--panel-pad-y').trim()
    const padX = root.getPropertyValue('--panel-pad-x').trim()
    const touchMin = root.getPropertyValue('--touch-min').trim()

    expect(padY.length).toBeGreaterThan(0)
    expect(padX.length).toBeGreaterThan(0)
    expect(touchMin).toBe('44px')

    // Panel padding comes from the layout tokens (mobile or desktop override).
    expect(Number.parseFloat(panelStyle.paddingTop)).toBeGreaterThan(0)
    expect(Number.parseFloat(panelStyle.paddingLeft)).toBeGreaterThan(0)
    expect(buttonStyle.minHeight).toBe(touchMin)
    expect(panelStyle.borderTopLeftRadius).toBe(rootToken('--radius-lg'))
  })
})
