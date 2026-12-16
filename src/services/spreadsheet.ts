/**
 * Just enough Excel (.xlsx) and OpenDocument (.ods) support for question lists,
 * without a third-party library. Both formats are zip files of XML.
 */
const MAX_ENTRY_BYTES = 20 * 1024 * 1024;

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  // Failures surface on the readable side, so ignore them here.
  writer.write(data as BufferSource).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_ENTRY_BYTES) throw new Error('Spreadsheet is too large');
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

/** Returns a reader for the named files inside a zip. */
function openZip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a spreadsheet file');

  const entries = new Map<string, { method: number; size: number; header: number }>();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    entries.set(name, {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      header: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }

  return async (name: string): Promise<Document | null> => {
    const entry = entries.get(name);
    if (!entry) return null;
    const start =
      entry.header + 30 + view.getUint16(entry.header + 26, true) + view.getUint16(entry.header + 28, true);
    const data = bytes.slice(start, start + entry.size);
    const xml = new TextDecoder().decode(entry.method === 8 ? await inflate(data) : data);
    return new DOMParser().parseFromString(xml, 'application/xml');
  };
}

const tags = (node: Document | Element, name: string): Element[] =>
  Array.from(node.getElementsByTagNameNS('*', name));

/** "C7" is column index 2. */
const columnIndex = (ref: string): number =>
  [...ref.replace(/\d+$/, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** Every sheet of a workbook, in tab order, as rows of text. */
export async function readXlsx(bytes: Uint8Array): Promise<string[][][]> {
  const file = openZip(bytes);
  const workbook = await file('xl/workbook.xml');
  const rels = await file('xl/_rels/workbook.xml.rels');
  if (!workbook || !rels) throw new Error('Not an Excel file');
  const shared = await file('xl/sharedStrings.xml');
  const strings = shared
    ? tags(shared, 'si').map((si) =>
        // Skip phonetic guides (rPh) that Japanese Excel adds.
        tags(si, 't')
          .filter((t) => t.parentElement?.localName !== 'rPh')
          .map((t) => t.textContent ?? '')
          .join(''),
      )
    : [];
  const targets = new Map(
    tags(rels, 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target') ?? '']),
  );

  const sheets: string[][][] = [];
  for (const sheet of tags(workbook, 'sheet')) {
    const id =
      sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const target = (targets.get(id) ?? '').replace(/^\/?(xl\/)?/, '');
    const doc = await file(`xl/${target}`);
    if (!doc) continue;
    sheets.push(
      tags(doc, 'row').map((row) => {
        const cells: string[] = [];
        tags(row, 'c').forEach((c, i) => {
          const ref = c.getAttribute('r');
          const type = c.getAttribute('t');
          const value = tags(c, 'v')[0]?.textContent ?? '';
          let text = value;
          if (type === 's') text = strings[Number(value)] ?? '';
          else if (type === 'b') text = value === '1' ? 'True' : 'False';
          else if (type === 'inlineStr') text = tags(c, 't').map((t) => t.textContent).join('');
          cells[ref ? columnIndex(ref) : i] = text;
        });
        return Array.from(cells, (v) => v ?? '');
      }),
    );
  }
  return sheets;
}

export async function readOds(bytes: Uint8Array): Promise<string[][][]> {
  const doc = await openZip(bytes)('content.xml');
  if (!doc) throw new Error('Not an OpenDocument spreadsheet');
  return tags(doc, 'table').map((table) =>
    tags(table, 'table-row').map((row) => {
      const cells: string[] = [];
      for (const cell of Array.from(row.children)) {
        const text = tags(cell, 'p').map((p) => p.textContent).join('\n');
        // Empty cells are run-length encoded, sometimes thousands at a time.
        const repeat = Number(cell.getAttribute('table:number-columns-repeated') ?? 1);
        for (let i = Math.min(repeat, 100 - cells.length); i > 0; i--) cells.push(text);
      }
      return cells;
    }),
  );
}

// ---- writing ----

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (data: Uint8Array): number =>
  (data.reduce((c, b) => CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

/** An uncompressed zip. */
function zip(files: Array<[string, string]>): Uint8Array {
  const parts: number[] = [];
  const directory: number[] = [];
  const u16 = (v: number) => [v & 255, (v >>> 8) & 255];
  const u32 = (v: number) => [...u16(v & 0xffff), ...u16(v >>> 16)];
  const append = (to: number[], data: ArrayLike<number>) => {
    for (let i = 0; i < data.length; i++) to.push(data[i]);
  };

  for (const [name, content] of files) {
    const path = new TextEncoder().encode(name);
    const data = new TextEncoder().encode(content);
    // version, flags (UTF-8), method, time, date (1 Jan 1980), crc, sizes, name length
    const common = [
      ...u16(20), ...u16(0x800), ...u16(0), ...u16(0), ...u16(33),
      ...u32(crc32(data)), ...u32(data.length), ...u32(data.length), ...u16(path.length), ...u16(0),
    ];
    const offset = parts.length;
    append(parts, [...u32(0x04034b50), ...common]);
    append(parts, path);
    append(parts, data);
    append(directory, [...u32(0x02014b50), ...u16(20), ...common]);
    append(directory, [...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]);
    append(directory, path);
  }

  const start = parts.length;
  append(parts, directory);
  append(parts, [
    ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length),
    ...u32(directory.length), ...u32(start), ...u16(0),
  ]);
  return Uint8Array.from(parts);
}

const escapeXml = (value: string): string =>
  value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function writeXlsx(rows: string[][]): Uint8Array {
  const xml = (body: string) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${body}`;
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pack = 'http://schemas.openxmlformats.org/package/2006';
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

  const data = rows
    .map(
      (row, r) =>
        `<row r="${r + 1}">${row
          .map(
            (v, c) =>
              `<c r="${String.fromCharCode(65 + c)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(v)}</t></is></c>`,
          )
          .join('')}</row>`,
    )
    .join('');

  return zip([
    [
      '[Content_Types].xml',
      xml(
        `<Types xmlns="${pack}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/></Types>`,
      ),
    ],
    [
      '_rels/.rels',
      xml(
        `<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      ),
    ],
    [
      'xl/workbook.xml',
      xml(
        `<workbook xmlns="${main}" xmlns:r="${office}"><sheets><sheet name="Questions" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
    ],
    [
      'xl/_rels/workbook.xml.rels',
      xml(
        `<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      ),
    ],
    [
      'xl/worksheets/sheet1.xml',
      xml(
        `<worksheet xmlns="${main}"><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="2" width="55" customWidth="1"/><col min="3" max="7" width="16" customWidth="1"/></cols><sheetData>${data}</sheetData></worksheet>`,
      ),
    ],
  ]);
}
