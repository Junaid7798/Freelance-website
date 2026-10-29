const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');
const cases = require('./fixtures/builder-appearance-cases.json');

const migrationFile = 'supabase/migrations/20261031000100_builder_appearance.sql';
const scenarioFile = 'scripts/db-test/scenarios/82-builder-appearance.sql';
const sql = fs.readFileSync(migrationFile, 'utf8').replace(/\r\n/g, '\n');
const types = loadTs('src/lib/creatorAppearanceTypes.ts');
const { BLOCK_STYLE_RULES, SECTION_STYLE_RULES, HEADER_STYLE_RULES } = loadTs('src/lib/validation/creatorAppearance.ts');
const options = JSON.parse(/select '(\{"limits".*\})'::jsonb;/.exec(sql)[1]);
const sorted = values => [...values].sort();

const enums = {
  block: { surface: types.BLOCK_SURFACES, borderWeight: types.BORDER_WEIGHTS, radius: types.BLOCK_RADII, padding: types.STEPS, shadow: types.BLOCK_SHADOWS,
    titleFont: types.TITLE_FONTS, titleScale: types.TITLE_SCALES, titleWeight: types.TITLE_WEIGHTS, titleCase: types.TITLE_CASES, align: types.ALIGNS, imageFit: types.IMAGE_FITS },
  section: { padding: types.STEPS, divider: types.SECTION_DIVIDERS, headingScale: types.TITLE_SCALES },
  header: { nameScale: types.HEADER_NAME_SCALES, nameFont: types.TITLE_FONTS, rule: types.HEADER_RULES },
};
const rules = { block: BLOCK_STYLE_RULES, section: SECTION_STYLE_RULES, header: HEADER_STYLE_RULES };

test('SQL enum lists equal the TypeScript constants for blocks, sections and the header', () => {
  for (const [kind, expected] of Object.entries(enums)) {
    assert.deepEqual(Object.keys(options[kind].enums).sort(), Object.keys(expected).sort(), `${kind} enum keys`);
    for (const [key, values] of Object.entries(expected)) assert.deepEqual([...options[kind].enums[key]], [...values], `${kind}.${key}`);
  }
});

test('every key the SQL accepts is a key the TypeScript validator accepts, with the same kind of value', () => {
  for (const kind of ['block', 'section', 'header']) {
    const sqlKeys = [...Object.keys(options[kind].enums), ...options[kind].colors, ...options[kind].flags];
    assert.deepEqual(sorted(sqlKeys), sorted(Object.keys(rules[kind])), `${kind} keys`);
    for (const [key, values] of Object.entries(options[kind].enums)) {
      for (const value of values) assert.equal(rules[kind][key](value), true, `${kind}.${key}=${value}`);
      for (const value of ['', 'unknown', values[0].toUpperCase(), ` ${values[0]}`, 1, null, true, [values[0]]]) assert.equal(rules[kind][key](value), false, `${kind}.${key}=${JSON.stringify(value)}`);
    }
    for (const key of options[kind].colors) {
      for (const value of [...types.COLOR_TOKENS, '#0a0a0a', '#ffffff']) assert.equal(rules[kind][key](value), true, `${kind}.${key}=${value}`);
      for (const value of ['red', '#AAAAAA', '#fff', '#fffffff', 'ink ', 7, null, 'red;}x{', 'url(x)']) assert.equal(rules[kind][key](value), false, `${kind}.${key}=${value}`);
    }
    for (const key of options[kind].flags) {
      assert.equal(rules[kind][key](true), true);
      assert.equal(rules[kind][key](false), true);
      for (const value of ['true', 1, null]) assert.equal(rules[kind][key](value), false);
    }
  }
});

test('colour pattern, limits and identifier patterns agree between SQL and TypeScript', () => {
  assert.equal(options.colorPattern, types.COLOR_REF_PATTERN.source);
  assert.deepEqual({ ...options.limits }, { ...types.APPEARANCE_LIMITS });
  assert.deepEqual([...types.COLOR_TOKENS], ['ink', 'muted', 'accent', 'surface', 'line', 'page']);
  const colourRegex = /~ '(\^\(ink[^']*)'/.exec(sql);
  assert.equal(colourRegex[1], options.colorPattern, 'valid_color_ref uses the same pattern as the options');
  assert.ok(sql.includes("id !~ '^[a-z0-9-]{1,40}$'"), 'preset identifiers use the section identifier pattern');
});

test('the migration is additive, private and replaces only the layout assertion', () => {
  const created = [...sql.matchAll(/create or replace function (private\.\w+)\(([^)]*)\)/g)].map(match => `${match[1]}(${match[2].replace(/\s+\w+ (?=jsonb|text)/g, '').replace(/\s*,\s*/g, ',')})`);
  assert.deepEqual(created.map(name => name.split('(')[0]), ['private.appearance_options', 'private.valid_color_ref', 'private.valid_appearance_style', 'private.valid_block_style',
    'private.valid_section_style', 'private.valid_header_style', 'private.assert_builder_appearance', 'private.assert_builder_layout']);
  for (const name of created.map(item => item.split('(')[0])) {
    assert.match(sql, new RegExp(`revoke all on function ${name.replace('.', '\\.')}\\([^)]*\\) from public, anon, authenticated, service_role;`), name);
  }
  assert.doesNotMatch(sql, /grant\s+[^;]+\s+to\s+/i);
  assert.doesNotMatch(sql, /(?:create|replace) function (?:private\.)?(?:save_profile|clean_profile|check_profile_quota)/i);
  assert.doesNotMatch(sql, /drop |alter table|create table/i);
  assert.match(sql, /layout - array\['version','enabled','sections','canvas','appearance'\] <> '\{\}'::jsonb/);
  assert.match(sql, /perform private\.assert_builder_appearance\(layout -> 'appearance', section_ids, profile_block_ids\);/);
  assert.match(sql, /if not layout \? 'canvas' and not layout \? 'appearance' and/, 'a v1 or unversioned layout carrying appearance is not waved through');
  const previous = fs.readFileSync('supabase/migrations/20261029000100_builder_layout_reader.sql', 'utf8').replace(/\r\n/g, '\n');
  const body = text => text.slice(text.indexOf('create or replace function private.assert_builder_layout'), text.indexOf('$$;', text.indexOf('create or replace function private.assert_builder_layout')));
  const strip = text => text.replace(/\n  if layout \? 'appearance' then\n.*\n  end if;/, '').replace(" and not layout ? 'appearance'", '').replace(",'canvas','appearance']", ",'canvas']");
  assert.equal(strip(body(sql)), body(previous), 'apart from the appearance additions the assertion is the one already reviewed');
});

test('the PostgreSQL scenario embeds exactly the shared fixture cases', () => {
  const scenario = fs.readFileSync(scenarioFile, 'utf8');
  const embedded = scenario.slice(scenario.indexOf('$cases$') + 7, scenario.lastIndexOf('$cases$'));
  assert.deepEqual(JSON.parse(embedded), cases, 'regenerate the block between BEGIN/END SHARED CASES from tests/fixtures/builder-appearance-cases.json');
  assert.ok(cases.valid.length >= 5 && cases.invalid.length >= 50);
  assert.match(scenario, /for test_case in select value from jsonb_array_elements\(cases -> 'valid'\)/);
  assert.match(scenario, /for test_case in select value from jsonb_array_elements\(cases -> 'invalid'\)/);
});

test('every shared case has a unique name so a failure identifies it', () => {
  const names = [...cases.valid, ...cases.invalid].map(item => item.name);
  assert.equal(new Set(names).size, names.length);
});
