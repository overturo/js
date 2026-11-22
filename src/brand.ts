/**
 * How to draw a button of your own in an organisation's brand colour, by the
 * rule Overturo's own pages follow. The READY message (`branding.primary_color`,
 * `branding.label_color`) and `discover()` (`application.primaryColor`,
 * `application.labelColor`) give the colour and the colour of text on it.
 *
 * - The label is white or near-black, whichever contrasts more with the colour.
 * - Where the colour is below 3:1 against your page's background (a light
 *   colour on a white page, a dark one on a dark page), draw an edge in the
 *   label colour so the button stands out. Only you know your page, so the
 *   edge is decided here, against the background you pass.
 */
export interface BrandButtonStyle {
  /** The button's fill: the brand colour, as `#rrggbb`. */
  background: string
  /** The button's text: white or near-black, whichever reads on the fill. */
  color: string
  /** An edge in the label colour when the fill does not stand out from the page, else null. */
  borderColor: string | null
}

const HEX = /^#(?:[0-9a-f]{6}|[0-9a-f]{3})$/i
const WHITE = "#ffffff"
const INK = "#111827"
const STANDS_OUT = 3

// #rgb → #rrggbb, lower case; null for anything that is not a hex colour.
function normalise(hex: string | null | undefined): string | null {
  if (typeof hex !== "string" || !HEX.test(hex)) return null
  const value = hex.toLowerCase()
  return value.length === 4 ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}` : value
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * The fill, label and edge for a button in `primaryColor` on a page whose
 * background is `pageBackground` (white by default). Both are hex colours
 * (`#rrggbb` or `#rgb`). Returns null when either is not — including the
 * `null` the READY message and `discover()` send when the application has no
 * brand colour, so the result can be checked once.
 *
 * @example
 *   onReady: (payload) => {
 *     const branding = payload.branding as { primary_color: string | null }
 *     const style = brandButtonStyle(branding.primary_color, "#ffffff") // your page's background
 *     if (style) Object.assign(button.style, {
 *       background: style.background, color: style.color,
 *       // the edge sits inside the button, so it never changes its size
 *       outline: style.borderColor ? `2px solid ${style.borderColor}` : "",
 *       outlineOffset: style.borderColor ? "-2px" : "",
 *     })
 *   }
 */
export function brandButtonStyle(
  primaryColor: string | null | undefined,
  pageBackground: string = WHITE
): BrandButtonStyle | null {
  const background = normalise(primaryColor)
  const page = normalise(pageBackground)
  if (!background || !page) return null
  const color = ratio(background, WHITE) >= ratio(background, INK) ? WHITE : INK
  const borderColor = ratio(background, page) >= STANDS_OUT ? null : color
  return { background, color, borderColor }
}
