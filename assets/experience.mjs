import { chapters, duration, meta, rooms, sample, smooth } from './model.mjs';

const byId = id => document.getElementById(id);
const body = document.body;
const frame = byId('scene-frame');
const story = byId('scroll-story');
const dialog = byId('room-dialog');
const modeButton = byId('mode-button');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);
const roomById = new Map(rooms.map(room => [room.id, room]));
const cameraViews = chapters.filter(chapter => chapter.ground);
const indexRooms = rooms.filter(room => chapters.some(chapter => chapter.room === room.id));
const slug = chapter => chapter.chapterName === 'Dining' ? 'dining' : chapter.room;
const stillElement = chapter => byId(`read-${slug(chapter)}`);
const areaText = room => room.area ? `≈ ${room.area} m² · traced` : (room.areaNote || 'Area unverified');
const heightText = room => `${room.height.toFixed(2)} m${room.heightEstimated ? ' estimated' : ''}`;
const chapterName = chapter => chapter.chapterName || (chapter.room === 'living' ? 'Living room' : chapter.name);
// Direct chapter navigation lands on its completed material view.
const chapterStop = chapter => chapter.ground ? chapter.end-2 : chapter.arrive+chapter.hold*.5;
const clampUnits = value => Math.max(0, Math.min(duration, value));
let engine;
let current = 0;
let pixelsPerUnit = 3;
let activeIndex = -1;
let isReading = false;
let highCut = false;
let loading = false;
let dependencyFailed = false;
let lost = false;
let wantsWalk = false;
let focusReturn;
let animationFrame;
let previousTime;
let resizeTimer;

function sizeStory() {
  pixelsPerUnit = Math.max(2.5, Math.min(4.5, innerHeight / 210));
  story.style.height = `${duration * pixelsPerUnit + innerHeight}px`;
  byId('walk').style.top = `${(chapters[1].start-12) * pixelsPerUnit}px`;
}
function setVisible(element, visible) {
  element.classList.toggle('visible', visible);
  element.inert = !visible;
  element.setAttribute('aria-hidden', String(!visible));
}
function updateChapter(index) {
  if (index === activeIndex) return;
  activeIndex = index;
  const chapter = chapters[index];
  const room = roomById.get(chapter.room);
  const viewNumber = cameraViews.findIndex(view => view.chapterIndex === index) + 1;
  byId('chapter-count').textContent = viewNumber ? `View ${viewNumber} / ${cameraViews.length}` : `A–101 / ${cameraViews.length} views`;
  byId('chapter-select').value = String(index);
  byId('previous-chapter').disabled = index === 0;
  byId('next-chapter').disabled = index === chapters.length - 1;
  for (const button of byId('chapter-buttons').children) {
    if (Number(button.dataset.chapter) === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  byId('scene-status').textContent = chapter.room === 'plan' ? 'Apartment plan' : chapter.room === 'closing' ? 'Material plan' : chapterName(chapter);
  byId('material-status').textContent = room ? `${room.code} / ${room.finish}` : chapter.room === 'plan' ? 'Ink on paper' : 'Proposed finishes';
  if (!room) return;
  byId('room-kicker').textContent = `${room.code} / ${room.finish}`;
  byId('room-title').textContent = chapterName(chapter);
  byId('room-description').textContent = room.text;
  byId('caption-facts').replaceChildren(...[room.area ? areaText(room) : room.dimensions, `Ceiling ${heightText(room)}`].map(value => {
    const item = document.createElement('span');
    item.textContent = value;
    return item;
  }));
  byId('room-file-button').dataset.file = room.id;
  byId('room-file-button').dataset.fromChapter = index;
}
function draw(units) {
  const state = sample(units, 1);
  const sheet = state.sheet;
  const compact = innerWidth <= 700 && !(innerHeight < 560 && innerWidth > innerHeight);
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const safeBottom = Math.max(0, byId('chapter-nav').offsetHeight - (compact ? 3.2 : 3.6) * rootSize);
  frame.style.left = `${(compact ? 0 : 30) * sheet}%`;
  frame.style.top = `${(compact ? 15.35 : 8.3) * rootSize * sheet}px`;
  frame.style.bottom = `${((compact ? 7.15 : 7.95) * rootSize + safeBottom) * sheet}px`;
  const opening = units < 175;
  const closing = units > duration - 300;
  const heading = byId('sheet-heading');
  heading.style.opacity = String(1 - smooth((units - 50) / 125));
  heading.style.visibility = opening ? 'visible' : 'hidden';
  setVisible(heading, opening);
  const controls = byId('sheet-controls');
  controls.style.opacity = String(sheet);
  controls.style.visibility = sheet > .1 ? 'visible' : 'hidden';
  controls.inert = sheet < .5;
  byId('section-button').disabled = sheet < .9;
  byId('drawing-note').style.opacity = String(sheet);
  byId('sheet-name').textContent = closing ? 'A–101 / Material plan' : 'A–101 / Floor plan';
  setVisible(byId('closing-caption'), closing && sheet > .55);
  const hold = chapters.find(chapter => roomById.has(chapter.room) && units >= chapter.arrive - 12 && units < chapter.end + 25);
  setVisible(byId('room-caption'), Boolean(hold));
  updateChapter((hold || state.chapter).chapterIndex);
  byId('progress').style.width = `${units / duration * 100}%`;
  if (engine && !lost) engine.render(units, { forceSheet: highCut && sheet > .9 });
  return state;
}
function updateReadingPosition() {
  const line = Math.min(innerHeight * .4, 280);
  let visible = chapters[0];
  for (const chapter of chapters) {
    const element = stillElement(chapter);
    if (element && element.getBoundingClientRect().top <= line) visible = chapter;
  }
  updateChapter(visible.chapterIndex);
  byId('progress').style.width = `${100 * visible.chapterIndex / (chapters.length - 1)}%`;
}
function updateScroll(time) {
  animationFrame = undefined;
  if (isReading) { updateReadingPosition(); return; }
  const target = clampUnits(scrollY / pixelsPerUnit);
  const delta = target - current;
  // Time-based damping keeps the same pace across software and hardware renderers.
  const elapsed = Math.min(150, Math.max(1, time - (previousTime ?? time - 16)));
  previousTime = time;
  current = Math.abs(delta) < .08 || reducedMotion.matches ? target : current + delta * (1 - Math.exp(-elapsed / 65));
  draw(current);
  body.classList.toggle('at-facts', byId('room-facts').getBoundingClientRect().top < 75);
  if (Math.abs(target - current) > .03) scheduleScroll();
  else previousTime = undefined;
}
function scheduleScroll() {
  if (!animationFrame) animationFrame = requestAnimationFrame(updateScroll);
}
function jump(chapter, behavior = reducedMotion.matches ? 'instant' : 'smooth') {
  if (!chapter) return;
  if (isReading) {
    stillElement(chapter)?.scrollIntoView({ behavior, block: 'start' });
    updateChapter(chapter.chapterIndex);
  } else {
    scrollTo({ top: (chapter.room === 'plan' ? 0 : chapterStop(chapter)) * pixelsPerUnit, behavior });
  }
  scheduleScroll();
}
function enterReading() {
  wantsWalk = false;
  if (isReading) return;
  const chapter = chapters[Math.max(0, activeIndex)];
  isReading = true;
  body.classList.add('static');
  body.classList.remove('at-facts');
  modeButton.setAttribute('aria-pressed', 'true');
  modeButton.textContent = 'Walkthrough view';
  if (chapter.room === 'plan') scrollTo({ top: 0, behavior: 'instant' });
  else jump(chapter, 'instant');
  scheduleScroll();
}
function enterWalk() {
  const chapter = chapters[Math.max(0, activeIndex)];
  isReading = false;
  wantsWalk = false;
  body.classList.remove('static');
  modeButton.setAttribute('aria-pressed', 'false');
  modeButton.textContent = 'Reading view';
  sizeStory();
  current = chapter.room === 'plan' ? 0 : chapterStop(chapter);
  scrollTo({ top: current * pixelsPerUnit, behavior: 'instant' });
  draw(current);
}
function setReading(value) {
  if (value) { enterReading(); return; }
  if (dependencyFailed) {
    // A failed module dependency can remain cached in the current document.
    // A visitor-initiated navigation starts a fresh module graph at this chapter.
    const retry = new URL(location.href);
    retry.searchParams.set('resume-walk', String(Math.max(0, activeIndex)));
    retry.searchParams.delete('fallback');
    retry.hash = '';
    location.assign(retry.href);
    return;
  }
  if (lost) { showNotice('Graphics are recovering. The room stills are available below.'); return; }
  if (engine) { if (isReading) enterWalk(); return; }
  wantsWalk = true;
  startEngine();
}
function showNotice(message, label, action) {
  const notice = byId('render-notice');
  notice.hidden = false;
  notice.replaceChildren(document.createTextNode(message));
  if (!label) return;
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', action);
  notice.append(button);
}
async function startEngine() {
  if (loading) {
    showNotice('Preparing the walkthrough. You can keep reading while it loads.');
    return;
  }
  if (engine && !lost) { enterWalk(); return; }
  loading = true;
  const timer = setTimeout(() => {
    enterReading();
    showNotice('The model is taking longer to load.', 'Continue waiting', () => { wantsWalk = true; startEngine(); });
  }, 9000);
  let moduleReady = false;
  try {
    const { createExperience } = await import('./scene.mjs');
    moduleReady = true;
    engine = await createExperience(byId('scene'), frame);
    body.classList.add('scene-ready');
    if (isReading && wantsWalk) enterWalk();
    if (isReading) showNotice('The walkthrough is ready.', 'Open walkthrough', () => setReading(false));
    else { byId('render-notice').hidden = true; draw(current); }
  } catch (error) {
    dependencyFailed = !moduleReady;
    console.info('Room stills available.', error.message);
    enterReading();
    showNotice('Your browser is showing the room stills.', 'Try walkthrough', () => setReading(false));
  } finally { clearTimeout(timer); loading = false; }
}
function openDialog(title, html, trigger, kicker) {
  if (!dialog.open) focusReturn = trigger || document.activeElement;
  byId('dialog-title').textContent = title;
  byId('dialog-content').innerHTML = html;
  byId('dialog-eyebrow').textContent = kicker;
  if (!dialog.open) dialog.showModal();
  byId('close-dialog').focus();
}
function showRoom(trigger) {
  const room = roomById.get(trigger.dataset.file);
  if (!room) return;
  const chapter = chapters[Number(trigger.dataset.fromChapter)] || chapters.find(chapter => chapter.room === room.id && !chapter.chapterName);
  const finishClass = room.finish === 'travertine' ? 'stone' : room.finish === 'oak' ? 'oak' : 'plaster';
  const publishedStill=stillElement(chapter)?.querySelector('img');
  openDialog(chapterName(chapter), `<div class="room-meta">
    <div><span>Approximate area</span>${areaText(room)}</div><div><span>Ceiling</span>${heightText(room)}</div>
    <div><span>Plan dimensions</span>${room.dimensions}</div><div><span>Proposed finish</span>${room.finish}</div>
    </div>${publishedStill ? `<img class="room-file-render" src="${publishedStill.src}" alt="${chapterName(chapter)} with proposed finishes"><a class="file-link" download="${meta.name} - ${chapterName(chapter)}.webp" href="${publishedStill.src}">Download room render ↓</a>` : `<div class="room-file-swatch swatch ${finishClass}" aria-hidden="true"></div>`}
    <p>${room.text}</p><p class="fine">Openings, joinery and furniture are estimated.</p>
    <button class="dialog-action" data-visit="${chapter.chapterIndex}">Visit ${chapterName(chapter)}</button>`, trigger, `Room file / ${room.code}`);
}
function showIndex(trigger) {
  const entries = indexRooms.map(room => {
    const chapter = chapters.find(chapter => chapter.room === room.id && !chapter.chapterName) || chapters.find(chapter => chapter.room === room.id);
    return `<div class="index-row"><button data-visit="${chapter.chapterIndex}">${room.name}<small>${room.dimensions} · ${heightText(room)} ceiling</small></button><button class="index-file" aria-label="Open ${room.name} file" data-file="${room.id}" data-from-chapter="${chapter.chapterIndex}">Room file ＋</button></div>`;
  });
  openDialog('Room index', entries.join(''), trigger, 'Room schedule');
}
byId('index-button').addEventListener('click', event => showIndex(event.currentTarget));
byId('closing-index').addEventListener('click', event => showIndex(event.currentTarget));
modeButton.addEventListener('click', () => setReading(!isReading));
byId('close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { if (focusReturn?.isConnected) focusReturn.focus({ preventScroll: true }); });
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
document.addEventListener('click', event => {
  const file = event.target.closest('[data-file]');
  const visit = event.target.closest('[data-visit]');
  if (file) showRoom(file);
  if (visit) { dialog.close(); jump(chapters[Number(visit.dataset.visit)]); }
});
for (const id of ['restart-button', 'footer-restart']) byId(id).addEventListener('click', () => jump(chapters[0]));
byId('section-button').addEventListener('click', () => {
  highCut = !highCut;
  byId('section-button').setAttribute('aria-pressed', String(highCut));
  byId('cut-label').textContent = highCut ? '2.20 m' : '1.20 m';
  engine?.setSectionHeight(highCut ? 2.2 : 1.2);
  draw(current);
});
for (const chapter of chapters) {
  const button = document.createElement('button');
  const number = String(chapter.chapterIndex + 1).padStart(2, '0');
  button.dataset.chapter = chapter.chapterIndex;
  button.textContent = number;
  button.title = chapterName(chapter);
  button.setAttribute('aria-label', `${number} ${chapterName(chapter)}`);
  button.addEventListener('click', () => jump(chapter));
  byId('chapter-buttons').append(button);
  byId('chapter-select').add(new Option(`${number} / ${chapterName(chapter)}`, String(chapter.chapterIndex)));
}
byId('chapter-select').addEventListener('change', event => jump(chapters[Number(event.target.value)]));
byId('previous-chapter').addEventListener('click', () => jump(chapters[activeIndex - 1]));
byId('next-chapter').addEventListener('click', () => jump(chapters[activeIndex + 1]));
addEventListener('scroll', scheduleScroll, { passive: true });
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const inStory = !isReading && byId('room-facts').getBoundingClientRect().top > innerHeight;
    sizeStory();
    if (inStory) scrollTo({ top: current * pixelsPerUnit, behavior: 'instant' });
    scheduleScroll();
  }, 90);
});
reducedMotion.addEventListener('change', event => { if (event.matches) enterReading(); });
byId('scene').addEventListener('webglcontextlost', event => {
  event.preventDefault();
  lost = true;
  body.classList.remove('scene-ready');
  enterReading();
  showNotice('The graphics connection was interrupted. Continue with the room stills.');
});
byId('scene').addEventListener('webglcontextrestored', () => {
  lost = false;
  body.classList.add('scene-ready');
  showNotice('The walkthrough has recovered.', 'Resume walkthrough', () => setReading(false));
});
// A still can fail independently of the model. Keep its room facts and offer the plan.
function replaceMissingStill(image) {
  if (!image.closest('.reading-room, .reading-ending')) return;
  const note = document.createElement('p');
  note.className = 'missing-still';
  note.append('This view could not load. ');
  const planLink = document.createElement('a');
  planLink.href = '#read-plan';
  planLink.textContent = 'View apartment plan';
  note.append(planLink);
  image.replaceWith(note);
}
for (const image of document.querySelectorAll('.reading img')) {
  image.addEventListener('error', () => replaceMissingStill(image), { once: true });
  if (image.complete && !image.naturalWidth) replaceMissingStill(image);
}
body.classList.add('interactive');
sizeStory();
draw(0);
if (query.has('resume-walk')) {
  const selected = chapters[Number(query.get('resume-walk'))] || chapters[0];
  const canonical = new URL(location.href);
  canonical.searchParams.delete('resume-walk');
  history.replaceState(history.state, '', canonical.href);
  jump(selected, 'instant');
  startEngine();
} else if (reducedMotion.matches || query.has('fallback') || location.hash.startsWith('#read-')) {
  enterReading();
  if (location.hash.startsWith('#read-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} else startEngine();
scheduleScroll();
if (query.has('review') || ['127.0.0.1', 'localhost'].includes(location.hostname)) {
  window.__residence = {
    get engine() { return engine; }, get reading() { return isReading; }, get current() { return current; },
    get unitPx() { return pixelsPerUnit; }, rooms, chapters, duration, setReading, render: draw,
    async start() { await startEngine(); return Boolean(engine); },
    seek(units) {
      current = clampUnits(units);
      scrollTo({ top: current * pixelsPerUnit, behavior: 'instant' });
      return draw(current);
    }
  };
}
