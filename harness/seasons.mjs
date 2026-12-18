// Start inclusive, end exclusive. Add verified successors here before the rollover.
export const seasons = [
  {
    label: 'M-C',
    format: 'gen9championsvgc2026regmc',
    revision: 'a833737d8408322c8b1e821dee16af07b1fd9234',
    digest: 'c255b7b1acc707b398a602f1ec071548ae40a9a9528eeac33cfe118fd985f971',
    cache: '.cache',
    archived: true,
  },
  {
    label: 'M-D',
    format: 'gen9championsvgc2026regmd',
    revision: '7aa073fb2e466ad984fa24619312f87e42543a46',
    digest: '3659423851f7779425098bfcd39833c17100e53b05e2df71a3e1cf267a03b70e',
    cache: '.cache/regmd',
    start: '2026-12-02T02:00:00Z',
    end: '2027-03-03T02:00:00Z',
    source:
      'https://www.pokemon.com/es/noticias/el-reglamento-m-d-ya-esta-disponible-en-pokemon-champions',
  },
];

export function activeSeason(now = Date.now(), entries = seasons) {
  const matches = entries.filter(
    (s) => !s.archived && Date.parse(s.start) <= now && now < Date.parse(s.end),
  );
  if (matches.length !== 1)
    throw Error('Check the Champions season schedule before running a new matchup.');
  return matches[0];
}

export function selectSeason(label, now = Date.now()) {
  if (label === undefined) return activeSeason(now);
  const season = seasons.find((s) => s.label === label);
  if (!season) throw Error('Unknown regulation. Check harness/seasons.mjs.');
  return season;
}
export function requireLive(season, now = Date.now()) {
  if (season !== activeSeason(now)) throw Error('Champions rules changed. Update Turn Lab and refresh.');
}
