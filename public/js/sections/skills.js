// Skills: browse them by group or level, or paste a job ad and see how well they match.
import { SKILL_GROUPS as GROUPS, SKILL_LEVELS as LEVELS } from '../core/choices.js';
import { $, $$, esc, press, scrollBehavior } from '../core/dom.js';

const levelBars = (level) => `<i class="lv l${level}" aria-hidden="true"><b></b><b></b><b></b></i>`;
const filterButton = (key, content) => `<button type="button" data-k="${key}" aria-pressed="false">${content}</button>`;

export function initSkills({ site }, { askChat }) {
  const { list: skills, gaps, roles } = site.skills;
  const chips = renderChips(skills).map((node, i) => ({ node, skill: skills[i] }));
  const filterBy = initBrowse(chips, askChat);
  initMatcher(chips, { gaps, roles }, filterBy);
  initViewSwitch();
}

function renderFilters(skills) {
  $('#skStat').innerHTML = [3, 2, 1]
    .map((level) => {
      const count = skills.filter((skill) => +skill.level === level).length;
      return filterButton(`l${level}`, `${levelBars(level)}<b>${count}</b><span>${LEVELS[level]}</span>`);
    })
    .join('');
  $('#skTabs').innerHTML = [['hit', 'Your match'], ['all', 'All'], ...Object.entries(GROUPS)]
    .map(([key, name]) => filterButton(key, name))
    .join('');
  return $$('#skTabs button,#skStat button');
}

/**
 * The skill cloud, its filters and the card of one skill. chips: [{ node, skill }].
 * Returns filterBy(key). key: 'all', 'hit' (fits the job ad), a level such as 'l3', or a group.
 */
function initBrowse(chips, askChat) {
  const filters = renderFilters(chips.map(({ skill }) => skill));

  const showSkill = ({ node, skill }) => {
    press(
      chips.map((chip) => chip.node),
      node,
    );
    $('#skDet').innerHTML = `<span class="kick">${GROUPS[skill.group]}</span><h3>${esc(skill.name)}</h3>
      <p class="lvl">${levelBars(skill.level)} ${LEVELS[skill.level]}</p><p>${esc(skill.how)}</p>
      ${skill.proof ? `<p class="small">Proof: ${esc(skill.proof)}</p>` : ''}
      <button type="button" class="skask">Ask me about it</button>`;
    $('#skDet .skask').onclick = () => {
      $('#ask').scrollIntoView({ behavior: scrollBehavior });
      askChat(`Tell me about ${skill.name.toLowerCase()}`);
    };
  };
  const passes = ({ node, skill }, key) => {
    if (key === 'all') return true;
    if (key === 'hit') return node.classList.contains('hit');
    return key === `l${skill.level}` || key === skill.group;
  };
  const filterBy = (key) => {
    press(
      filters,
      filters.find((button) => button.dataset.k === key),
    );
    for (const chip of chips) chip.node.hidden = !passes(chip, key);
    const first = chips.find(({ node }) => !node.hidden);
    if (first) showSkill(first);
  };

  for (const chip of chips) {
    chip.node.onclick = () => showSkill(chip);
    chip.node.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') showSkill(chip);
    };
  }
  for (const button of filters) button.onclick = () => filterBy(button.dataset.k);
  filterBy('sup');

  return filterBy;
}

/** The box where visitors paste a job ad, or pick a sample role. */
function initMatcher(chips, { gaps, roles }, filterBy) {
  const matchTab = $('#skTabs [data-k=hit]');
  matchTab.hidden = true;

  const match = (ad) => {
    const text = ` ${ad.toLowerCase()} `;
    const mentions = (item) => new RegExp(item.match).test(text);
    const hits = chips.filter(({ skill }) => mentions(skill));
    const missing = gaps.filter(mentions).map((gap) => gap.label);
    for (const chip of chips) chip.node.classList.toggle('hit', hits.includes(chip));
    renderResult(
      hits.map(({ skill }) => skill),
      missing,
    );
    if (!hits.length && !missing.length) return;
    matchTab.hidden = !hits.length;
    filterBy(hits.length ? 'hit' : 'all');
  };

  const adBox = $('#skAd');
  $('#skRoles').innerHTML = roles.map((role) => `<button type="button">${esc(role.name)}</button>`).join('');
  const roleButtons = $$('#skRoles button');
  roleButtons.forEach((button, i) => {
    button.onclick = () => {
      adBox.value = roles[i].ad;
      press(roleButtons, button);
      match(roles[i].ad);
    };
  });
  $('#skGo').onclick = () => {
    const ad = adBox.value.trim();
    press(roleButtons, null);
    if (ad) match(ad);
    else adBox.focus();
  };
}

function renderChips(skills) {
  $('#skCloud').innerHTML = skills
    .map(
      (skill, i) =>
        `<button type="button" class="sk" data-i="${i}" data-c="${skill.group}" aria-pressed="false">${esc(skill.name)}${levelBars(skill.level)}</button>`,
    )
    .join('');
  return $$('#skCloud .sk');
}

function renderResult(hits, missing) {
  const box = $('#skRes');
  if (!hits.length && !missing.length) {
    box.innerHTML = "<p>I couldn't find skills in that text. Try pasting the requirements part of the job ad.</p>";
    return;
  }
  // a missing skill weighs more than a matching one, so the score stays honest
  const percent = Math.round((hits.length / (hits.length + missing.length * 1.5)) * 100);
  const mostlyDaily = hits.filter((skill) => +skill.level === 3).length * 2 >= hits.length;
  const [skillWord, verb] = hits.length > 1 ? ['skills', 'are'] : ['skill', 'is'];
  const gapLine = missing.length
    ? `<p class="gap">Not yet: ${missing.map(esc).join(', ')}. I'll say so honestly, and I learn fast.</p>`
    : `<p class="gap ok">Nothing in your list that I haven't done.</p>`;
  box.innerHTML = `<div class="ring" style="--p:0deg"><b>${percent}%</b></div>
    <div>
      <p><b>${hits.length} ${skillWord} you asked for</b> ${verb} part of my work${mostlyDaily ? ', most of them every day' : ''}.</p>
      ${gapLine}
      <p class="small">Matched skills are ready in <button type="button" class="skgo">Browse my skills</button>, under Your match.</p>
    </div>`;
  $('.skgo', box).onclick = () => $('.skseg [data-v=x]').click();
  // two frames, so the ring animates from zero
  requestAnimationFrame(() =>
    requestAnimationFrame(() => $('.ring', box).style.setProperty('--p', `${percent * 3.6}deg`)),
  );
}

/** "Browse my skills" / "Check my fit". */
function initViewSwitch() {
  const buttons = $$('.skseg button');
  for (const button of buttons)
    button.onclick = () => {
      $('.skw').classList.toggle('vm', button.dataset.v === 'm');
      press(buttons, button);
    };
}
