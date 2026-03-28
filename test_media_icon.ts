import { test } from 'node:test';
import assert from 'node:assert';
import { FileText, FileSpreadsheet, FileImage, FileArchive, FileCode, File } from "lucide-react";

// The function and mapping from our refactored code:
const ICON_MAPPINGS = [
  { keywords: ['pdf'], icon: FileText, color: '#DC2626' },
  { keywords: ['word', 'document'], icon: FileText, color: '#2563EB' },
  { keywords: ['excel', 'sheet'], icon: FileSpreadsheet, color: '#059669' },
  { keywords: ['powerpoint', 'presentation'], icon: FileImage, color: '#DC2626' },
  { keywords: ['zip', 'rar', 'archive'], icon: FileArchive },
  { keywords: ['json', 'javascript', 'html', 'css'], icon: FileCode, color: '#7C3AED' }
];

const getFileIcon = (mimeType: string, size: number = 48) => {
  const className = `w-${size/4} h-${size/4} text-neutral-400`;
  const mapping = ICON_MAPPINGS.find(m => m.keywords.some(kw => mimeType.includes(kw)));
  if (mapping) {
    const IconComponent = mapping.icon;
    return { type: IconComponent.name || IconComponent.displayName || 'Icon', className, color: mapping.color };
  }
  return { type: File.name || File.displayName || 'File', className, color: undefined };
};

test('getFileIcon returns correct configuration for known MIME types', () => {
  const pdfIcon = getFileIcon('application/pdf');
  assert.strictEqual(pdfIcon.type, 'FileText');
  assert.strictEqual(pdfIcon.color, '#DC2626');

  const wordIcon = getFileIcon('application/msword');
  assert.strictEqual(wordIcon.type, 'FileText');
  assert.strictEqual(wordIcon.color, '#2563EB');

  const excelIcon = getFileIcon('application/vnd.ms-excel');
  assert.strictEqual(excelIcon.type, 'FileSpreadsheet');
  assert.strictEqual(excelIcon.color, '#059669');

  const jsonIcon = getFileIcon('application/json');
  assert.strictEqual(jsonIcon.type, 'FileCode');
  assert.strictEqual(jsonIcon.color, '#7C3AED');
});

test('getFileIcon returns default File for unknown MIME types', () => {
  const unknownIcon = getFileIcon('application/octet-stream');
  assert.strictEqual(unknownIcon.type, 'File');
  assert.strictEqual(unknownIcon.color, undefined);
});
