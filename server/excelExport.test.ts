import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { createEmptyChart } from '../src/shared/chartSchema';
import {
  EXPORT_COLUMNS,
  buildConsultationWorkbook,
  buildRowValues,
  sanitizeExcelText,
} from './excelExport';

test('sanitizeExcelText neutralizes spreadsheet formula injection prefixes', () => {
  assert.equal(sanitizeExcelText('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeExcelText('+821012345678'), "'+821012345678");
  assert.equal(sanitizeExcelText('-100'), "'-100");
  assert.equal(sanitizeExcelText('@cmd'), "'@cmd");
  assert.equal(sanitizeExcelText('김민지'), '김민지');
  assert.equal(sanitizeExcelText('010-2841-5509'), '010-2841-5509');
  assert.equal(sanitizeExcelText(''), '');
});

test('buildRowValues maps consultation fields including Woman-only fields and payment info', () => {
  const data = createEmptyChart('woman');
  data.consentAgreed = true;
  data.name = '김민지';
  data.phone = '010-2841-5509';
  data.visitPaths = ['블로그', '기타'];
  data.visitPathOther = '지인추천';
  data.maritalStatus = 'no';
  data.menstruationStatus = 'regular';
  data.menstruationCycleDays = '28';
  data.familyThinningPaternal = true;
  data.programName = '폴리젠 케어';
  data.programPrice = '1,200,000';
  data.consentSignature = 'data:image/png;base64,abc';

  const row = buildRowValues({
    id: 'doc-7',
    createdAt: '2026-12-26T01:00:00.000Z',
    updatedAt: '2026-12-26T02:00:00.000Z',
    data,
  });

  const byKey = Object.fromEntries(EXPORT_COLUMNS.map((col, idx) => [col.key, row[idx]]));
  assert.equal(byKey.id, 'doc-7');
  assert.equal(byKey.gender, '여성');
  assert.equal(byKey.consentAgreed, '동의');
  assert.equal(byKey.consentSigned, '서명완료');
  assert.equal(byKey.name, '김민지');
  assert.equal(byKey.phone, '010-2841-5509');
  assert.equal(byKey.visitPaths, '블로그, 기타(지인추천)');
  assert.equal(byKey.menstruationStatus, '매월 28일');
  assert.equal(byKey.familyThinning, '부계');
  assert.equal(byKey.programName, '폴리젠 케어');
});

test('buildConsultationWorkbook produces a valid readable .xlsx buffer with Korean headers', async () => {
  const data = createEmptyChart('man');
  data.consentAgreed = true;
  data.name = '=위험한이름';
  data.phone = '010-1234-5678';

  const buffer = await buildConsultationWorkbook([
    {
      id: 'doc-1',
      createdAt: '2026-12-26T01:00:00.000Z',
      updatedAt: '2026-12-26T01:00:00.000Z',
      data,
    },
  ]);

  assert.ok(buffer.byteLength > 1000);

  const parsed = new ExcelJS.Workbook();
  await parsed.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = parsed.getWorksheet('상담차트목록');
  assert.ok(sheet);
  assert.equal(sheet.getRow(1).getCell(1).value, '차트번호');
  const nameColIdx = EXPORT_COLUMNS.findIndex((c) => c.key === 'name') + 1;
  assert.equal(sheet.getRow(2).getCell(nameColIdx).value, "'=위험한이름");
});
