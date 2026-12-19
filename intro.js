'use strict'
const film = document.querySelector('#film')
const video = document.querySelector('#entry')
const explore = document.querySelector('#explore')
const skip = document.querySelector('#skip')
const main = document.querySelector('main')
const replay = document.querySelector('#replay')
let frame

function arrive() {
  if (!main.hidden) return
  cancelAnimationFrame(frame)
  video.pause()
  film.inert = true
  main.hidden = false

  if (!location.hash) main.querySelector('h2').focus({preventScroll:true})
}

// The website uses responsive text and the original photo for the ending.
// Stop before the standalone export's title sequence starts.
function followFlight() {
  const t = video.currentTime
  const u = Math.min(1, t / 2.55)
  video.style.objectPosition = (71 - 21 * u*u*(3-2*u)) + '% center'
  if (t >= 9) return arrive()
  frame = requestAnimationFrame(followFlight)
}

function play() {
  if (location.hash) history.replaceState(null, "", location.href.split("#")[0])
  window.scrollTo({top:0,behavior:"instant"})
  film.inert = false
  film.classList.add('playing')
  main.hidden = true
  explore.disabled = true
  skip.focus({preventScroll:true})
  video.currentTime = 0
  video.playbackRate = 1.25
  video.style.objectPosition = '71% center'
  video.play().catch(error => {
    if (error.name !== 'AbortError') arrive()
  })
  frame = requestAnimationFrame(followFlight)
}
explore.onclick = replay.onclick = play
skip.onclick = arrive
video.onerror = () => { if (explore.disabled) arrive() }
addEventListener('keydown', event => {
  if (event.key === 'Escape') arrive()
})
if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) arrive()
video.onended = arrive


// Preserve links shared before the conference moved to separate pages.
const legacyPages = {'committees': 'committees.html', 'schedule': 'schedule.html', 'guide': 'delegate-guide.html', 'team': 'secretariat.html', 'venue': 'venue.html', 'registration': 'registration.html'}
function handleDestination() {
  const id = location.hash.slice(1)
  if (Object.hasOwn(legacyPages,id)) return location.replace(legacyPages[id])
  if (id === 'home' || id === 'welcome') {
    arrive()
    document.getElementById(id).scrollIntoView({behavior:'instant'})
  }
}
addEventListener('hashchange', handleDestination)
handleDestination()

if (main.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const heading=document.querySelector('#titles h1')
  heading.setAttribute('aria-label',heading.textContent)
  let index=0
  for (const node of [heading.firstChild,heading.querySelector('span').firstChild]) {
    const letters=Array.from(node.textContent, character=>{
      if (character===' ') return ' '
      const glyph=document.createElement('i')
      glyph.textContent=character
      glyph.style.setProperty('--delay', (150+index++*57)+'ms')
      return glyph
    })
    node.replaceWith(...letters)
  }
  heading.classList.add('ready')
  try { startOrbit(document.querySelector('#orbit'),video) }
  catch (error) { console.warn('Using the film poster',error) }
}
