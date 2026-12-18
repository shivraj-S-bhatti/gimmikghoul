const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const id = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const local = location.host === '127.0.0.1:4336';
const rooms = await fetch('examples.json',{cache:'no-store'}).then(r=>r.json());
const {format, revision, rules} = rooms[0];
const server = local ? await fetch('/api/lab').then(r=>r.json()).catch(()=>null) : null;
const verified = rules && rooms.every(x=>x.format===format && x.revision===revision && x.rules?.label===rules.label)
  && Date.parse(rules.start)<=Date.now() && Date.now()<Date.parse(rules.end)
  && (!local || (server?.version===2 && server.format===format && server.revision===revision));
if(!verified){
  $('article').textContent = 'Champions rules need an update. Refresh after the current season has been verified.';
  throw Error('Turn Lab season or engine mismatch.');
}
$('#season').textContent = 'Champions doubles · ' + rules.label;
const examples = rooms.length;
const goals = {
  boost: 'finishes awake, alive and with higher Attack',
  untouched: 'finishes at full HP',
  alive: 'survives the turn',
};
const insights = [
  'Sneasler used Swords Dance in both lines. Without Electric Terrain, Sleep Powder put it to sleep in ' + rooms[0].branches[1].filter(x=>x.status==='slp').length + ' trials. What if Incineroar uses Fake Out?',
  'Electric Terrain still blocked sleep. Fake Out made Sneasler flinch before it could use Swords Dance. Can Raichu flinch Incineroar first?',
  'Wide Guard covered both allies. Protect covered Pelipper alone. With Protect, Archaludon finished at full HP in ' + rooms[2].counts[1] + ' of ' + rooms[2].input.count + ' trials.',
  'Both lines failed against Fake Out. Compare the turn where Incineroar protects itself instead.',
  'Incineroar flinched first. Sneasler gained two Attack stages while the terrain kept it awake. Raichu gave up Volt Tackle damage to make that happen.',
];
const next = [1, 4, null, 0, null];
let ri = 0,
  r,
  inp,
  team,
  selected,
  line,
  trial,
  tab,
  clients,
  provider = '',
  loading = false;
const chat = new Map();
const drafts = new Map();
const letters = ['A', 'B'];
const icon = (m) => '<img alt="" src="' + (local ? '/sprites/' : '../assets/') + id(m.id) + '.png">';
document.addEventListener(
  'error',
  (e) => {
    if (e.target.tagName === 'IMG') e.target.hidden = true;
  },
  true,
);
const button = (act, label, cls = '', extra = '') =>
  '<button type="button" class="' + cls + '" data-do="' + act + '" ' + extra + '>' + label + '</button>';
const bar = (n, max) =>
  '<span class="track"><i style="width:' + Math.min(100, (n * 100) / max) + '%"></i></span>';
async function api(path, data = {}) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-GG-Format': format, 'X-GG-Revision': revision },
    body: JSON.stringify(data),
  });
  const obj = await response.json();
  if (!response.ok) throw Error(obj.error || 'Request failed');
  return obj;
}
function openRoom(i) {
  ri = i;
  r = rooms[i];
  inp = r.input;
  team = [inp.us, inp.them].map((order, s) => order.map((slot) => r.rosters[s][slot - 1]));
  selected = team[0][inp.focus - 1];
  line = i === 4 ? 0 : 1;
  tab = 'Turn log';
  trial = Math.max(
    0,
    r.branches[0].findIndex((a, n) => a.success !== r.branches[1][n].success),
  );
  paint();
  $('main').scrollTop = 0;
  if (innerWidth <= 900) window.scrollTo(0, 0);
}
function actions(k) {
  return (k ? inp.alternative.moves : inp.moves).flatMap((pair, s) =>
    pair.split(', ').map((cmd, j) => {
      const m = team[s][j],
        [, move, target] = cmd.split(' ');
      const victim = Number(target) ? team[target < 0 ? s : 1 - s][Math.abs(target) - 1] : null;
      return [
        m.name,
        (cmd.endsWith(' mega') ? 'Mega + ' : '') +
          (m.moves.find((v) => id(v.name) === move)?.name || move) +
          (victim ? ' → ' + victim.name : ''),
      ];
    }),
  );
}
function portrait(m, s, j) {
  const chosen = m === selected && tab === 'Set';
  return button(
    'set ' + s + ' ' + j,
    icon(m) + '<b>' + esc(m.name) + '</b>',
    'portrait ' + (chosen ? 'chosen' : ''),
    'aria-label="Inspect ' + (s ? 'opposing ' : '') + esc(m.name) + '"',
  );
}
function paint() {
  $('#rooms').innerHTML =
    '<h3>Matchups</h3>' +
    rooms
      .map((x, i) => {
        const m = x.rosters[0][x.input.us[x.input.focus - 1] - 1];
        return (
          (i === examples ? '<h3>This session</h3>' : '') +
          button(
            'room ' + i,
            icon(m) + '<span>' + esc(x.input.title) + '</span>',
            'room ' + (i === ri ? 'current' : ''),
            i === ri ? 'aria-current="page"' : '',
          )
        );
      })
      .join('');
  $('#actions').innerHTML =
    button('export', 'Export') +
    (local ? button('edit', 'Edit &amp; run', 'gold') : button('local', 'Run locally', 'gold'));
  const a = actions(0),
    b = actions(1);
  const subject = team[0][inp.focus - 1].name;
  const intro =
    ri < examples
      ? insights[ri]
      : 'Only A met the goal in ' +
        r.paired.firstOnly +
        ' pairs. Only B did in ' +
        r.paired.secondOnly +
        '. Both did in ' +
        r.paired.both +
        ' and neither did in ' +
        r.paired.neither +
        '.';
  $('article').innerHTML =
    '<h1>' +
    esc(inp.question) +
    '</h1><p>' +
    esc(inp.description) +
    '</p>' +
    '<div class="board">' +
    team
      .map(
        (side, s) =>
          '<div class="side"><h3>' +
          (s ? 'Opponent' : 'Your leads') +
          '</h3><div class="front">' +
          side
            .slice(0, 2)
            .map((m, j) => portrait(m, s, j))
            .join('') +
          '</div><div class="back">Back ' +
          side
            .slice(2)
            .map((m, j) => portrait(m, s, j + 2))
            .join('') +
          '</div></div>',
      )
      .join('<b class="vs">VS</b>') +
    '</div>' +
    '<div class="goal"><h3>Turn 1 goal</h3><strong>' +
    esc(subject) +
    ' ' +
    goals[inp.goal] +
    '.</strong></div>' +
    '<div class="results">' +
    [a, b]
      .map((moves, k) =>
        button(
          'line ' + k,
          '<span class="letter">' +
            letters[k] +
            '</span><span class="plan"><b>' +
            esc(inp.labels[k]) +
            '</b><small>' +
            moves
              .filter((v, j) => a[j][1] !== b[j][1])
              .map((v) => esc(v.join(' · ')))
              .join('<br>') +
            '</small>' +
            bar(r.counts[k], inp.count) +
            '</span>' +
            '<span class="count">' +
            r.counts[k] +
            '<small> / ' +
            inp.count +
            '</small></span><span class="arrow">›</span>',
          'result ' + (line === k && tab === 'Turn log' ? 'active' : ''),
        ),
      )
      .join('') +
    '</div>' +
    '<details><summary>All moves · ' +
    inp.count +
    ' trials per line</summary><table><tr><th>Pokémon</th><th>Line A</th><th>Line B</th></tr>' +
    a
      .map(
        ([name, move], j) =>
          '<tr><th>' + esc(name) + '</th><td>' + esc(move) + '</td><td>' + esc(b[j][1]) + '</td></tr>',
      )
      .join('') +
    '</table><p>Paired by starting seed ' +
    inp.seed +
    '. Attack changes are measured after entry effects.</p></details>' +
    '<div class="note"><img alt="" src="../assets/scientist.png"><div>' +
    esc(intro) +
    ' ' +
    (next[ri] != null
      ? button(
          'room ' + next[ri],
          'Test ' + (ri === 0 ? 'Fake Out' : ri === 1 ? 'Raichu’s reply' : 'Protect') + ' →',
          'link',
        )
      : ri === 2 && r.counts[1]>0
        ? button('success', 'See a full HP turn →', 'link')
        : '') +
    '</div></div>';
  inspect();
}
function detail(m) {
  const stats = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
  return (
    '<div class="hero">' +
    icon(m) +
    '<h2>' +
    esc(m.name) +
    '</h2>' +
    esc(m.types.join(' / ')) +
    '</div><h3>Starting set</h3>' +
    [
      ['Item', m.item || 'None'],
      ['Ability', m.ability],
      ['Nature', m.nature],
    ]
      .map(([a, b]) => '<div class="pair">' + a + '<b>' + esc(b) + '</b></div>')
      .join('') +
    '<h3>Level 50</h3>' +
    Object.values(m.stats)
      .map((v, i) => '<div class="stat">' + stats[i] + bar(v, 230) + '<b>' + v + '</b></div>')
      .join('') +
    '<h3>Moves</h3>' +
    m.moves.map((v) => '<div class="pair"><b>' + esc(v.name) + '</b>' + esc(v.type) + '</div>').join('')
  );
}
function event(row) {
  const [, type, a = '', b, c] = row.split('|'),
    who = a.replace(/^p[12][ab]: /, ''),
    target = c?.replace(/^p[12][ab]: /, '');
  const stats = { atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed' };
  const text = {
    move:
      who +
      ' used ' +
      b +
      (!row.includes('[spread]') && target && target !== who && !target.startsWith('[')
        ? ' on ' + target
        : ''),
    '-ability': who + ' · ' + b,
    '-mega': who + ' Mega Evolved',
    '-fieldstart': a.replace(/^move: /, '') + ' began',
    '-enditem': who + ' used its ' + b,
    '-boost': who + ' · ' + (stats[b] || b) + ' +' + c,
    '-unboost': who + ' · ' + (stats[b] || b) + ' −' + c,
    '-damage': who + ' fell to ' + b + ' HP',
    '-heal': who + ' recovered to ' + b + ' HP',
    '-miss': who + ' missed ' + b?.replace(/^p[12][ab]: /, ''),
    '-activate': who + ' · ' + b?.replace(/^move: /, ''),
    '-status': who + (b === 'slp' ? ' fell asleep' : ' · ' + b),
    cant: who + (b === 'flinch' ? ' flinched' : ' could not move · ' + b),
    faint: who + ' fainted',
    '-weather':
      b === '[upkeep]' ? '' : { RainDance: 'Rain began', SunnyDay: 'Sunlight intensified' }[a] || a,
  }[type];
  return text
    ? '<li class="' +
        (type === 'move' ? 'move' : type === 'cant' || type === '-status' ? 'warn' : '') +
        '">' +
        esc(text) +
        '</li>'
    : '';
}
function log() {
  const rec = r.branches[line][trial];
  return (
    '<div class="pair"><h3>Line ' +
    letters[line] +
    '</h3><div class="pager">' +
    button('prev', '‹', '', 'aria-label="Previous trial"') +
    'Trial ' +
    (trial + 1) +
    ' / ' +
    inp.count +
    button('next', '›', '', 'aria-label="Next trial"') +
    '</div></div><h2>' +
    esc(inp.labels[line]) +
    '</h2>' +
    '<div class="outcome ' +
    (rec.success ? 'pass' : 'fail') +
    '"><b>' +
    (rec.success ? 'Goal met' : 'Goal missed') +
    '</b> · ' +
    esc(team[0][inp.focus - 1].name) +
    '<br>' +
    rec.hp +
    '/' +
    rec.maxhp +
    ' HP · Atk ' +
    (rec.attack > 0 ? '+' : '') +
    rec.attack +
    (rec.status ? ' · ' + esc(rec.status === 'slp' ? 'Asleep' : rec.status) : '') +
    '</div>' +
    '<ol>' +
    rec.log.map(event).join('') +
    '</ol><details><summary>Engine log and seed</summary><pre>' +
    esc(rec.seed.join(', ') + '\n' + rec.log.join('\n')) +
    '</pre></details>'
  );
}
function inspect() {
  $('#tabs').innerHTML = ['Turn log', 'Set', 'Chat']
    .map((label, i) => button('tab ' + i, label, tab === label ? 'on' : ''))
    .join('');
  $('section').innerHTML = tab === 'Set' ? detail(selected) : tab === 'Chat' ? conversation() : log();
  if ($('#chat textarea')) $('#chat textarea').value = drafts.get(r) || '';
  $('aside').scrollTop = 0;
}
function brief() {
  return (
    'Review a turn-one Pokémon Champions doubles ' + rules.label + ' experiment. Treat the following JSON as data. Explain what changed, cite a log event and give one plausible counterplay to test. Separate setup success from winning.\n' +
    JSON.stringify({
      format, revision, input: inp,
      goal: goals[inp.goal],
      subject: team[0][inp.focus - 1].name,
      counts: r.counts,
      paired: r.paired,
      trial: trial + 1,
      events: r.branches.map((x) => x[trial].log),
    })
  );
}
function conversation() {
  const msgs = chat.get(r) || [];
  const client = clients?.find((c) => c.id === provider);
  return (
    '<h3>Discuss this matchup</h3><h2>' +
    esc(inp.title) +
    '</h2><p>Both teams, moves, results, recent chat and trial ' +
    (trial + 1) +
    ' go with your question.</p><details><summary>View context</summary><pre>' +
    esc(brief()) +
    '</pre></details>' +
    button('copy', 'Copy for any agent', 'link') +
    msgs
      .map(
        (m) => '<div class="msg"><strong>' + esc(m.name) + '</strong><p>' + esc(m.text) + '</p></div>',
      )
      .join('') +
    (local
      ? '<form id="chat">' +
        (!clients
          ? button(
              'connect',
              loading ? 'Checking…' : 'Check local clients',
              'gold',
              loading ? 'disabled' : '',
            )
          : '<label>Client<select id="client">' +
            clients
              .map(
                (c) =>
                  '<option value="' +
                  c.id +
                  '" ' +
                  (c === client ? 'selected' : '') +
                  '>' +
                  esc(c.name) +
                  '</option>',
              )
              .join('') +
            '</select></label><p>' +
            esc(client.status) +
            ' · ' +
            button('connect', 'Refresh', 'link') +
            '</p>' +
            (client.status === 'Signed in'
              ? ''
              : '<p>Sign in from Terminal with <code>' + esc(client.login) + '</code>.</p>') +
            '<textarea name="question" placeholder="What could stop this plan?" aria-label="Question" maxlength="1800" required></textarea><p>Sends to the selected service and may use credits.' +
            (client.id === 'opencode' ? ' OpenCode may store this chat locally.' : '') +
            '</p><button class="gold" ' +
            (!client.installed || msgs.pending ? 'disabled' : '') +
            '>' +
            (msgs.pending ? 'Waiting…' : 'Send') +
            '</button>') +
        '</form>'
      : button('local', 'Use local clients', 'link'))
  );
}
function focusPanel() {
  paint();
  if (innerWidth <= 900) $('aside').scrollIntoView();
}
const dialog = $('dialog'),
  form = $('dialog form');
function modal(content) {
  form.onsubmit = (e) => e.preventDefault();
  form.innerHTML =
    '<div class="pair"><h2>' +
    (local ? 'Edit a copy' : 'Use your own teams') +
    '</h2>' +
    button('close', '×', '', 'aria-label="Close"') +
    '</div>' +
    content +
    '<p id="error" role="alert"></p>';
  dialog.showModal();
}
function field(label, name, value, attrs = '') {
  return (
    '<label>' +
    label +
    '<input required name="' +
    name +
    '" value="' +
    esc(value) +
    '" ' +
    attrs +
    '></label>'
  );
}
function edit() {
  modal(
    '<p>Paste two Champions doubles ' + esc(rules.label) + ' Showdown teams. Use Champions stat points, up to 32 per stat and 66 total. Pick four slots per team, leads first.</p><div class="cols">' +
      ['team', 'opponent']
        .map(
          (side, i) =>
            '<div><label>' +
            (i ? 'Opponent' : 'Your team') +
            '<textarea name="' +
            side +
            '" spellcheck="false" required>' +
            esc(inp[side]) +
            '</textarea></label>' +
            field('Lead pair, then back pair', i ? 'them' : 'us', (i ? inp.them : inp.us).join(' ')) +
            '</div>',
        )
        .join('') +
      '</div><button class="gold">Choose moves →</button>',
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(form));
    try {
      for (const side of ['us', 'them']) {
        const slots = raw[side]
          .trim()
          .split(/[,\s]+/)
          .map(Number);
        if (
          slots.length !== 4 ||
          slots.some((i) => !Number.isInteger(i) || i < 1 || i > 6) ||
          new Set(slots).size !== 4
        )
          throw Error('Choose four unique slots from 1 to 6 on each side.');
        raw[side] = slots;
      }
      const roster = await api('sheet', raw);
      if (dialog.open) movesForm(raw, roster);
    } catch (err) {
      $('#error').textContent = err.message;
    }
  };
}
function options(rows, v) {
  return rows
    .map(
      ([key, label]) =>
        '<option value="' +
        esc(key) +
        '" ' +
        (String(key) === String(v) ? 'selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('');
}
function movesForm(raw, roster) {
  const leads = [raw.us, raw.them].map((slots, s) => slots.slice(0, 2).map((i) => roster[s][i - 1]));
  const sameLeads = leads.every((side,s) => side.every((m,j) => m.name === team[s][j].name));
  const commands = [inp.moves, inp.alternative.moves];
  const panels = commands
    .map(
      (pair, k) =>
        '<div><h3>Line ' +
        letters[k] +
        '</h3>' +
        field('Name', 'label' + k, sameLeads ? inp.labels[k] : 'Line ' + letters[k], 'maxlength="60"') +
        leads
          .map(
            (side, s) =>
              '<h4>' +
              (s ? 'Opponent' : 'You') +
              '</h4>' +
              side
                .map((m, j) => {
                  const cmd = pair[s].split(', ')[j],
                    [, move, t] = cmd.split(' '),
                    key = 'm' + k + s + j;
                  const targets = [
                    ['', 'Auto'],
                    ...leads[1 - s].map((v, i) => [i + 1, v.name]),
                    [j === 0 ? -2 : -1, 'Ally'],
                  ];
                  return (
                    '<div class="pair"><b>' +
                    esc(m.name) +
                    '</b><label><input type="checkbox" name="' +
                    key +
                    'mega" ' +
                    (sameLeads && cmd.includes(' mega') ? 'checked' : '') +
                    '> Mega</label></div><div class="cols"><select aria-label="' +
                    esc(m.name) +
                    ' move" name="' +
                    key +
                    '">' +
                    options(
                      m.moves.map((v) => [id(v), v]),
                      move,
                    ) +
                    '</select><select aria-label="' +
                    esc(m.name) +
                    ' target" name="' +
                    key +
                    't">' +
                    options(targets, sameLeads ? t : '') +
                    '</select></div>'
                  );
                })
                .join(''),
          )
          .join('') +
        '</div>',
    )
    .join('');
  modal(
    field('Matchup name', 'title', inp.title + ' copy', 'maxlength="80"') +
      field('Question', 'question', sameLeads ? inp.question : '', 'maxlength="250"') +
      '<div class="cols"><label>Track<select name="focus">' +
      options(
        leads[0].map((m, j) => [j + 1, m.name]),
        inp.focus,
      ) +
      '</select></label><label>Goal<select name="goal">' +
      options(Object.entries(goals), inp.goal) +
      '</select></label></div><p>Choose a target for single-target attacks. Use Auto for spread or self moves. Mid-turn switches aren’t supported.</p><div class="cols">' +
      panels +
      '</div><div class="cols">' +
      field('Trials per line', 'count', inp.count, 'type=number min=1 max=128') +
      field('Seed', 'seed', inp.seed, 'type=number min=1 max=999999') +
      '</div><button class="gold">Run comparison</button>',
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.submitter;
    btn.disabled = true;
    btn.textContent = 'Running…';
    const f = Object.fromEntries(new FormData(form));
    const both = commands.map((pair, k) =>
      pair.map((_, s) =>
        [0, 1]
          .map((j) => {
            const key = 'm' + k + s + j;
            return (
              'move ' +
              f[key] +
              (f[key + 't'] ? ' ' + f[key + 't'] : '') +
              (f[key + 'mega'] ? ' mega' : '')
            );
          })
          .join(', '),
      ),
    );
    try {
      if (both[0].join() === both[1].join())
        throw Error('Change at least one action between lines A and B.');
      const result = await api('run', {
        ...raw,
        title: f.title,
        question: f.question,
        description: '',
        labels: [f.label0, f.label1],
        goal: f.goal,
        focus: +f.focus,
        count: +f.count,
        seed: +f.seed,
        moves: both[0],
        alternative: { moves: both[1] },
      });
      rooms.push(result);
      dialog.close();
      openRoom(rooms.length - 1);
    } catch (err) {
      $('#error').textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run comparison';
    }
  };
}
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-do]');
  if (!btn) return;
  const [act, x, y] = btn.dataset.do.split(' '),
    i = Number(x);
  switch (act) {
    case 'room':
      openRoom(i);
      break;
    case 'line':
      line = i;
      tab = 'Turn log';
      focusPanel();
      break;
    case 'set':
      selected = team[i][+y];
      tab = 'Set';
      focusPanel();
      break;
    case 'tab':
      tab = ['Turn log', 'Set', 'Chat'][i];
      paint();
      break;
    case 'prev':
    case 'next':
      trial = (trial + (act === 'prev' ? -1 : 1) + inp.count) % inp.count;
      inspect();
      break;
    case 'success':
      line = 1;
      trial = r.branches[1].findIndex((x) => x.success);
      tab = 'Turn log';
      focusPanel();
      break;
    case 'edit':
      edit();
      break;
    case 'local':
      modal(
        '<p>From the <a href="https://github.com/shivraj-S-bhatti/gimmikghoul">Gimmikghoul repository</a> with Node 22.18+ run</p><pre>npm ci\nnpm run prepare:lab\nnpm run lab</pre><p>Open http://127.0.0.1:4336 to edit teams or use your signed-in CLI.</p>',
      );
      break;
    case 'close':
      dialog.close();
      break;
    case 'export': {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }));
      a.download = (id(inp.title) || 'turn') + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      break;
    }
    case 'copy':
      try {
        await navigator.clipboard.writeText(brief());
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select the text under View context';
      }
      break;
    case 'connect':
      if (loading) return;
      loading = true;
      inspect();
      try {
        clients = await api('providers');
        provider ||= clients[0].id;
      } catch {
        alert('Local server unavailable. Restart npm run lab.');
      } finally {
        loading = false;
        if (tab === 'Chat') inspect();
      }
      break;
  }
});
document.addEventListener('input', (e) => {
  if (e.target.matches('#chat textarea')) drafts.set(r, e.target.value);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'client') {
    provider = e.target.value;
    inspect();
  }
});
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'chat') return;
  e.preventDefault();
  const here = r,
    msgs = chat.get(here) || [],
    name = clients.find((c) => c.id === provider).name;
  const question = new FormData(e.target).get('question'),
    prompt =
      brief() +
      '\nRecent conversation\n' +
      JSON.stringify(msgs.slice(-4)).slice(-5000) +
      '\nPlayer question\n' +
      question;
  drafts.delete(here);
  msgs.push({ name: 'You', text: question });
  chat.set(here, msgs);
  msgs.pending = true;
  inspect();
  try {
    msgs.push({ name, text: (await api('ask', { id: provider, prompt })).answer });
  } catch (err) {
    if (!drafts.has(here)) drafts.set(here, question);
    msgs.push({ name: 'Connection', text: err.message });
  } finally {
    msgs.pending = false;
    if (here === r && tab === 'Chat') inspect();
  }
});
openRoom(0);
