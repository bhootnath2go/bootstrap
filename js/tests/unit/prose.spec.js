import { page } from 'vitest/browser'
import css from '../../../scss/bootstrap.scss?inline'
import { clearFixture, getFixture } from '../helpers/fixture.js'

describe('Prose heading spacing', () => {
  const WIDTHS = [375, 1280]
  let fixture
  let style

  beforeEach(() => {
    fixture = getFixture()
    style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
  })

  afterEach(() => {
    style.remove()
    clearFixture()
  })

  const render = html => {
    fixture.innerHTML = html
  }

  const px = value => Number.parseFloat(value)
  const top = element => element.getBoundingClientRect().top
  const bottom = element => element.getBoundingClientRect().bottom
  const gapBelow = (heading, next) => top(next) - bottom(heading)
  // Run the callback at every width. A failure at one width is recorded and does
  // not stop the next width, so one report names every failing width.
  const forEachWidth = async callback => {
    const failures = []

    for (const width of WIDTHS) {
      // eslint-disable-next-line no-await-in-loop
      await page.viewport(width, 900)

      const check = (label, assertion) => {
        try {
          assertion()
        } catch (error) {
          failures.push(`${width}px ${label}: ${error.message}`)
        }
      }

      check('', () => callback(check))
    }

    expect(failures).toEqual([])
  }

  it('TD-1: Nested heading does not overlap the next content', async () => {
    render([
      '<div class="prose">',
      '  <p>Intro</p>',
      '  <div><p>Before</p><h2 id="nested">Nested</h2><p id="nested-next">After</p></div>',
      '  <section><div><h3 id="deep">Deep</h3><p id="deep-next">After</p></div></section>',
      '</div>'
    ].join(''))

    await forEachWidth(check => {
      for (const id of ['nested', 'deep']) {
        check(id, () => {
          const gap = gapBelow(fixture.querySelector(`#${id}`), fixture.querySelector(`#${id}-next`))

          expect(gap).toBeGreaterThanOrEqual(0)
        })
      }
    })
  })

  it('TD-2: Nested heading has no negative bottom margin', async () => {
    render([
      '<div class="prose">',
      '  <p>Intro</p>',
      '  <div><p>Before</p><h2 id="nested">Nested</h2><p>After</p></div>',
      '  <section><div><h3 id="deep">Deep</h3><p>After</p></div></section>',
      '</div>'
    ].join(''))

    await forEachWidth(check => {
      for (const id of ['nested', 'deep']) {
        check(id, () => {
          expect(px(getComputedStyle(fixture.querySelector(`#${id}`)).marginBottom)).toBeGreaterThanOrEqual(0)
        })
      }
    })
  })

  it('TD-9: Issue markup leaves space below each nested heading', async () => {
    const wrappers = {
      blockquote: inner => `<blockquote>${inner}</blockquote>`,
      details: inner => `<details open>${inner}</details>`,
      li: inner => `<ul><li>${inner}</li></ul>`,
      dd: inner => `<dl><dt>Term</dt><dd>${inner}</dd></dl>`,
      figure: inner => `<figure>${inner}</figure>`,
      div: inner => `<div>${inner}</div>`
    }
    const inner = name => `<h2 id="${name}">Heading</h2><p id="${name}-next">After</p>`

    render([
      '<div class="prose">',
      '<p>Intro</p>',
      ...Object.entries(wrappers).map(([name, wrap]) => wrap(inner(name))),
      '</div>'
    ].join(''))

    await forEachWidth(check => {
      for (const name of Object.keys(wrappers)) {
        check(name, () => {
          const gap = gapBelow(fixture.querySelector(`#${name}`), fixture.querySelector(`#${name}-next`))

          expect(gap).toBeGreaterThan(0)
        })
      }
    })
  })

  it('TD-3: Direct heading keeps its spacing', async () => {
    render('<div class="prose"><p>Intro</p><h2 id="direct">Direct</h2><p>After</p></div>')

    await forEachWidth(() => {
      const heading = fixture.querySelector('#direct')
      const rowGap = px(getComputedStyle(fixture.querySelector('.prose')).rowGap)
      const style = getComputedStyle(heading)

      expect(px(style.marginBottom)).toBeCloseTo(-rowGap / 2, 1)
      expect(px(style.marginTop)).toBeGreaterThan(0)
    })
  })

  it('TD-4: Not-prose headings get no prose heading styling', async () => {
    render([
      '<h1 id="reference">Reference</h1>',
      '<div class="prose">',
      '  <p>Intro</p>',
      '  <div class="not-prose"><h1 id="direct-h1">Excluded</h1><p>After</p></div>',
      '  <div><section class="not-prose"><h2 id="deep-h2">Excluded</h2><p>After</p></section></div>',
      '</div>'
    ].join(''))

    await forEachWidth(() => {
      const reference = getComputedStyle(fixture.querySelector('#reference'))
      const directH1 = getComputedStyle(fixture.querySelector('#direct-h1'))
      const deepH2 = getComputedStyle(fixture.querySelector('#deep-h2'))

      expect(directH1.fontSize).toBe(reference.fontSize)
      expect(directH1.marginTop).toBe('0px')
      expect(directH1.marginBottom).toBe(reference.marginBottom)
      expect(deepH2.marginTop).toBe('0px')
      expect(deepH2.marginBottom).toBe(reference.marginBottom)
    })
  })

  it('TD-5: Explicit-class direct headings keep their spacing', async () => {
    render([
      '<h3 id="reference">Reference</h3>',
      '<div class="prose"><p>Intro</p><h3 class="custom" id="classed">Classed</h3><p>After</p></div>'
    ].join(''))

    await forEachWidth(() => {
      const rowGap = px(getComputedStyle(fixture.querySelector('.prose')).rowGap)
      const reference = getComputedStyle(fixture.querySelector('#reference'))
      const classed = getComputedStyle(fixture.querySelector('#classed'))

      expect(classed.marginBottom).toBe(reference.marginBottom)
      expect(px(classed.marginTop)).toBeCloseTo(rowGap / 2, 1)
    })
  })

  it('TD-6: First-child heading adds no top space', async () => {
    render('<div class="prose"><h2 id="first">First</h2><p>After</p></div>')

    await forEachWidth(() => {
      expect(getComputedStyle(fixture.querySelector('#first')).marginTop).toBe('0px')
    })
  })

  it('TD-7: Nested classed headings do not overlap and add no top space', async () => {
    render([
      '<div class="prose">',
      '  <p>Intro</p>',
      '  <div><p>Before</p><h3 class="custom" id="classed">Classed</h3><p id="classed-next">After</p></div>',
      '  <div><h3 class="custom" id="first">First</h3><p>After</p></div>',
      '</div>'
    ].join(''))

    await forEachWidth(() => {
      expect(gapBelow(fixture.querySelector('#classed'), fixture.querySelector('#classed-next'))).toBeGreaterThanOrEqual(0)
      expect(getComputedStyle(fixture.querySelector('#first')).marginTop).toBe('0px')
    })
  })

  it('TD-8: Nested last-child heading followed by a paragraph does not overlap', async () => {
    render('<div class="prose"><p>Intro</p><div><h2 id="last">Last</h2></div><p id="after">After</p></div>')

    await forEachWidth(() => {
      expect(gapBelow(fixture.querySelector('#last'), fixture.querySelector('#after'))).toBeGreaterThanOrEqual(0)
    })
  })
})
