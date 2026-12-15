/**
 * Gera uma célula CSV segura.
 *  - Aspas e vírgulas são escapadas conforme a RFC 4180.
 *  - Textos que começam com = + - @ (ou tab/CR) ganham um apóstrofo na frente para que
 *    Excel/Sheets não os executem como fórmula ("CSV injection").
 */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) lines.push(row.map(csvCell).join(","));
  return lines.join("\r\n") + "\r\n";
}
