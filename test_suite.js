import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFValidator } from './src/pdf/PDFValidator.js';
import { TextureCache } from './src/pdf/TextureCache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

console.log('--- TEST SUITE: PDF TO 3D BOOK ---');

// 1. PDF Validator Tests
console.log('\n[1] PDFValidator: File & Buffer Validation');
const emptyFile = { name: 'empty.pdf', size: 0, type: 'application/pdf' };
assert(PDFValidator.validateFile(emptyFile).valid === false, 'Detects empty (0 byte) PDF');

const notPdf = { name: 'report.docx', size: 1200, type: 'application/msword' };
assert(PDFValidator.validateFile(notPdf).valid === false, 'Rejects non-PDF file extension');

const validHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]).buffer;
assert(PDFValidator.validateHeader(validHeader).valid === true, 'Validates %PDF- magic signature');

const invalidHeader = new Uint8Array([0x00, 0x11, 0x22, 0x33, 0x44]).buffer;
assert(PDFValidator.validateHeader(invalidHeader).valid === false, 'Rejects invalid file header');

// 2. TextureCache Tests: Promise Deduplication & Ref-Aware Eviction
console.log('\n[2] TextureCache: Promise Deduplication & Reference Counting');
const cache = new TextureCache(3);

let renderCount = 0;
async function mockRender(p) {
  renderCount++;
  await new Promise(r => setTimeout(r, 20));
  return { id: `tex_${p}`, disposed: false, dispose() { this.disposed = true; } };
}

// Request same page 3 times simultaneously
const [t1, t2, t3] = await Promise.all([
  cache.get(1, mockRender),
  cache.get(1, mockRender),
  cache.get(1, mockRender)
]);

assert(t1 === t2 && t2 === t3, 'Concurrent requests resolve to identical texture');
assert(renderCount === 1, 'Render function executed exactly once for concurrent requests');

// Retain page 1 (simulating visible page)
cache.retain(1);

// Fill cache with other pages to trigger eviction
await cache.get(2, mockRender);
await cache.get(3, mockRender);
await cache.get(4, mockRender); // should trigger eviction

assert(cache.has(1) === true, 'Active retained texture was NOT evicted');
assert(t1.disposed === false, 'Active texture was NOT disposed');

cache.release(1);
cache.clear();
assert(cache.has(1) === false, 'Clear disposes all textures on document change');

console.log(`\n========================================`);
console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
console.log(`========================================\n`);

if (failed > 0) process.exit(1);

