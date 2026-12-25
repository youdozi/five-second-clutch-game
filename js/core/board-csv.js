// The board as the text of a CSV file, for the staff at the end of the day.

// a spreadsheet would run a value that starts like this as a formula
const FORMULA = /^[=+\-@\t\r]/;

function cell(value) {
  let text = String(value ?? '');
  if (FORMULA.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function boardCsv(entries) {
  const rows = [
    ['Rank', 'Name', 'Score', 'Stage (6 = champion)'],
    ...entries.map((entry, index) => [index + 1, entry.name, entry.score, entry.stage]),
  ];
  // the mark in front tells a Korean Excel that this is UTF-8
  return '\ufeff' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
