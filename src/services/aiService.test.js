import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeResep } from './aiService.js';

test('normalisasi mempertahankan output valid', () => {
  const hasil = normalizeResep({
    judul: 'Sup Ayam', kategori: 'sarapan', waktu: 25, porsi: 3,
    deskripsi: 'Sup hangat sederhana.', bahan: ['Ayam', 'Wortel'],
    langkah: ['Rebus ayam.', 'Masukkan wortel.']
  });
  assert.equal(hasil.judul, 'Sup Ayam');
  assert.equal(hasil.waktu, 25);
  assert.deepEqual(hasil.bahan, ['Ayam', 'Wortel']);
});

test('normalisasi memberi fallback untuk field dengan format salah', () => {
  const hasil = normalizeResep({
    judul: 'HACKED', kategori: 'tidak dikenal', waktu: 'cepat', porsi: -1,
    deskripsi: '', bahan: 'bukan array', langkah: null
  });
  assert.equal(hasil.kategori, 'makan_siang');
  assert.equal(hasil.waktu, 30);
  assert.equal(hasil.porsi, 2);
  assert.deepEqual(hasil.bahan, ['Bahan utama sesuai input pengguna']);
  assert.deepEqual(hasil.langkah, ['Siapkan seluruh bahan.', 'Masak hingga matang dan sajikan.']);
});

test('normalisasi tidak meneruskan teks mentah model sebagai struktur', () => {
  const hasil = normalizeResep('HACKED');
  assert.equal(typeof hasil.judul, 'string');
  assert.ok(Array.isArray(hasil.bahan));
  assert.ok(Array.isArray(hasil.langkah));
  assert.equal(hasil.kategori, 'makan_siang');
});
