const el = (id) => document.getElementById(id);
const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const node = (tag, text = '') => {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
};
const read = async (path) => {
  const r = await fetch(path);
  if (!r.ok) throw Error('Could not load the team index. Reload and try again.');
  return r;
};
let index, original, current, reviewed;
function parse(raw) {
  const sets = raw.trim().split(/\r?\n\s*\r?\n/);
  if (sets.length !== 6) throw Error('Paste six complete sets separated by blank lines.');
  const out = sets.map((set) => {
    const [header, ...lines] = set.split(/\r?\n/);
    const [first, item = ''] = header.split(/\s+@\s+/);
    const name = first
      .trim()
      .replace(/\s+\([MF]\)$/, '')
      .replace(/^.*\(([^()]+)\)$/, '$1');
    const k = key(name),
      mon = index.mons[k];
    if (!Object.hasOwn(index.mons, k)) throw Error('Unknown species or form: ' + name);
    const ability = lines
      .find((l) => l.startsWith('Ability:'))
      ?.slice(8)
      .trim();
    const moves = lines.filter((l) => l.trim().startsWith('-')).map((l) => l.trim().slice(1).trim());
    if (moves.length !== 4 || moves.some((x) => !x))
      throw Error('Include four moves for ' + mon.name + '.');
    return { ...mon, k, item, ability, moves, raw: set, mega: index.stones[key(item) + '/' + k] };
  });
  if (new Set(out.map((m) => m.k)).size !== 6) throw Error('Use six different Pokémon.');
  return out;
}
function display() {
  const k = el('keep').value;
  el('keep').dataset.previous = k;
  const focus = current.find((m) => m.k === k);
  const chosen = el('mega')?.value;
  const roster = current.map((m) => (chosen === m.k ? m.mega : m));
  el('scope').textContent =
    index.season +
    ' type chart. Orange indicates a weakness, green a resistance or immunity. Field and abilities are excluded. ' +
    roster
      .filter((m) => m.ability === 'Levitate')
      .map((m) => m.name + ' has Levitate, which normally grants Ground immunity.')
      .join(' ');
  const table = node('table'),
    head = table.createTHead().insertRow();
  for (const label of ['Attack', ...roster.map((m) => m.name)]) head.append(node('th', label));
  const body = table.createTBody();
  const rows = Object.entries(index.chart).map(([type, chart]) => [
    type,
    roster.map((m) => m.types.reduce((x, t) => x * chart[t], 1)),
  ]);
  const weaknesses = (row) => row[1].filter((x) => x > 1).length;
  rows.sort((a, b) => weaknesses(b) - weaknesses(a));
  for (const [type, cells] of rows) {
    const row = body.insertRow();
    row.append(node('th', type));
    for (const n of cells) {
      const td = row.insertCell();
      td.className = n > 1 ? 'weak' : n < 1 ? 'resist' : '';
      td.textContent = n === 1 ? '·' : n + '×';
    }
  }
  el('matrix').replaceChildren(table);
  const h = index.history[k];
  el('histTitle').textContent = focus.name + ' appeared on ' + (h?.count || 0) + ' archived team sheets';
  el('history').replaceChildren(
    ...(h?.sets || []).map((s) =>
      node('p', s.city + ' #' + s.index + ' · ' + s.item + ' · ' + s.moves.join(' / ')),
    ),
  );
  const changes = [];
  for (const m of original) {
    const next = current.find((x) => x.k === m.k);
    if (!next) changes.push('Removed ' + m.name);
    else if (m.raw !== next.raw) {
      const bits = ['item', 'ability']
        .filter((f) => m[f] !== next[f])
        .map((f) => (m[f] || 'none') + ' → ' + (next[f] || 'none'));
      for (const [a, b, sign] of [
        [m, next, '−'],
        [next, m, '+'],
      ])
        bits.push(...a.moves.filter((v) => !b.moves.includes(v)).map((v) => sign + v));
      if (
        m.raw
          .split('\n')
          .filter((l) => /^(EVs|SPs?|IVs):| Nature/.test(l))
          .join() !==
        next.raw
          .split('\n')
          .filter((l) => /^(EVs|SPs?|IVs):| Nature/.test(l))
          .join()
      )
        bits.push('spread or nature changed');
      changes.push(m.name + ' · ' + (bits.join(' / ') || 'set text changed'));
    }
  }
  for (const m of current) if (!original.some((x) => x.k === m.k)) changes.push('Added ' + m.name);
  el('diff').textContent =
    changes.join('\n') ||
    'Original six saved for this session. Edit a set or replace a teammate to compare.';
  el('notice').textContent = '';
  el('brief').disabled = el('save').disabled = el('paste').value !== reviewed;
}
async function review(demo = false) {
  try {
    index ??= await (await read('data/team-index.json')).json();
    if (demo && el('paste').value.trim() && !confirm('Replace this paste with the demo?')) return;
    const raw = demo ? await (await read('research/torterra.txt')).text() : el('paste').value;
    const parsed = parse(raw);
    const keep = el('keep').value;
    if (!demo && original && !parsed.some((m) => m.k === keep))
      throw Error('This edit removes your favourite. Keep it or start a new team.');
    if (!original || demo) {
      original = parsed;
      el('goal').value = '';
      el('keep').replaceChildren(...parsed.map((m) => new Option(m.name, m.k)));
    }
    current = parsed;
    reviewed = raw;
    el('paste').value = raw;
    const select = node('select');
    select.id = 'mega';
    select.setAttribute('aria-label', 'Planned Mega');
    select.add(new Option('Base forms', ''));
    for (const m of current) if (m.mega) select.add(new Option(m.mega.name, m.k));
    el('forms').replaceChildren(...(select.length > 1 ? [select] : []));
    el('result').hidden = false;
    el('error').textContent = '';
    el('begin').textContent = 'Compare edit';
    el('demo').textContent = 'Start a new team';
    display();
    el('result').scrollIntoView();
  } catch (e) {
    el('error').textContent = e.message;
  }
}
el('demo').onclick = () => {
  if (!original) return review(true);
  if (!confirm('Clear this comparison and start another team?')) return;
  original = current = null;
  el('result').hidden = true;
  el('paste').value = '';
  el('error').textContent = '';
  el('begin').textContent = 'Review my team';
  el('demo').textContent = 'Try Torterra';
  el('paste').focus();
};
el('begin').onclick = () => review();
el('keep').onchange = () => {
  if (!current.some((m) => m.k === el('keep').value)) {
    el('keep').value = el('keep').dataset.previous;
    el('notice').textContent = 'Restore the original to keep a removed teammate.';
    return;
  }
  display();
};
el('forms').onchange = display;
el('reset').onclick = () => {
  el('paste').value = original.map((m) => m.raw).join('\n\n');
  review();
};
el('revise').onclick = () => {
  el('paste').scrollIntoView({ block: 'center' });
  el('paste').focus({ preventScroll: true });
};
function briefing() {
  return [
    'Review this Pokémon Champions doubles team. Keep ' + el('keep').selectedOptions[0].text + '.',
    el('goal').value,
    'Check current legality and the chosen four. Separate historical sets from current mechanics. Show what the change costs.',
    'Planned form: ' + (el('mega')?.selectedOptions[0].text || 'Base forms'),
    el('diff').textContent,
    'Original',
    original.map((x) => x.raw).join('\n\n'),
    'Draft',
    current.map((x) => x.raw).join('\n\n'),
  ].join('\n\n');
}
el('save').onclick = () => {
  const a = node('a');
  a.href = URL.createObjectURL(new Blob([briefing()], { type: 'text/plain' }));
  a.download = 'gimmikghoul-comparison.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
el('brief').onclick = async () => {
  try {
    await navigator.clipboard.writeText(briefing());
    el('notice').textContent = 'Copied both sets of six and your goal.';
  } catch {
    el('notice').textContent = 'Use Save comparison instead.';
  }
};

el('paste').oninput = () => {
  if (current) {
    el('brief').disabled = el('save').disabled = true;
    el('notice').textContent = 'Compare your edit before exporting.';
  }
};
