'use strict'

// Numbered fields describe missing information, not confirmed events.
const slot = text => '<span class="slot">' + text + '</span>'
const numbered = (count, render) => Array.from({length:count}, (_,i)=>render(i+1)).join('')

const committees = document.querySelector('#committee-list')
if (committees) committees.innerHTML = numbered(3, n => `
  <details>
    <summary><small>0${n}</small>${slot('Committee name ' + n)}</summary>
    <div class="fields">
      ${slot('Topic ' + n)} ${slot('Chair name ' + n)}
      ${slot('Committee room ' + n)} ${slot('Background guide ' + n)}
    </div>
  </details>`)

const people = document.querySelector('#people')
if (people) people.innerHTML = numbered(3, n => `
  <article>
    <figure class="photo"><figcaption>Portrait ${n}</figcaption></figure>
    ${slot('Organiser name ' + n)}
    ${slot('Role ' + n)}
  </article>`)

const days = document.querySelectorAll('[data-day]')
function showDay(day) {
  days.forEach(button => button.setAttribute('aria-pressed', button.dataset.day === day))
  document.querySelector('#timetable').innerHTML = slot('Day ' + day + ' date') +
    numbered(3, n => {
      const id = (day - 1) * 3 + n
      return `<div class="row">${slot('Time ' + id)}${slot('Session name ' + id)}${slot('Room ' + id)}</div>`
    })
}
days.forEach(button => button.onclick = () => showDay(button.dataset.day))
if (days.length) showDay('1')

const checklist = document.querySelector('.checklist')
function updateProgress() {
  const total = checklist.querySelectorAll('input').length
  const done = checklist.querySelectorAll(':checked').length
  document.querySelector('#progress').textContent = done + ' of ' + total + ' complete'
}
if (checklist) {
  checklist.onchange = updateProgress
  updateProgress()
  document.querySelector('#print').onclick = () => window.print()
}

const menu = document.querySelector('#menu')
const isOpen = () => menu.getAttribute('aria-expanded') === 'true'
const closeMenu = () => menu.setAttribute('aria-expanded','false')
menu.onclick = () => menu.setAttribute('aria-expanded', !isOpen())
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) closeMenu()
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && isOpen()) {
    closeMenu()
    menu.focus()
  }
})
document.addEventListener('focusin', e => {
  if (!e.target.closest('.bar')) closeMenu()
})
window.addEventListener("pageshow", closeMenu)

const header = document.querySelector('.bar')
function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 16)
}
window.addEventListener('scroll', updateHeader, {passive:true})
window.addEventListener('pageshow', updateHeader)
updateHeader()

const contactToggle = document.querySelector('#contact-toggle')
const contacts = document.querySelector('#contacts')
contactToggle.onclick = () => {
  contacts.hidden = !contacts.hidden
  contactToggle.setAttribute('aria-expanded', String(!contacts.hidden))
  if (!contacts.hidden) contacts.scrollIntoView({block:'nearest'})
}

const expandGuide = document.querySelector('#expand-guide')
if (expandGuide) {
  const topics = Array.from(document.querySelectorAll('#reference details'))
  const allOpen = () => topics.every(topic => topic.open)
  function updateLabel() {
    expandGuide.textContent = allOpen() ? 'Collapse all topics' : 'Expand all topics'
  }
  expandGuide.hidden = false
  expandGuide.onclick = () => {
    const open = !allOpen()
    topics.forEach(topic => { topic.open = open })
    updateLabel()
  }
  topics.forEach(topic => topic.addEventListener('toggle', updateLabel))
  let collapsed = []
  window.addEventListener('beforeprint', () => {
    collapsed = topics.filter(topic => !topic.open)
    collapsed.forEach(topic => { topic.open = true })
  })
  window.addEventListener('afterprint', () => {
    collapsed.forEach(topic => { topic.open = false })
  })
}

// Reveal each item once. Unobserved content stays visible by default.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    let sequence = 0
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const item = entry.target
      reveal.unobserve(item)
      item.classList.remove('reveal-pending')
      if (entry.boundingClientRect.top < 0 || item.matches(':focus-within')) continue
      item.style.setProperty('--reveal-delay', Math.min(sequence++, 4) * 65 + 'ms')
      item.classList.add('reveal-once')
    }
  })

  document.querySelectorAll(`
    .block.split > div:first-child > *, .welcome-image, #welcome .caption,
    #letter-title, .letter-layout > *, #venue .gate-view,
    .block details, .checklist label, .people article, .days, #timetable
  `).forEach(item => {
    item.classList.add('reveal-pending')
    reveal.observe(item)
  })
}
