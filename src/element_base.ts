// A custom element class is evaluated when its module loads, and
// `class X extends HTMLElement` throws where no DOM exists: a server render,
// a Node test, the package entry imported on a server. The elements extend
// this base instead — HTMLElement when the host has one, otherwise an inert
// class that is never registered (`register*Element` already returns when
// there is no `customElements`).
export const ElementBase: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement
