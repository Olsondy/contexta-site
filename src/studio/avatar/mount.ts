// Paints the real Edition Loom assistant avatar (bloub engine) into an <svg>, the same geometry the
// admin's AssistantAvatar renders, as a string so the demo kit can drop avatars into its markup.
import type { BotFrame } from './bloub/engine'
import { assistantAvatarStill, createAssistantAvatarPlayback } from './playback'
import type { AssistantAvatarState } from './state'

export type { AssistantAvatarState } from './state'
export type Avatar = { set(state: AssistantAvatarState): void; dispose(): void }

const paper = 'var(--avatar-paper, var(--ground))'
const tint = (amount: number) =>
  `color-mix(in srgb, currentColor ${100 - amount}%, ${paper} ${amount}%)`

function arcTint(source: string) {
  const channels = source.match(/[a-f\d]{2}/giu)
  const luminance =
    channels?.length === 3
      ? channels.reduce((sum, channel) => sum + Number.parseInt(channel, 16), 0) / 765
      : 0.5
  return tint(12 + luminance * 40)
}

function paint(frame: BotFrame, id: string) {
  const dots = frame.dots
    .map((dot) => {
      const fill = dot.depth === undefined ? 'currentColor' : tint((1 - dot.depth) * 100)
      return dot.d
        ? `<path d="${dot.d}" transform="translate(${dot.x} ${dot.y}) rotate(${dot.rot ?? 0}) scale(100)" fill="${fill}" opacity="${dot.opacity}"/>`
        : `<circle cx="${dot.x}" cy="${dot.y}" r="${dot.r}" fill="${fill}" opacity="${dot.opacity}"/>`
    })
    .join('')
  const arcs = (half: 'back' | 'front') =>
    `<g fill="none" stroke-linecap="round">${frame.arcs
      .map(
        (arc) =>
          `<path d="${arc[half]}" stroke="url(#${id}-${arc.id})" stroke-width="${arc.width}" opacity="${arc.opacity}"/>`,
      )
      .join('')}</g>`
  const grads = frame.arcs
    .map(
      (arc) =>
        `<linearGradient id="${id}-${arc.id}" gradientUnits="userSpaceOnUse" x1="${arc.grad.x1}" y1="${arc.grad.y1}" x2="${arc.grad.x2}" y2="${arc.grad.y2}">${arc.grad.stops
          .map(
            (stop, i) =>
              `<stop offset="${i / (arc.grad.stops.length - 1)}" stop-color="${arcTint(stop)}"/>`,
          )
          .join('')}</linearGradient>`,
    )
    .join('')
  const eyes = frame.eyes
    .map(
      (eye) => `<path d="${eye.d}" transform="${eye.matrix}" opacity="${eye.alpha}" fill="black"/>`,
    )
    .join('')
  const notch = frame.notch
    ? `<circle cx="${frame.notch.x}" cy="${frame.notch.y}" r="${frame.notch.r}" fill="black"/>`
    : ''
  return (
    `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-158" y="-158" width="316" height="316"><path d="${frame.bodyPath}" fill="white"/>${eyes}${notch}</mask>${grads}</defs>` +
    arcs('back') +
    (frame.dotsBehind ? dots : '') +
    `<g opacity="${frame.bodyAlpha}"><path d="${frame.bodyPath}" fill="${paper}"/><g mask="url(#${id})"><rect x="-158" y="-158" width="316" height="316" fill="currentColor"/></g></g>` +
    (frame.dotsBehind ? '' : dots) +
    (frame.notif
      ? `<circle cx="${frame.notif.x}" cy="${frame.notif.y}" r="${frame.notif.r}" fill="${tint(30)}"/>`
      : '') +
    arcs('front')
  )
}

let seq = 0

/** Mounts an animated avatar into `svg`; it only animates while on screen. */
export function mountAvatar(svg: SVGSVGElement, state: AssistantAvatarState = 'idle'): Avatar {
  const id = `av${++seq}`
  svg.setAttribute('viewBox', '-158 -158 316 316')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.overflow = 'visible'
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const draw = (frame: BotFrame) => {
    svg.innerHTML = paint(frame, id)
  }
  let input = { state, animated: true, visible: false, reducedMotion }
  const playback = createAssistantAvatarPlayback(input, {
    request: (callback) => requestAnimationFrame(callback),
    cancel: (handle) => cancelAnimationFrame(handle),
    paint: draw,
  })
  draw(assistantAvatarStill(state))
  const observer = new IntersectionObserver(([entry]) => {
    input = { ...input, visible: Boolean(entry?.isIntersecting) }
    playback.update(input)
  })
  observer.observe(svg)
  return {
    set(next) {
      input = { ...input, state: next }
      playback.update(input)
    },
    dispose() {
      observer.disconnect()
      playback.dispose()
    },
  }
}
