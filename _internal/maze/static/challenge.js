const form = document.querySelector('#strategy');
const byId = id => document.getElementById(id);
const recorded = location.protocol === 'file:' || new URLSearchParams(location.search).has('recorded');
const storageKey = recorded ? 'fly-recorded-scores-v1' : 'fly-policy-race-v2';
let attempts = [];
try {
  attempts = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
} catch { /* The round also works without browser storage. */ }
let busy = false;

function totalTime(result) {
  return result.flies.reduce((total, fly) => total + fly.time_ms, 0);
}
function qualifies(result) {
  return result.false_exclusions === 0 && result.collisions === 0;
}
function renderComparison(practice) {
  byId('comparison').hidden = practice.length < 2;
  if (practice.length < 2) return;
  const [before, after] = practice.slice(-2);
  const matches = [];
  for (const fly of after.flies) {
    const earlier = before.flies.find(item => item.fly === fly.fly);
    for (const fork of fly.forks || []) {
      const old = earlier?.forks?.find(item => item.number === fork.number && item.time === fork.time &&
        item.openings.every((view, i) => view.snapshot && view.snapshot === fork.openings[i].snapshot));
      if (!old || JSON.stringify(old) === JSON.stringify(fork)) continue;
      const changedInput = old.openings.some((view, i) => view.hz !== fork.openings[i].hz);
      matches.push({fly: fly.fly, old, fork, changedInput});
    }
  }
  // Prefer a fork where the new evidence changed both an input and the observed turn.
  function priority(match) {
    if (!match.changedInput) return 0;
    return match.old.turn === match.fork.turn ? 1 : 2;
  }
  matches.sort((a,b) => priority(b) - priority(a) || a.fork.time - b.fork.time);
  const match = matches[0];
  byId('comparison-data').hidden = !match;
  if (!match) {
    byId('comparison-caption').textContent = before.flies.some(f => !f.forks)
      ? 'Run another practice to compare recorded fork evidence.'
      : 'Both attempts showed the same evidence, inputs, and turns at the matched forks.';
    return;
  }
  byId('comparison-caption').textContent = match.fly + ', fork ' + match.fork.number +
    ' at ' + (match.fork.time / 1000).toFixed(2) + ' s. Both attempts saw the same two views. Which input changed, and did the fly turn differently?';
  const rows = byId('fork-rows');
  rows.replaceChildren();
  for (const [i, fork] of [match.old, match.fork].entries()) {
    const row = rows.insertRow();
    row.insertCell().textContent = String(practice.length - 1 + i);
    for (const view of fork.openings) {
      const evidence = view.source ? view.source + ' · ' + view.outcome + ' · cosine ' + view.score.toFixed(4) : 'No match';
      row.insertCell().textContent = evidence + ' · ' + view.hz + ' Hz';
    }
    row.insertCell().textContent = fork.turn;
  }
}
function render() {
  const practice = attempts.filter(a => a.strategy.round === 'practice');
  const final = attempts.find(a => a.strategy.round === 'final');
  const submitted = Boolean(final);
  if (final) {
    for (const name of ['keep', 'duplicate', 'threshold']) {
      form.elements.namedItem(name).value = final.strategy[name];
    }
  }
  byId('practice').disabled = busy || submitted;
  const eligible = recorded ? practice.length > 0 : form.elements.namedItem('policy').value === 'saved' &&
    ['baseline','saved'].every(policy => practice.some(run => run.strategy.policy === policy));
  byId('final').disabled = busy || !eligible || submitted;
  form.querySelector('fieldset').disabled = busy || submitted;
  const body = document.querySelector('#history tbody');
  body.replaceChildren();
  const best = practice.filter(a => qualifies(a) && (recorded || a.strategy.policy !== 'extension')).sort((a,b) => b.exited - a.exited || totalTime(a) - totalTime(b))[0];
  for (const [i, attempt] of practice.entries()) {
    const row = body.insertRow();
    const strategy = attempt.strategy;
    for (const value of [String(i+1) + (attempt === best ? ' · Best' : ''), strategy.policy || "Recorded", strategy.keep, strategy.duplicate, strategy.threshold, attempt.exited + '/8', (totalTime(attempt)/1000).toFixed(2) + ' s' + (qualifies(attempt) ? '' : ' · unqualified')]) {
      row.insertCell().textContent = value;
    }
  }
  byId('history').hidden = !practice.length;
  renderComparison(practice);
  const result = attempts.find(a => a.strategy.round === 'final') || attempts.at(-1);
  if (!result) return;
  byId('result').hidden = false;
  byId('round').textContent = result.strategy.round === 'final' ? 'Final score' : 'Practice score';
  byId('score').textContent = result.exited + '/8 exits · ' + (totalTime(result)/1000).toFixed(2) + ' s total';
  byId('details').textContent = (qualifies(result) ? 'Qualifying run.' : 'Unqualified run.') + ' Mean time ' + (result.mean_time_ms/1000).toFixed(2) + ' s. Mean path ' + result.mean_path.toFixed(0) + ' world units. START returns ' + result.returns + ' · dead ends ' + result.dead_ends + ' · collisions ' + result.collisions + ' · false exclusions ' + result.false_exclusions + '.';
  byId('flies').replaceChildren(...result.flies.map(fly => {
    const badge = document.createElement('span');
    badge.textContent = fly.fly + ' ' + (fly.exit ? (fly.time_ms/1000).toFixed(2) + ' s' : 'timeout');
    return badge;
  }));
  byId('slots').replaceChildren(...result.slots.map(slot => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = slot.image;
    image.alt = 'Original entrance capture by ' + slot.source;
    const caption = document.createElement('figcaption');
    caption.textContent = slot.source + ' · ' + slot.outcome;
    figure.append(image, caption);
    return figure;
  }));
  byId('evidence').textContent = result.slots.length + ' of ' + result.pool_size + ' observations shared. ' + result.memory_uses + ' inputs changed across ' + result.queries + ' queries. Seeds ' + result.seeds[0] + '–' + result.seeds.at(-1) + '.';
}
async function getScore(strategy) {
  if (recorded) {
    const result = window.RECORDED_SCORES.find(run =>
      Object.keys(strategy).every(key => run.strategy[key] === strategy[key]));
    if (!result) throw new Error('This strategy has no recorded run.');
    return result;
  }
  const response = await fetch('/api/challenge', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(strategy)});
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : 'The challenge could not run.');
  return result;
}

function loadRecordings() {
  busy = true;
  byId('workshop').href = location.protocol === 'file:' ? '../../../Start here.html' : '/replay';
  byId('workshop').textContent = location.protocol === 'file:' ? '← Start here' : '← Recorded maze';
  document.querySelector('.intro').textContent = 'Recorded challenge. Pick a strategy to replay its measured result. Most exits wins. Total time breaks ties.';
  byId('status').textContent = 'Opening local recordings…';
  render();
  const script = document.createElement('script');
  script.onload = () => {
    for (const name of ['duplicate', 'threshold']) {
      const input = form.elements.namedItem(name);
      const select = document.createElement('select');
      select.name = name;
      const values = new Set(window.RECORDED_SCORES.map(run => run.strategy[name]));
      for (const value of values) select.add(new Option(value, value));
      select.value = String(Number(input.defaultValue));
      input.replaceWith(select);
    }
    busy = false;
    byId('status').textContent = 'Practice first. Your final uses fresh seeds. All results come from recorded neural runs.';
    render();
  };
  script.onerror = () => { byId('status').textContent = 'The recordings are missing. Open the complete workshop folder from the presenter.'; };
  script.src = 'recorded-scores.js';
  document.head.append(script);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || byId('practice').disabled) return;
  const round = event.submitter?.value || 'practice';
  if (round === 'final' && byId('final').disabled) return;
  const values = new FormData(form);
  const strategy = {round, keep:values.get('keep'), duplicate:Number(values.get('duplicate')), threshold:Number(values.get('threshold'))};
  if (!recorded) strategy.policy = form.elements.namedItem('policy').value;
  busy = true;
  render();
  byId('status').textContent = 'Computing eight matched neural runs. First use of a group also computes its donor observations.';
  try {
    const result = await getScore(strategy);
    attempts.push(result);
    try { sessionStorage.setItem(storageKey, JSON.stringify(attempts)); } catch {}
    byId('status').textContent = round === 'final' ? 'Read your final score to the room.' : 'Inspect your three slots. Predict what one change will do before running again.';
  } catch (error) {
    byId('status').textContent = error.message;
  } finally {
    busy = false;
    render();
  }
});
const policySelect = form.elements.namedItem('policy');
function showSettings() {
  const extension = recorded || policySelect.value === 'extension';
  for (const name of ['keep','duplicate','threshold']) {
    form.elements.namedItem(name).parentElement.style.display = extension ? '' : 'none';
  }
  form.querySelector('fieldset + p').textContent = extension
    ? 'Choose which records to keep and how close a match must be.'
    : 'All teams use the same three records per group. Run baseline and saved policy in practice to unlock the final. Save memory.py before each run.';
}
byId('policy-control').style.display = recorded ? 'none' : '';
policySelect.addEventListener('change', () => { showSettings(); render(); });
if (!recorded && attempts.at(-1)?.strategy.policy) policySelect.value = attempts.at(-1).strategy.policy;
showSettings();
if (recorded) loadRecordings();
else {
  byId('recorded-link').hidden = false;
  render();
}
