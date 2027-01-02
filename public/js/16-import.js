'use strict';
// Importing files (CSV, Excel, ODS, notes), gym visits, programs.

// OpenDocument (.ods, from LibreOffice or Google Sheets): one content.xml with the rows.
const odsToText = (xml) => {
  const out = [];
  for (const row of xml.matchAll(/<table:table-row[^>]*>([\s\S]*?)<\/table:table-row>/g)) {
    const cells = [];
    for (const cell of row[1].matchAll(/<table:(?:covered-)?table-cell([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/g)) {
      const attrs = cell[1];
      const date = (attrs.match(/office:date-value="(\d{4}-\d{2}-\d{2})/) || [])[1];
      const number = (attrs.match(/office:value="([^"]*)"/) || [])[1];
      const value = date || number || xmlText((cell[2] || '').replace(/<\/text:p>/g, ' ')).trim();
      const repeat = Math.min(Number((attrs.match(/table:number-columns-repeated="(\d+)"/) || [])[1] || 1), value ? 50 : 1);
      for (let index = 0; index < repeat; index += 1) cells.push(value.replace(/[\t\r\n]+/g, ' '));
    }
    if (cells.some(Boolean)) out.push(cells.join('\t').replace(/\t+$/, ''));
  }
  return out.join('\n');
};
// Text files can be UTF-8, UTF-16 (Excel's "Unicode text") or old Windows text.
const decodeText = (buffer) => {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  if (bytes.length > 3 && bytes[1] === 0 && bytes[3] === 0) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
};
// Every file comes back with plain \n line endings (old Mac files use \r only, Windows \r\n).
const readFileText = async (file) => (await readFileRaw(file)).replace(/\r\n?/g, '\n');
const readFileRaw = async (file) => {
  const name = file.name.toLowerCase();
  if (file.size > FILE_BYTES) throw new Error(`That file is ${Math.round(file.size / 1048576)} MB. Exodia takes files up to 50 MB.`);
  if (/\.numbers$/.test(name)) throw new Error('Numbers files can’t be opened here. In Numbers, tap ··· → Export → Excel, then add that file.');
  if (/\.xls$/.test(name)) throw new Error('That is an old Excel file. Save it as .xlsx or CSV, then add it.');
  if (/\.(pdf|heic|jpe?g|png|gif|mov|mp4)$/.test(name) || /^(image|video)\//.test(file.type)) throw new Error('Exodia can’t read PDFs or pictures yet. Export CSV or Excel from your app.');
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) return decodeText(buffer);
  const files = await unzip(buffer, (entry) => /^xl\/(workbook\.xml|styles\.xml|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(entry) || entry === 'content.xml' || (/\.(csv|tsv|txt|json)$/i.test(entry) && !entry.startsWith('__MACOSX')));
  if (Object.keys(files).some((entry) => entry.startsWith('xl/worksheets/'))) return xlsxToText(files);
  if (files['content.xml']) return odsToText(files['content.xml']);
  const inner = Object.entries(files).filter(([entry]) => /\.(csv|tsv|txt|json)$/i.test(entry));
  if (inner.length) return inner.map(([, text]) => text).join('\n');
  throw new Error('Could not find training in that file. Try CSV or Excel.');
};

// Which character splits the columns: the one that shows up the same number of times on most lines.
const tableDelimiter = (text) => {
  const lines = text.slice(0, 40000).split(/\r?\n/).filter((line) => line.trim()).slice(0, 60);
  if (lines.length < 2) return '';
  let best = { delimiter: '', score: 0 };
  for (const delimiter of ['\t', ';', ',', '|']) {
    const counts = lines.map((line) => line.split(delimiter).length - 1).filter((count) => count > 0);
    const tally = {};
    for (const count of counts) tally[count] = (tally[count] || 0) + 1;
    const score = Math.max(0, ...Object.values(tally));
    if (score > best.score) best = { delimiter, score };
  }
  return best.score >= Math.min(3, lines.length - 1) ? best.delimiter : '';
};
const parseDelimited = (text, delimiter) => {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character !== '"') cell += character;
      else if (text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = false;
    } else if (character === '"' && !cell.trim()) {
      quoted = true;
      cell = '';
    } else if (character === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else cell += character;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
};
// JSON exports: every innermost list item becomes a row that also carries its parents' fields (workout date, exercise name).
const jsonRows = (root) => {
  const rows = [];
  const visit = (node, fields, label) => {
    if (rows.length > 300000) return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, fields, label);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const own = { ...fields };
    const lists = [];
    const take = (object, prefix) => {
      for (const [key, value] of Object.entries(object)) {
        const name = `${prefix}${key}`;
        if (Array.isArray(value)) {
          if (value.some((item) => item && typeof item === 'object')) lists.push([value, key]);
          else own[name] = value.join(' ');
        } else if (value && typeof value === 'object') take(value, `${name} `);
        else own[name] = value ?? '';
      }
    };
    take(node, label ? `${label} ` : '');
    if (!lists.length) rows.push(own);
    for (const [list, key] of lists) visit(list, own, key);
  };
  visit(root, {}, '');
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return [keys, ...rows.map((row) => keys.map((key) => String(row[key] ?? '')))];
};

const headName = (value) => String(value ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_\-./()[\]:#]+/g, ' ').replace(/\s+/g, ' ').trim();
const COLUMN_RULES = [
  ['exercise', /^(exercise|exercise name|exercise title|exercises name|exercises title|exercise names|övning|ovning|övningar|movement|lift)$/],
  ['exercise', /\b(exercises?|övning|movement)\b/, /\b(notes?|id|type|category|superset|order|count|number|index|group|muscle|template)\b/],
  ['date', /^(date|datum|workout date|session date|date time|datetime|workouts date|start date)$/],
  ['date', /\b(date|datum|start time|start|started|performed|timestamp|time)\b/, /\b(end|ended|finish|duration|update|updated|modified|birth|created|rest)\b/],
  ['date', /\bcreated\b|^(day|dag)$/],
  ['weight', /^(weight|weight kg|weight kgs|weight lbs|weight lb|kg|kgs|lbs|lb|load|vikt|vikt kg|sets weight|sets weight kg)$/],
  ['weight', /\b(weight|kg|kgs|lbs?|load|vikt)\b/, /\b(body|bodyweight|unit|bw|total|volume|distance)\b/],
  ['reps', /^(reps|rep|repetitions|repetitioner|reps count|antal reps|reps done|sets reps)$/],
  ['reps', /\b(reps?|repetitions?|repetitioner)\b/, /\b(in reserve|rir|target|goal|planned|min|max)\b/],
  ['sets', /^(sets|set count|number of sets|antal set|num sets|set)$/],
  ['rpe', /\brpe\b/],
  ['rir', /\brir\b|reps in reserve/],
  ['warmup', /warm ?up|uppvärmning|set type|sets type|^type$/],
  ['warmup', /set order|set index|sets index/],
  ['label', /^(workout name|workout title|workout|title|routine|routine name|session|session name|pass|program day|workouts name|workouts title|name)$/],
  ['unit', /\bunit\b/, /distance|time/]
];
const findColumns = (row) => {
  const heads = row.map(headName);
  if (heads.filter(Boolean).length < 2) return null;
  const columns = { date: -1, exercise: -1, weight: -1, reps: -1, sets: -1, rpe: -1, rir: -1, warmup: -1, label: -1, unit: -1 };
  const used = new Set();
  for (const [field, test, skip] of COLUMN_RULES) {
    if (columns[field] >= 0) continue;
    const index = heads.findIndex((head, at) => head && !used.has(at) && test.test(head) && !(skip && skip.test(head)));
    if (index < 0) continue;
    columns[field] = index;
    used.add(index);
  }
  // A "set" column that counts 1, 2, 3 is the set number, not how many sets the row stands for.
  if (columns.sets >= 0 && heads[columns.sets] === 'set') columns.sets = -1;
  if (columns.exercise < 0 || (columns.weight < 0 && columns.reps < 0 && columns.date < 0)) return null;
  columns.lb = columns.weight >= 0 && /\blbs?\b/.test(heads[columns.weight]);
  columns.warmHeader = columns.warmup >= 0 && /warm|uppv/.test(heads[columns.warmup]);
  return columns;
};
const IMPORT_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, maj: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12 };
const readDate = (raw, order = 'dmy') => {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return '';
  let year;
  let month;
  let day;
  let match;
  if ((match = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [, year, month, day] = match;
  else if ((match = value.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/))) {
    [month, day] = order === 'mdy' ? [match[1], match[2]] : [match[2], match[1]];
    year = match[3].length === 2 ? `20${match[3]}` : match[3];
  } else if ((match = value.match(/^(?:[a-zåäö]+,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\.?\s+([a-zåäö]{3})[a-zåäö]*\.?,?\s+(\d{4})/))) [, day, month, year] = [match[0], match[1], IMPORT_MONTHS[match[2]], match[3]];
  else if ((match = value.match(/^(?:[a-z]+,?\s+)?([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/))) [, month, day, year] = [match[0], IMPORT_MONTHS[match[1]], match[2], match[3]];
  else if (/^\d{5}(\.\d+)?$/.test(value) && Number(value) > 32000 && Number(value) < 80000) return new Date(Math.round((Number(value) - 25569) * 86400000)).toISOString().slice(0, 10);
  else if (/^\d{10}(\.\d+)?$|^\d{13}$/.test(value)) return isoDate(new Date(value.length === 13 ? Number(value) : Number(value) * 1000));
  else return '';
  [year, month, day] = [Number(year), Number(month), Number(day)];
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1990 && year <= 2100)) return '';
  return `${year}-${pad(month)}-${pad(day)}`;
};
// 05/06/2024: day first unless the file shows otherwise (a second number above 12 means month first).
const dateOrderFor = (rows, start, column) => {
  if (column < 0) return 'dmy';
  let order = 'dmy';
  for (const row of rows.slice(start, start + 3000)) {
    const match = String(row[column] ?? '').match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/);
    if (!match) continue;
    if (Number(match[1]) > 12) return 'dmy';
    if (Number(match[2]) > 12) order = 'mdy';
  }
  return order;
};
const readNumber = (raw) => {
  let value = String(raw ?? '').replace(/\s/g, '');
  value = value.includes(',') && value.includes('.') ? value.replace(/,/g, '') : value.replace(',', '.');
  const match = value.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : NaN;
};
const SAFE_ALIASES = new Set(['squat', 'squats', 'deadlift', 'deadlifts', 'bench', 'dips', 'dip', 'pullup', 'pullups', 'chins', 'marklyft', 'knäböj']);
const importNames = new Map();
const importName = (raw) => {
  const name = String(raw).replace(/\s+/g, ' ').trim().slice(0, 60);
  if (importNames.has(name)) return importNames.get(name);
  const plain = name.match(/^(.*?)\s*\((barbell|skivstång|stång)\)$/i);
  const base = (plain ? plain[1] : name).toLowerCase().replace(/[^\p{L}\s-]/gu, '').trim();
  const entry = LIBRARY.find((item) => item.name.toLowerCase() === base || item.aliases.some((alias) => alias === base && (alias.includes(' ') || SAFE_ALIASES.has(alias))));
  const known = state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)).find((item) => item.toLowerCase() === name.toLowerCase());
  const result = strengthLogName(entry?.name || (/^bänk(press)?$/.test(base) ? 'Bench Press' : known || (name === name.toLowerCase() ? titleCase(name) : name)));
  importNames.set(name, result);
  return result;
};
const SET_PATTERN = /(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilo|lbs?)?\s*[x×*]\s*(\d+)(?:\s*[x×*]\s*(\d+))?/gi;
// Turn table rows into days. Headers are found by their names; a new header row (another sheet) switches the columns.
const tableDays = (rows, given = null) => {
  const today = todayIso();
  const days = new Map();
  let columns = given;
  let order = given?.dateOrder || (given ? dateOrderFor(rows, given.headerRow + 1, given.date) : 'dmy');
  let date = '';
  let exercise = '';
  let label = '';
  for (let index = given ? given.headerRow + 1 : 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!given && row.filter((value) => /^[\d\s.,:/-]+$/.test(value)).length <= 1) {
      const found = findColumns(row);
      if (found && [found.weight, found.reps].every((column) => column < 0 || Number.isNaN(readNumber(row[column])))) {
        columns = found;
        order = dateOrderFor(rows, index + 1, found.date);
        if (found.date >= 0) date = '';
        exercise = '';
        continue;
      }
    }
    // A row that is only a date ("1 Oct 2025") starts that day, for logs written as blocks.
    const filled = row.filter(Boolean);
    const dayRow = filled.length <= 2 && (!columns || columns.date < 0) ? readDate(filled[0], order) : '';
    if (dayRow) {
      date = dayRow;
      label = '';
      continue;
    }
    if (!columns) {
      if (index > 60) return [];
      continue;
    }
    const cell = (field) => (columns[field] >= 0 ? String(row[columns[field]] ?? '').trim() : '');
    if (columns.date >= 0) {
      const raw = cell('date');
      if (raw) {
        const parsed = readDate(raw, order);
        if (!parsed) continue;
        if (parsed !== date) label = '';
        date = parsed;
      }
    }
    const named = cell('exercise');
    if (/\p{L}/u.test(named)) exercise = importName(named);
    if (cell('label')) label = cell('label').slice(0, 40);
    if (!date || !exercise || date > today) continue;
    const pounds = columns.lb || /^lbs?$/i.test(cell('unit'));
    const found = [];
    if (columns.weight >= 0 || columns.reps >= 0) {
      const kg = columns.weight >= 0 ? readNumber(cell('weight')) : 0;
      const said = Math.round(readNumber(cell('reps')));
      const reps = said > 0 ? said : kg > 0 ? 1 : 0; /* a weight with no reps is a single (Marcus, 29 Nov: add what's there) */
      const count = columns.sets >= 0 ? Math.round(readNumber(cell('sets'))) : 1;
      if (reps > 0) for (let set = 0; set < Math.min(20, count > 0 ? count : 1); set += 1) found.push({ kg: Number.isNaN(kg) ? 0 : kg, reps });
    } else {
      row.forEach((value, at) => {
        if ([columns.date, columns.exercise, columns.label].includes(at)) return;
        for (const match of String(value).matchAll(SET_PATTERN)) {
          for (let set = 0; set < Math.min(20, Number(match[4]) || 1); set += 1) found.push({ kg: readNumber(match[1]), reps: Number(match[3]), pounds: /lb/i.test(match[2] || '') });
        }
      });
    }
    if (!found.length) continue;
    const rpe = readNumber(cell('rpe'));
    const rir = readNumber(cell('rir'));
    const effort = rpe >= 1 && rpe <= 10 ? rpe : rir >= 0 && rir <= 10 ? 10 - rir : 0;
    const marker = cell('warmup');
    const warmup = /warm|uppv|^w$/i.test(marker) || (columns.warmHeader && /^(1|true|yes|ja|x)$/i.test(marker));
    if (!days.has(date)) days.set(date, { date, label, exercises: new Map() });
    const day = days.get(date);
    if (label && !day.label) day.label = label;
    if (!day.exercises.has(exercise)) day.exercises.set(exercise, []);
    for (const set of found) {
      const kg = Math.min(1000, Math.max(0, pounds || set.pounds ? Math.round(set.kg * 0.45359237 * 2) / 2 : set.kg));
      day.exercises.get(exercise).push({ kg: String(Math.round(kg * 100) / 100), reps: String(Math.min(100, set.reps)), ...(effort ? { rpe: effort } : {}), ...(warmup ? { warmup: true } : {}), edited: true });
    }
  }
  return [...days.values()].map((day) => ({ date: day.date, label: day.label, exercises: [...day.exercises].map(([name, sets]) => ({ name, sets })) }));
};
const tableRows = (text) => {
  const trimmed = text.trim();
  if (/^[[{]/.test(trimmed)) {
    try {
      return jsonRows(JSON.parse(trimmed));
    } catch {
      // not JSON after all
    }
  }
  const delimiter = tableDelimiter(trimmed);
  return delimiter ? parseDelimited(trimmed, delimiter) : null;
};
// Are all of these sets (kg × reps, counted) in that list?
const containsSets = (have, want) => {
  const left = have.map((set) => `${Number(set.kg)}x${Number(set.reps)}`);
  return want.every((set) => {
    const index = left.indexOf(`${Number(set.kg)}x${Number(set.reps)}`);
    if (index < 0) return false;
    left.splice(index, 1);
    return true;
  });
};
const sameImportSets = (first, second) => first.length === second.length && first.every((set, index) => Number(set.kg) === Number(second[index].kg) && Number(set.reps) === Number(second[index].reps));
// Adding a file again never doubles a day: a lift that is already on that day with the same sets is left alone,
// with other sets the file's version replaces it (the newest file wins). Within one file, sets of the same lift on
// the same day are kept together. Lifts on that day that the file doesn't mention stay as they are.
// A set far heavier than anything else of that lift (your log and the rest of the file) is most likely a typo in
// the file, like a bench 190 × 1 among 110s and 122s when your heaviest is 145. Such a set is held back and Exodia
// asks once: more than 20% and 10 kg above both your heaviest logged set and the file's next heaviest set.
const OUTLIER_SHARE = 1.2;
const holdOutliers = (days) => {
  const byLift = new Map();
  for (const day of days) for (const exercise of day.exercises) for (const set of exercise.sets) {
    const name = exercise.name.toLowerCase();
    if (!byLift.has(name)) byLift.set(name, []);
    byLift.get(name).push(Number(set.kg) || 0);
  }
  const limit = new Map();
  for (const [name, kgs] of byLift) {
    const logged = Math.max(0, ...state.sessions.flatMap((session) => session.exercises.filter((exercise) => exercise.name.toLowerCase() === name).flatMap((exercise) => exercise.sets.map((set) => Number(set.kg) || 0))));
    const sorted = [...kgs].sort((first, second) => second - first);
    const base = Math.max(logged, sorted[1] || 0);
    if (base > 0) limit.set(name, Math.max(base * OUTLIER_SHARE, base + 10));
  }
  const held = [];
  const kept = days.map((day) => ({ ...day, exercises: day.exercises.map((exercise) => {
    const cap = limit.get(exercise.name.toLowerCase());
    if (!cap) return exercise;
    const sets = exercise.sets.filter((set) => {
      if ((Number(set.kg) || 0) <= cap) return true;
      held.push({ date: day.date, name: exercise.name, set, best: Math.round(cap / OUTLIER_SHARE) });
      return false;
    });
    return { ...exercise, sets };
  }).filter((exercise) => exercise.sets.length) }));
  return { kept, held };
};
const mergeImported = (days) => {
  /* The names your log uses, so the same file twice adds nothing. */
  days = days.map((day) => ({ ...day, exercises: day.exercises.map((exercise) => ({ ...exercise, name: strengthLogName(exercise.name) })) }));
  const { kept, held } = holdOutliers(days);
  days = kept;
  if (held.length) view.outlierAsk = [...(view.outlierAsk || []), ...held];
  const touched = [];
  let sets = 0;
  const fromThisFile = new Set();
  for (const day of days) {
    const session = sessionFor(day.date) || { date: day.date, exercises: [], cardio: 0 };
    let added = 0;
    for (const exercise of day.exercises) {
      const key = `${day.date}|${exercise.name.toLowerCase()}`;
      const same = session.exercises.find((item) => item.name.toLowerCase() === exercise.name.toLowerCase());
      const incoming = exercise.sets.map((set) => ({ ...set, imported: true }));
      // Every set of the file is already there (maybe with sets added by hand since): nothing to do.
      if (same && !fromThisFile.has(key) && containsSets(same.sets, exercise.sets)) {
        fromThisFile.add(key);
        continue;
      }
      if (same && fromThisFile.has(key)) same.sets.push(...incoming);
      // A changed file replaces what an earlier file put there; sets added by hand stay.
      else if (same) same.sets = [...incoming, ...same.sets.filter((set) => !set.imported && !exercise.sets.some((other) => sameImportSets([set], [other])))];
      else session.exercises.push({ name: exercise.name, sets: incoming });
      fromThisFile.add(key);
      added += exercise.sets.length;
    }
    if (day.cardio && !session.cardio) {
      joinCardio(session, cardioParts(day)); /* with what it was (Walk, Football): only the minutes came along before */
      added += 1;
    }
    if (!added) continue;
    if (day.label && !session.label) session.label = day.label;
    if (!sessionFor(day.date)) state.sessions.push(session);
    sets += added;
    touched.push(day.date);
  }
  return { touched, sets };
};
const importSummary = (count, sets) => (count ? `Added ${count} ${count === 1 ? 'day' : 'days'}, ${sets} sets` : 'Nothing new to add, it was all in already');
const askColumns = (rows) => fetch('/api/columns', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ rows }) })
  .then((response) => (response.ok ? response.json() : null))
  .then((body) => (body && body.exercise >= 0 && (body.weight >= 0 || body.reps >= 0) ? { ...body, headerRow: Math.max(-1, Number(body.headerRow) || 0), lb: body.weightUnit === 'lb', warmHeader: true } : null))
  .catch(() => null);
// A busy AI during an import: wait and go again by itself (about 7 minutes in all), saying so calmly.
const IMPORT_WAIT = [10, 20, 30, 60, 60, 120, 120];
const importPause = async (attempt, progress, index, total) => {
  for (let left = IMPORT_WAIT[attempt]; left > 0; left -= 5) {
    progress(index, total, `Exodia's AI is busy, going again in ${left} s. Keep using the app, this finishes by itself.`);
    await new Promise((resolve) => setTimeout(resolve, Math.min(5, left) * 1000));
  }
  progress(index, total, total > 1 ? `Reading part ${index + 1} of ${total}…` : 'Reading the file…');
};
const sendImportPart = async (text, extra = {}) => {
  const response = await fetchOrLater('/api/add', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ text, today: todayIso(), ...(view.sandbox ? { dry: true } : {}), ...extra, name: state.name || '', ...(state.body?.kg ? { bodyweight: state.body.kg } : {}), known: [...new Set([...state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)), ...LIBRARY.map((entry) => entry.name)])].slice(0, 100) }) }, 150000);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(body.error || 'Could not read that. Try again.'), { busy: response.status === 429 || response.status >= 500 });
  return body;
};
// What a dump says beyond dated days (Marcus, 29 Nov: paste anything, see your character at once). Lifts with no date
// land on today as your best lifts, the same way the start screen's best lifts do, so your levels and anatomy show
// straight away (the log says so; move them if you know the day). Height, age and sex said in it are kept; a
// bodyweight only fills an empty one (an old note can carry an old weight).
const keepFacts = (bests = [], body = {}) => {
  const kept = [];
  for (const best of bests || []) {
    const name = String(best?.name || '').trim(), kg = Number(best?.kg) || 0, reps = Math.max(1, Math.round(Number(best?.reps) || 1));
    if (!name || !(kg > 0)) continue;
    const today = sessionFor(todayIso());
    const exercise = today?.exercises.find((one) => one.name.toLowerCase() === name.toLowerCase());
    if (exercise?.sets.some((set) => estimate(Number(set.kg) || 0, Number(set.reps) || 1) >= estimate(kg, reps))) continue;
    const day = ensureSession(todayIso());
    if (!day.exercises.length) day.label ||= 'Best lifts';
    const set = { kg: String(kg), reps: String(reps), edited: true };
    if (exercise) exercise.sets.push(set); else day.exercises.push({ name, sets: [set] });
    kept.push(`${name} ${kg} kg${reps > 1 ? ` × ${reps}` : ''}`);
  }
  const said = Object.entries(body || {}).filter(([key, value]) => value && (key !== 'kg' || !state.body?.kg) && state.body?.[key] !== value);
  if (said.length) state.body = { ...(state.body || {}), ...Object.fromEntries(said) };
  if (kept.length || said.length) save();
  if (kept.length) glowFor([{ date: todayIso(), name: null }]);
  const words = { cm: (value) => `height ${value} cm`, kg: (value) => `bodyweight ${value} kg`, age: (value) => `age ${value}`, sex: (value) => value };
  return [...(kept.length ? [`No date given, so these went on today as your best lifts: ${kept.join(', ')}`] : []), ...(said.length ? [`Saved your ${said.map(([key, value]) => words[key](value)).join(', ')}`] : [])];
};
const mergeFacts = (into, body) => {
  if (body.bests) into.bests.push(...body.bests);
  if (body.body) Object.assign(into.body, body.body);
};
// Free text goes to the AI in parts of about 24,000 characters, one after the other, so a long history never times out.
const aiImport = async (text, progress) => {
  const pieces = splitPieces(text);
  const added = new Map();
  const unclear = [];
  const facts = { bests: [], body: {} };
  let failed = 0;
  let lastError = null;
  for (const [index, part] of pieces.entries()) {
    progress(index, pieces.length);
    for (let attempt = 0; attempt <= IMPORT_WAIT.length; attempt += 1) {
      try {
        const body = await sendImportPart(part);
        mergeFacts(facts, body);
        for (const session of body.sessions || []) {
          state.sessions = state.sessions.filter((item) => item.date !== session.date);
          state.sessions.push(session);
        }
        for (const day of body.added || []) if (day.sets > 0) added.set(day.date, (added.get(day.date) || 0) + day.sets);
        if (body.unclear) unclear.push(body.unclear);
        if (body.failed) failed += 1;
        break;
      } catch (error) {
        lastError = error;
        if (attempt === IMPORT_WAIT.length || !error.busy) {
          failed += 1;
          break;
        }
        await importPause(attempt, progress, index, pieces.length);
      }
    }
  }
  if (!added.size && !facts.bests.length && !Object.keys(facts.body).length && lastError && failed >= pieces.length) throw lastError;
  const kept = keepFacts(facts.bests, facts.body);
  const was = lastSaved;
  await syncNow();
  /* The server put these days in, so they came back like another device's: without a step of its own there was no Undo. */
  const before = Object.fromEntries([...added.keys()].filter((date) => (lastSaved[date] ?? null) !== (was[date] ?? null)).map((date) => [date, was[date] ?? null]));
  if (pieces.length === 1 && Object.keys(before).length) {
    undoSteps = [...undoSteps, { at: Date.now(), title: importSummary(added.size, [...added.values()].reduce((sum, sets) => sum + sets, 0)), before }].slice(-30);
    redoSteps = [];
    keepUndoSoon();
  }
  const did = [...(added.size || !kept.length ? [importSummary(added.size, [...added.values()].reduce((sum, sets) => sum + sets, 0))] : []), ...kept, ...(failed ? ['Some parts could not be read. Send them again to fill the gaps.'] : []), ...(text.length > AI_TEXT_LIMIT ? ['Only the first 400,000 characters were read. A CSV or Excel export brings everything.'] : []), ...(unclear.length ? [`Didn't understand: ${unclear.join(' ').slice(0, 300)}`] : [])];
  showResult(did, [...added.keys()].slice(-30).map((date) => ({ date, name: null })));
  return did;
};
const importText = async (text, progress = () => {}) => {
  const rows = tableRows(text);
  if (rows && rows.length >= 2) {
    let days = tableDays(rows);
    if (!days.length && rows.length >= 3 && navigator.onLine) {
      progress(0, 1, 'Reading the columns…');
      const mapping = await askColumns(rows.slice(0, 15));
      if (mapping) days = tableDays(rows, mapping);
    }
    if (days.length) {
      const before = JSON.stringify(state.sessions);
      const { touched, sets } = mergeImported(days);
      save();
      syncNow();
      const did = [importSummary(touched.length, sets)];
      showResult(did, touched.slice(-30).map((date) => ({ date, name: null })), touched.length ? before : null);
      return did;
    }
  }
  return aiImport(text.trim(), progress);
};

// Files: dropped, pasted or picked files wait in the box as chips, so a note can go with them ("this program started
// on March 7, 7 weeks"). On send: a table with its own dates is added straight away (Undo is there). Anything the AI
// had to place or fill in (no dates, missing values) is shown first and only added after "Add it".
// One file picker for the whole app. It lives outside the part of the page that redraws, so a file you pick can never
// get lost (a picker inside a redrawn button used to vanish the moment you clicked it, so nothing happened).
const filePicker = (() => {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.className = 'sr';
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');
  document.body.appendChild(input);
  input.addEventListener('change', () => {
    const files = [...input.files];
    input.value = '';
    takeFiles(files);
  });
  return input;
})();
// Up to 10 files wait in the box at once; more than that says so instead of quietly dropping one.
const FILE_MAX = 10;
// Gym visits from another app (Nordic Wellness, Nordic Performance Center, Gymet): a screen recording of its visit
// list, or screenshots. The phone takes still frames (every 0.7 s of a video, a long screenshot cut into pieces), the AI
// reads the date and club off each, and every visit lands on its day in the calendar. Days you logged stay as they are.
// A visit is the club's name, or { place, time, minutes } when the gym app showed when and for how long.
const visitOf = (date) => {
  const visit = state.visits?.[date];
  if (!visit || visit.removed) return null;
  // A day from your photos also says what you did (title) and how hard it looked (level: light, medium, heavy).
  return typeof visit === 'string' ? { place: visit } : { place: String(visit.place || 'Gym'), time: visit.time || '', minutes: Number(visit.minutes) || 0, title: String(visit.title || ''), level: ['light', 'medium', 'heavy'].includes(visit.level) ? visit.level : '', from: visit.from || '' };
};
const visitShade = (visit) => (visit.level ? { light: 1, medium: 2, heavy: 4 }[visit.level] : visit.minutes > 90 ? 3 : visit.minutes > 60 ? 2 : 1);
const visitLine = (visit) => [visit.title, visit.place === 'Gym' && visit.title ? '' : visit.place, visit.time, visit.minutes ? humanMinutes(visit.minutes) : ''].filter(Boolean).join(' · ');
// side: the calendar on the computer's right side: there a training day opens on Home, in the middle, not here.
const visitCard = (side = false) => {
  // A day you logged opens as the full day, the same card as on Home: sets, edit, gym and time.
  const logged = view.visitOpen && sessionFor(view.visitOpen);
  if (logged && (logged.exercises.length || logged.cardio)) {
    if (side) return '';
    view.open.add(logged.date);
    return `<div class="calDayCard">${renderSession(logged)}</div>`;
  }
  const visit = view.visitOpen && visitOf(view.visitOpen);
  if (!visit) return '';
  const date = view.visitOpen;
  const facts = [visit.time ? `In at ${visit.time}` : '', visit.minutes ? humanMinutes(visit.minutes) : ''].filter(Boolean).join(' · ');
  return `<div class="visitCard" role="group" aria-label="Gym visit ${dayLabel(date)}">
    <div class="visitHead"><span class="visitDate">${dayLabel(date)}</span><button class="visitClose" data-action="visit-close" aria-label="Close">×</button></div>
    <p class="visitPlace">${esc(visit.title ? `${visit.title}${visit.place !== 'Gym' ? ` · ${visit.place}` : ''}` : visit.place)}</p>
    <p class="visitFacts">${[facts, visit.level ? `${visit.level[0].toUpperCase()}${visit.level.slice(1)}` : '', visit.from === 'photos' ? 'from your photos' : visit.minutes ? 'from Google Maps' : 'from your gym app', 'no sets logged', unloggedDays().has(date) ? tonnes(unloggedDays().get(date)) : ''].filter(Boolean).map(esc).join(' · ')}</p>
    <button class="textBtn visitAdd" data-action="visit-add" data-date="${date}">+ Add what you did</button>
  </div>`;
};
const isPicture = (file) => /^(image|video)\//.test(file.type) || /\.(mov|mp4|m4v|png|jpe?g|heic|webp)$/i.test(file.name);
const frameOf = (source, width, height, top = 0, part = height) => {
  const scale = Math.min(1, 720 / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(part * scale);
  canvas.getContext('2d').drawImage(source, 0, top, width, part, 0, 0, canvas.width, canvas.height);
  return canvas;
};
const signature = (canvas) => {
  const tiny = document.createElement('canvas');
  tiny.width = 36;
  tiny.height = 72;
  const context = tiny.getContext('2d');
  context.drawImage(canvas, 0, 0, 36, 72);
  return [...context.getImageData(0, 0, 36, 72).data].filter((value, index) => index % 4 === 0);
};
const sameFrame = (first, second) => first && second && first.reduce((sum, value, index) => sum + Math.abs(value - second[index]), 0) / first.length < 1.2;
const framesOf = async (file) => {
  const url = URL.createObjectURL(file);
  const frames = [];
  try {
    if (file.type.startsWith('video') || /\.(mov|mp4|m4v)$/i.test(file.name)) {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      // On the page (out of sight): some phones only draw a video's pictures when it's part of the page.
      video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
      document.body.append(video);
      video.src = url;
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('This phone could not open that video. Try screenshots of the list instead.'));
        setTimeout(() => reject(new Error('The video didn’t open in 15 seconds. Try again, or use screenshots of the list.')), 15000);
      });
      // Played, not jumped through: the video plays muted at double speed and a picture is taken every 0.3 s
      // (0.6 s of video). Jumping to times (seeking) is unreliable on iPhone Safari; playing isn't.
      video.playbackRate = 2;
      let last = null;
      const take = () => {
        if (!video.videoWidth || frames.length >= 120) return;
        const canvas = frameOf(video, video.videoWidth, video.videoHeight);
        const sign = signature(canvas);
        if (sameFrame(sign, last)) return;
        last = sign;
        frames.push(canvas.toDataURL('image/jpeg', 0.72).split(',')[1]);
      };
      await new Promise((resolve, reject) => {
        const timer = setInterval(take, 300);
        const done = () => {
          clearInterval(timer);
          take();
          resolve();
        };
        video.onended = done;
        // Never longer than the video takes at double speed, plus a little.
        setTimeout(done, (video.duration / 2 + 5) * 1000);
        video.play().catch(() => {
          clearInterval(timer);
          reject(new Error('This phone wouldn’t play that video here. Try screenshots of the list instead.'));
        });
      });
      video.pause();
      video.remove();
    } else {
      const image = new Image();
      image.src = url;
      await image.decode().catch(() => { throw new Error('Could not open that picture.'); });
      // A long screenshot is read in pieces about a phone screen tall, overlapping a little so no row is cut.
      const piece = Math.round(image.naturalWidth * 2);
      for (let top = 0; top < image.naturalHeight && frames.length < 120; top += Math.round(piece * 0.85)) {
        frames.push(frameOf(image, image.naturalWidth, image.naturalHeight, top, Math.min(piece, image.naturalHeight - top)).toDataURL('image/jpeg', 0.72).split(',')[1]);
      }
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  return frames;
};
const readVisits = async (files) => {
  view.status = 'Opening your video…';
  if (!view.composer) openChat();
  view.sheetH = SHEET_PEEK;
  render();
  try {
    const frames = [];
    for (const file of files) frames.push(...await framesOf(file));
    if (!frames.length) throw new Error('Couldn’t take any pictures out of that video. Try screenshots of the list instead.');
    view.status = `Reading your gym visits from ${frames.length} pictures…`;
    render();
    const found = {};
    // The pictures go in parts of 6, three parts at a time; the line counts parts as they come back, and a part that
    // fails is tried once more and then skipped, so one busy moment never stops the rest.
    const parts = [];
    for (let start = 0; start < frames.length; start += 6) parts.push(frames.slice(start, start + 6));
    let doneParts = 0;
    let failed = 0;
    let lastError = '';
    const show = () => {
      view.status = `Reading your gym visits… ${doneParts} of ${parts.length} parts`;
      render();
    };
    show();
    const readPart = async (images) => {
      const send = () => timedFetch('/api/visits', { method: 'POST', headers: { 'content-type': 'application/json', 'x-exodia-key': syncState.profile }, body: JSON.stringify({ images, today: todayIso(), name: state.name || '' }) }, 130000);
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await send();
          const body = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(body.error || 'Could not read that part.');
          for (const visit of body.visits || []) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(visit.date) || visit.date > todayIso()) continue;
            const place = String(visit.place || 'Gym').slice(0, 60);
            const time = /^\d{1,2}:\d{2}$/.test(visit.time || '') ? visit.time : '';
            const minutes = Number(visit.minutes) > 0 && Number(visit.minutes) < 600 ? Math.round(Number(visit.minutes)) : 0;
            found[visit.date] = time || minutes ? { place, ...(time ? { time } : {}), ...(minutes ? { minutes } : {}) } : place;
          }
          return;
        } catch (error) {
          lastError = error.message;
          if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
      failed += 1;
    };
    let next = 0;
    await Promise.all([0, 1, 2].map(async () => {
      while (next < parts.length) {
        const images = parts[next];
        next += 1;
        await readPart(images);
        doneParts += 1;
        show();
      }
    }));
    if (failed === parts.length) throw new Error(lastError || 'The AI couldn’t read the pictures.');
    const dates = Object.keys(found).sort();
    if (!dates.length) throw new Error('No gym visits found in that. Scroll the visit list slowly while recording.');
    const fresh = dates.filter((date) => !state.visits?.[date]);
    state.visits = { ...(state.visits || {}), ...found };
    save();
    view.status = '';
    addLog(`${files.length === 1 ? files[0].name : `${files.length} files`}`, [`Added ${fresh.length} gym ${fresh.length === 1 ? 'visit' : 'visits'} (${dayLabel(dates[0])} – ${dayLabel(dates.at(-1))}). They show in Every session on Trends.${failed ? ` ${failed} of ${parts.length} parts couldn’t be read: import the video again to fill any gaps.` : ''}`], { by: 'gym visits' });
    if (fresh.length) keep('exodia.visitsPill', String(fresh.length)); /* the clay pill: See your N gym visits, until Every session has been on screen */
  } catch (error) {
    view.status = `Gym visits not added: ${error.message}`;
    addLog('Gym visits', [`Not logged: ${error.message}`], { by: 'gym visits' });
  }
  render();
};
const takeFiles = (files) => {
  files = filesToNotes(routeFiles(files)); /* pictures and files in notes: 17g-files.js */
  if (!files.length) return;
  const pictures = files.filter(isPicture);
  if (pictures.length) {
    readVisits(pictures);
    files = files.filter((file) => !pictures.includes(file));
    if (!files.length) return;
  }
  const room = FILE_MAX - (view.files || []).length;
  files.slice(0, Math.max(0, room)).forEach((file) => takeFile(file));
  if (files.length > room) {
    view.status = `${files.length - Math.max(0, room)} ${files.length - room === 1 ? 'file wasn’t' : 'files weren’t'} added: up to ${FILE_MAX} at a time. Send these first, then add the rest.`;
    render();
  }
};
const attachFile = (picked) => readFileText(picked).then((text) => {
  if ((view.files || []).length >= FILE_MAX) throw new Error(`Up to ${FILE_MAX} files at a time. Send these first, then add ${picked.name}.`);
  view.files = [...(view.files || []), { name: picked.name, text }];
  view.showQuick = false;
  view.quickHidden = true;
  // Just the chip in the box and the cursor there; the panel stays out of the way.
  if (!view.composer) openChat();
  view.sheetH = SHEET_PEEK;
  view.focusDraft = true;
  render();
}).catch((error) => {
  openChat();
  addLog(`File: ${picked.name}`, [`Not logged: ${error.message || 'Could not read that file. Try saving it as CSV.'}`]);
  render();
});
const splitPieces = (text) => {
  const pieces = [];
  let piece = '';
  let sheet = '';
  for (const line of text.slice(0, AI_TEXT_LIMIT).split('\n')) {
    if (/^### Sheet \d+ of \d+: /.test(line)) sheet = line;
    if (piece.length + line.length > 24000 && piece.trim()) {
      pieces.push(piece);
      piece = sheet && line !== sheet ? `${sheet} (continued)\n` : '';
    }
    // A single huge line (a file with odd line endings) is cut into pieces, never dropped.
    for (let start = 0; start < Math.max(1, line.length); start += 24000) {
      if (start && piece.trim()) {
        pieces.push(piece);
        piece = '';
      }
      piece += `${line.slice(start, start + 24000)}\n`;
    }
  }
  if (piece.trim()) pieces.push(piece);
  return pieces;
};
// Your estimated maxes go along, so a program written in % of max turns into real kilos.
const maxesNote = () => {
  const lifts = [...new Set(state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name)))].map((name) => [name, Math.round(bestOverall(name))]).filter(([, best]) => best > 0).sort((first, second) => second[1] - first[1]).slice(0, 20);
  return lifts.length ? `Known bests (estimated 1RM, kg), use them for percentages: ${lifts.map(([name, best]) => `${name} ${best}`).join(', ')}` : '';
};
// The AI reads the file with the note and sends back days without saving them (dry), so they can be shown first.
const shiftDate = (iso, count) => new Date(Date.parse(`${iso}T12:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
const aiPreview = async (text, note, progress) => {
  const days = new Map();
  const program = { perWeek: 0, days: [] };
  const unclear = [];
  const facts = { bests: [], body: {} };
  let lastError = null;
  const pieces = splitPieces(text);
  for (const [index, part] of pieces.entries()) {
    progress(index, pieces.length);
    for (let attempt = 0; attempt <= IMPORT_WAIT.length; attempt += 1) {
      try {
        const body = await sendImportPart(part, { dry: true, defer: true, context: [note, maxesNote()].filter(Boolean).join('\n') });
        mergeFacts(facts, body);
        if (body.program) {
          program.perWeek = program.perWeek || body.program.perWeek;
          program.days.push(...body.program.days);
        }
        for (const session of body.sessions || []) {
          const day = days.get(session.date);
          if (day) day.exercises.push(...session.exercises);
          else days.set(session.date, { ...session, exercises: [...session.exercises] });
        }
        if (body.unclear) unclear.push(body.unclear);
        break;
      } catch (error) {
        lastError = error;
        if (attempt === IMPORT_WAIT.length || !error.busy) break;
        await importPause(attempt, progress, index, pieces.length);
      }
    }
  }
  // A program without a start date: date it here, once, over all its days, so it ends yesterday and no two
  // program days share a date (each part used to be dated on its own and they overlapped).
  if (program.days.length) {
    const perWeek = Math.min(7, Math.max(1, program.perWeek || 4));
    const offset = (programDay) => 7 * Math.floor((programDay - 1) / perWeek) + Math.round(((programDay - 1) % perWeek) * 7 / perWeek);
    const lastDay = Math.max(...program.days.map((day) => day.programDay));
    const start = shiftDate(todayIso(), -1 - offset(lastDay));
    for (const day of program.days) {
      const date = shiftDate(start, offset(day.programDay));
      const session = days.get(date) || { date, exercises: [], cardio: 0 };
      for (const exercise of day.exercises || []) session.exercises.push({ name: exercise.name, sets: exercise.sets.map((set) => ({ kg: String(set.kg), reps: Number(set.reps) > 0 ? String(set.reps) : '', ...(Number(set.sec) > 0 ? { sec: String(set.sec) } : {}), ...(set.rpe ? { rpe: set.rpe } : {}), ...(set.warmup ? { warmup: true } : {}), edited: true })) });
      if (day.cardioMinutes && !session.cardio) { session.cardio = day.cardioMinutes; if (day.cardioName) session.cardioName = day.cardioName; }
      if (day.label && !session.label) session.label = day.label;
      days.set(date, session);
    }
    unclear.unshift(`No start date was given, so the program ends yesterday. Add a note like "started 7 March 2024" to place it right.`);
  }
  if (!days.size && !facts.bests.length && lastError) throw lastError;
  return { days: [...days.values()].sort((first, second) => first.date.localeCompare(second.date)), unclear: unclear.join(' ').slice(0, 300), facts };
};
const countSets = (days) => days.reduce((sum, day) => sum + day.exercises.reduce((total, exercise) => total + exercise.sets.length, 0), 0);
const addImported = (days, name) => {
  const before = JSON.stringify(state.sessions);
  const { touched, sets } = mergeImported(days);
  save();
  syncNow();
  const did = [touched.length ? `Added from ${name}: ${touched.length} ${touched.length === 1 ? 'day' : 'days'}, ${sets} sets` : `Nothing new in ${name}, it was all in already`];
  showResult(did, touched.slice(-30).map((date) => ({ date, name: null })), touched.length ? before : null);
  return did;
};
const runFiles = async (files, note) => {
  const said = `${files.map((file) => file.name).join(', ')}${note ? `\n${note}` : ''}`;
  const pending = { date: todayIso(), label: 'your training', text: said, import: true, started: Date.now() };
  view.pending.push(pending);
  render();
  closeTray();
  const progress = (index, total, text) => {
    pending.progress = text || (total > 1 ? `Reading part ${index + 1} of ${total}…` : 'Reading the file…');
    pending.parts = { index, total };
    render();
  };
  const did = [];
  const guessed = [];
  try {
    for (const file of files) {
      progress(0, 1);
      if (!file.text.trim()) {
        did.push(`Not logged: ${file.name} is empty. Export it again from your app and add the new file.`);
        continue;
      }
      let rows = tableRows(file.text);
      // One "row" from a file with several lines is not a table (a note starting with a quote mark reads like one).
      if (rows && rows.length < 2 && file.text.trim().split('\n').filter((line) => line.trim()).length > 2) rows = null;
      if (rows && rows.length < 2) {
        did.push(`Not logged: ${file.name} only has column names, no training rows. Export it again with your workouts in it.`);
        continue;
      }
      let days = rows && rows.length >= 2 ? tableDays(rows) : [];
      if (!days.length && rows && rows.length >= 3 && navigator.onLine) {
        progress(0, 1, 'Reading the columns…');
        const mapping = await askColumns(rows.slice(0, 15));
        if (mapping) days = tableDays(rows, mapping);
      }
      if (days.length) {
        did.push(...addImported(days, file.name));
        continue;
      }
      const preview = await aiPreview(file.text.trim(), note, progress);
      if (preview.days.length) guessed.push({ name: file.name, ...preview });
      else if (preview.facts.bests.length || Object.keys(preview.facts.body).length) did.push(...keepFacts(preview.facts.bests, preview.facts.body)); /* bests only: nothing to place on days, so in they go */
      else did.push(`Not logged: Couldn't find training in ${file.name}. If it's a program without dates, add a note like "from March 7, 3 days a week" and send it again.`);
    }
  } catch (error) {
    did.push(`Not logged: ${error.message}`);
  } finally {
    view.pending = view.pending.filter((item) => item !== pending);
  }
  if (guessed.length) {
    const days = guessed.flatMap((item) => item.days);
    view.importConfirm = { said, note, files: guessed, days, did };
  } else {
    if (did.some((line) => OFF_LINE.test(line)) && !did.some((line) => !OFF_LINE.test(line))) {
      view.files = files;
      view.draft = note;
    }
    addLog(said, did.length ? did : ['Nothing to add']);
  }
  render();
};
const answerImport = (yes) => {
  const ask = view.importConfirm;
  view.importConfirm = null;
  if (!ask) return;
  const did = [...ask.did];
  if (yes) for (const file of ask.files) did.push(...addImported(file.days, file.name), ...keepFacts(file.facts?.bests, file.facts?.body));
  else did.push('Not added: you cancelled it');
  addLog(ask.said, did);
  closeTray();
};
const outlierText = () => {
  const held = view.outlierAsk;
  const one = held[0];
  const line = `${one.name} ${Number(one.set.kg)} × ${one.set.reps} ${onDay(one.date)}`;
  return held.length === 1 ? `${line} looks far heavier than your other ${one.name} sets (around ${one.best} kg), so it was left out. Add it anyway?` : `${held.length} sets look far heavier than the rest, like ${line}, so they were left out. Add them anyway?`;
};
const answerOutliers = (yes) => {
  const held = view.outlierAsk || [];
  view.outlierAsk = null;
  if (!held.length) return;
  if (yes) {
    // Put back next to the rest of that day's sets (a merge would treat it as a new version of the file).
    for (const item of held) {
      let session = sessionFor(item.date);
      if (!session) {
        session = { date: item.date, exercises: [], cardio: 0 };
        state.sessions.push(session);
      }
      const exercise = session.exercises.find((other) => other.name.toLowerCase() === item.name.toLowerCase());
      if (exercise) exercise.sets.push({ ...item.set, imported: true });
      else session.exercises.push({ name: item.name, sets: [{ ...item.set, imported: true }] });
    }
    save();
    syncNow();
  }
  addLog(yes ? 'Add it anyway' : 'Leave it out', [yes ? `Added ${held.length === 1 ? 'the set' : `${held.length} sets`}: ${held.map((item) => `${item.name} ${Number(item.set.kg)} × ${item.set.reps}`).join(', ')}` : `Left out ${held.length === 1 ? 'the set' : `${held.length} sets`}: ${held.map((item) => `${item.name} ${Number(item.set.kg)} × ${item.set.reps}`).join(', ')}`], { manual: true });
};
const importConfirmText = () => {
  const ask = view.importConfirm;
  const first = ask.days[0].date;
  const last = ask.days.at(-1).date;
  const range = first === last ? dayLabel(first) : `${dayLabel(first)} – ${dayLabel(last)}`;
  return `Add ${ask.days.length} ${ask.days.length === 1 ? 'day' : 'days'} (${range}), ${countSets(ask.days)} sets from ${ask.files.map((file) => file.name).join(', ')}?`;
};

// One import at a time, with a bubble that says how far it got.
/* The pasted text stays on the phone until it's in: closing the app halfway lost all of it, with nothing said (22 Dec).
   Next time it's back in the box, ready to send. */
const IMPORTING_KEY = 'exodia.importing';
const keepImporting = (text) => { try { text ? localStorage.setItem(IMPORTING_KEY, JSON.stringify({ at: Date.now(), text })) : localStorage.removeItem(IMPORTING_KEY); } catch { /* no room: as before */ } };
const runImport = (text, said, onFail = () => {}) => {
  keepImporting(text);
  let end = () => {};
  oneWindow('import', () => new Promise((done) => { end = done; }));
  return runImportNow(text, said, onFail).finally(() => { keepImporting(''); end(); });
};
const runImportNow = async (text, said, onFail) => {
  const pending = { date: todayIso(), label: 'your training', text: said, import: true, started: Date.now() };
  view.pending.push(pending);
  render();
  closeTray();
  try {
    const did = await importText(text, (index, total, note) => {
      pending.progress = note || (total > 1 ? `Reading part ${index + 1} of ${total}…` : '');
      pending.parts = { index, total };
      render();
    });
    addLog(said.slice(0, 300), did);
  } catch (error) {
    onFail();
    openChat();
    addLog(said.slice(0, 300), [`Not logged: ${error.message}`]);
  } finally {
    view.pending = view.pending.filter((item) => item !== pending);
    render();
  }
};

// Messages that couldn't reach the AI (busy, or no internet) wait here and are sent again by themselves:
// soon at first, then less often, for up to a day. The log shows them as "on it" until they land.
const LATER_WAIT = [5, 15, 30, 60, 120, 300, 600, 900];
/* A note on its way to the AI is kept on the phone from the moment it's sent (21 Dec: closing the app while the AI
   read it lost the note, though it said "on it in the background"). This page sends it; after a reload or a closed app
   the background queue sends it again and it lands with its glow. */
const PAGE_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const holdNote = ({ prompt, said, date, known = true, live = '', voice = null }) => {
  const id = `later-${Date.now()}-held`;
  if (voice?.size) keepVoice(id, voice).catch(() => {});
  const at = Date.now();
  state.later = [...laterJobs(), { id, prompt, said, date, known, live, heard: '', context: noteContext(), voice: Boolean(voice?.size), at, tries: 0, next: at, page: PAGE_ID }];
  writeLocal();
  return id;
};
const dropHeld = (id) => {
  if (!id || !laterJobs().some((job) => job.id === id)) return;
  state.later = laterJobs().filter((job) => job.id !== id);
  writeLocal();
};
const ownHeld = (job) => job.page === PAGE_ID;
const queueLater = async ({ prompt, said, date, known = true, live = '', voice = null, heard = '', context = noteContext(), mind = false }) => {
  const id = `later-${Date.now()}`;
  if (voice?.size) await keepVoice(id, voice);
  const at = Date.now();
  state.later = [...laterJobs(), { id, prompt, said, date, known, live, heard, context, ...(mind ? { mind } : {}), voice: Boolean(voice?.size), at, tries: 0, next: at + LATER_WAIT[0] * 1000 }];
  addLog(said, ['Exodia is on it in the background. It lands by itself, keep going.'], { laterId: id, manual: true });
  save();
  render();
  setTimeout(runLater, LATER_WAIT[0] * 1000);
};
let laterRunning = false;
/* Two windows open (the app and a browser tab) share this phone's or computer's storage: only one of them does the job.
   Without locks (an old browser) it just runs. */
const oneWindow = (name, run) => (navigator.locks ? navigator.locks.request(`exodia-${name}`, { ifAvailable: true }, (lock) => (lock ? run() : null)) : Promise.resolve(run())).catch(() => null);
const savedLater = () => { try { return new Set((JSON.parse(localStorage.getItem(STORE_KEY))?.later || []).map((job) => job.id)); } catch { return null; } };
const runLater = (force = false) => oneWindow('later', () => runLaterHere(force));
const runLaterHere = async (force = false) => {
  if (laterRunning || !laterJobs().length || !navigator.onLine) return;
  laterRunning = true;
  try {
    const waiting = savedLater(); /* one the other window already sent is only dropped here */
    if (waiting && laterJobs().some((job) => !waiting.has(job.id))) state.later = laterJobs().filter((job) => waiting.has(job.id));
    for (const job of laterJobs().slice()) {
      if (ownHeld(job) || (!force && job.next > Date.now())) continue;
      let audio;
      if (job.voice) {
        const blob = await loadVoice(job.id);
        audio = blob ? await wavBase64(blob).catch(() => undefined) : undefined;
      }
      try {
        /* a recording from when there was no internet: with notes on it's written down first, and a note stays a note */
        if (notesOn() && audio && !view.sandbox) {
          const words = await heardWords(await loadVoice(job.id));
          if (!words) throw Object.assign(new Error('Could not hear that.'), { later: job.tries < 3 });
          if (keepSpoken([job.prompt, words].filter(Boolean).join(' '), job.mind)) {
            state.later = laterJobs().filter((item) => item.id !== job.id);
            state.log = (state.log || []).filter((entry) => entry.laterId !== job.id);
            dropVoice(job.id); save(); render();
            continue;
          }
        }
        const result = await parseWithAi(job.prompt, audio, job.live, job.context || null);
        state.later = laterJobs().filter((item) => item.id !== job.id);
        state.log = (state.log || []).filter((entry) => entry.laterId !== job.id);
        const said = result.transcript || job.said;
        /* bodyweight said in a note sent later (offline, busy): saved for that day like one sent at once (2 Dec) */
        const laterBody = bodyweightIn(said);
        if (laterBody) {
          noteBodyweight(job.date, laterBody.kg);
          result.exercises = (result.exercises || []).filter((one) => !/^(body ?weight|bw)$/i.test(String(one.name || '').trim()));
        }
        if (result.feedback && !/\b(feedback|feature)\b/i.test(`${job.prompt} ${result.transcript || ''}`)) delete result.feedback;
        const logsSomething = Boolean(result.exercises?.length || result.cardioMinutes || result.remove?.length || result.replace?.length || result.move?.length || result.rename?.length || result.accessoriesMinutes || result.label || result.note);
        try {
          if (result.feedback && !logsSomething) await routeFeedback(result.feedback, said);
          else if (result.remove?.length && job.voice) view.confirm = { result, date: job.date, said, heard: result.transcript || '', text: describeRemoval(result) };
          else if (laterBody && !logsSomething) addLog(said, [`Bodyweight ${laterBody.kg} kg ${onDay(job.date)}`], { by: 'phone' });
          else applyResult(result, job.date, said, job.voice ? result.transcript || '' : '');
          if (job.voice) dropVoice(job.id);
        } catch (error) {
          /* the recording stays, so Try again can send it once more */
          addLog(said, [`Not logged: ${error.message}`], { ...(error.engine ? { by: error.engine, raw: error.raw } : {}), ...(job.voice ? { voiceId: job.id } : {}) });
        }
      } catch (error) {
        job.tries += 1;
        const tooOld = Date.now() - job.at > 24 * 3600000;
        if (!error.later && !(error instanceof TypeError) || tooOld) {
          state.later = laterJobs().filter((item) => item.id !== job.id);
          const entry = (state.log || []).find((item) => item.laterId === job.id);
          if (entry) {
            delete entry.laterId;
            entry.did = [`Not logged: ${tooOld ? 'Exodia couldn\'t reach the AI for a day.' : error.message}${job.voice ? ' Your recording is saved, tap Try again.' : ''}`];
            if (job.voice) entry.voiceId = job.id;
          }
        } else job.next = Date.now() + LATER_WAIT[Math.min(job.tries, LATER_WAIT.length - 1)] * 1000;
      }
      save();
      render();
    }
  } finally {
    laterRunning = false;
  }
  const next = Math.min(...laterJobs().filter((job) => !ownHeld(job)).map((job) => job.next));
  if (Number.isFinite(next)) setTimeout(runLater, Math.max(1000, next - Date.now()));
};
window.addEventListener('online', () => runLater(true));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) runLater();
});
setTimeout(() => runLater(true), 3000);
/* What the last visit was cut off in: a recording goes to the AI, pasted training goes back in the box. */
const pickUpCutOff = () => {
  if (view.sandbox) return;
  const read = (key) => { try { const kept = JSON.parse(localStorage.getItem(key) || 'null'); return kept && Date.now() - kept.at < 24 * 3600000 ? kept : null; } catch { return null; } };
  if (read(RECORDING_KEY)) oneWindow('recording', async () => {
    const { date, known } = read(RECORDING_KEY) || {};
    const voice = await loadVoice('recording');
    if (!date || !voice?.size || recording) return;
    await queueLater({ prompt: '', said: 'Voice note', date, known, voice });
    dropRecording();
  });
  if (read(IMPORTING_KEY)) oneWindow('import', () => {
    const { text } = read(IMPORTING_KEY) || {};
    if (!text || view.draft.trim() || view.pending.length) return;
    view.draft = text;
    view.status = 'Exodia closed before this was in. Send it again.';
    keepImporting('');
    render();
  });
};
setTimeout(pickUpCutOff, 1200);
