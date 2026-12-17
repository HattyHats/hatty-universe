import { PLANETS_DATA, MOONS_DATA, SECTORS } from './planets-data.js';

const catalog = document.querySelector('#mission-catalog');
const browse = document.querySelector('#mission-browse');
const search = document.querySelector('#mission-search');
const sectors = document.querySelector('#mission-sector');
const list = document.querySelector('#mission-results');
const count = document.querySelector('#mission-count');
const start = document.querySelector('#mission-first-flight');
const resume = document.querySelector('#mission-resume');
const enter = document.querySelector('#splash-enter');
const title = document.querySelector('#mission-resume-title');
const label = document.querySelector('#mission-resume-place');
const lastKey = 'hatty.mission.last-world.v1';
const worlds = [...PLANETS_DATA, ...MOONS_DATA].sort((a, b) => a.label.localeCompare(b.label));
const byId = new Map(worlds.map(world => [world.id, world]));
const searchText = value => String(value ?? '').toLocaleLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '');

function tag(name, content, style) {
  const node = document.createElement(name);
  if (content) node.textContent = content;
  if (style) node.className = style;
  return node;
}

for (const sector of Object.values(SECTORS)) {
  const option = tag('option', sector.name);
  option.value = sector.key;
  sectors.append(option);
}
const indexed = worlds.map(world => ({
  world,
  searchable: searchText([world.label, world.category, world.desc, SECTORS[world.sector]?.name].join(' ')),
}));

function render() {
  const terms = searchText(search.value).trim().split(/\s+/).filter(Boolean);
  const matches = indexed.filter(({world, searchable}) =>
    (!sectors.value || world.sector === sectors.value) && terms.every(term => searchable.includes(term))
  );
  const items = document.createDocumentFragment();
  for (const {world} of matches) {
    const card = tag('li', null, 'mission-world');
    card.append(tag('h3', world.label), tag('span', SECTORS[world.sector]?.shortName ?? world.category, 'mission-kicker'));
    if (world.desc) card.append(tag('p', world.desc));
    if (typeof world.url === 'string' && world.url.startsWith('https://') && world.id !== 'hatty-sun') {
      const url = tag('a', 'Open website', 'mission-plain');
      url.href = world.url;
      url.target = '_blank';
      url.rel = 'noopener noreferrer';
      url.setAttribute('aria-label', 'Open ' + world.label + ' website (new tab)');
      card.append(url);
    }
    items.append(card);
  }
  if (matches.length === 0) items.append(tag('li', 'No matching worlds. Try a shorter search or choose All sectors.', 'mission-empty'));
  list.replaceChildren(items);
  const n = matches.length;
  count.textContent = n === worlds.length ? `All ${n} worlds` : `${n} matching ${n === 1 ? 'world' : 'worlds'}`;
}

function lastWorld() {
  try { return byId.get(localStorage.getItem(lastKey)); } catch { return undefined; }
}
function isFlightReady() {
  return !enter.disabled && enter.dataset.bootFallback !== '1' && Boolean(window.startMissionFlight);
}
function sync() {
  const last = lastWorld();
  const ready = isFlightReady();
  start.disabled = !ready;
  resume.disabled = !ready;
  title.textContent = last ? 'Continue exploring' : 'Try the rover';
  label.textContent = last ? `Return to ${last.label} orbit` : 'Land on Cardano';
}
window.hattyMission = {
  lastWorldId: () => lastWorld()?.id,
  rememberWorld(id) {
    if (!byId.has(id) || id === 'hatty-sun') return;
    try { localStorage.setItem(lastKey, id); } catch { /* Resume is optional. */ }
    sync();
  },
};

browse.addEventListener('click', () => {
  render();
  if (!catalog.open) catalog.showModal();
  // Focus the first button, not the search field that summons mobile keyboards.
  catalog.querySelector('button').focus();
});
catalog.addEventListener('keydown', event => {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    catalog.close();
  }
});
catalog.addEventListener('close', () => { if (!document.body.classList.contains('universe-entered')) browse.focus(); });
search.addEventListener('input', render);
sectors.addEventListener('change', render);
start.addEventListener('click', () => { if (isFlightReady()) window.enterUniverse('guided'); });
resume.addEventListener('click', () => { if (isFlightReady()) window.enterUniverse(lastWorld() ? 'resume' : 'rover'); });
new MutationObserver(sync).observe(enter, {attributes: true, attributeFilter: ['disabled','data-boot-fallback']});

const pilot = document.querySelector('#mission-pilot');
const pilotOpen = document.querySelector('#mission-pilot-open');
document.querySelector('#mission-roll-pilot').addEventListener('click', () => {
  if (window.randomizePilotName?.()) pilotOpen.click();
});
pilotOpen.addEventListener('click', () => {
  if (!pilot.open) pilot.showModal();
  pilot.querySelector('#splash-pilot-input')?.focus();
});
pilot.addEventListener('keydown', event => {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    pilot.close();
  }
});
pilot.addEventListener('close', () => pilotOpen.focus());
window.addEventListener('load', sync, {once: true});
window.addEventListener('storage', event => { if (event.key === lastKey || event.key === null) sync(); });
sync();
