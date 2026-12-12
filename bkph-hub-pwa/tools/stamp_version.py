#!/usr/bin/env python3
"""Perbarui sw.js sebelum mengunggah ulang aplikasi.

Yang dilakukan:
  1. memindai semua berkas aplikasi lalu menulis ulang daftar PRECACHE di sw.js
     (berkas baru otomatis ikut tersimpan untuk mode offline);
  2. menghitung sidik jari isi berkas lalu menulis VERSION baru ("1.0.0-<hash>").
     Perubahan VERSION membuat browser memasang service worker baru, dan pengguna
     melihat pemberitahuan "Versi baru aplikasi tersedia".

Pemakaian (dari dalam folder aplikasi):   python3 tools/stamp_version.py
"""
import hashlib, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SKIP = {'sw.js', 'config.js', '_headers', '.nojekyll', 'PANDUAN-PWA.md', 'tools/stamp_version.py'}
SW = os.path.join(ROOT, 'sw.js')

files = []
for r, _, fs in os.walk(ROOT):
    for f in fs:
        rel = os.path.relpath(os.path.join(r, f), ROOT).replace(os.sep, '/')
        if rel not in SKIP and not rel.startswith('tools/'):
            files.append(rel)
files.sort()
h = hashlib.sha256()
for rel in files:
    h.update(rel.encode()); h.update(open(os.path.join(ROOT, rel), 'rb').read())
digest = h.hexdigest()[:8]

src = open(SW, encoding='utf-8').read()
m = re.search(r"const VERSION = '([^']*)';", src)
if not m: sys.exit('sw.js tidak dikenali: baris "const VERSION" tidak ditemukan.')
base = m.group(1).split('-')[0]
new_version = f'{base}-{digest}'
src = src.replace(m.group(0), f"const VERSION = '{new_version}';")
src = re.sub(r"const PRECACHE = \[.*?\];", lambda _: 'const PRECACHE = ' + json.dumps(['./'] + files, indent=2) + ';', src, count=1, flags=re.S)
open(SW, 'w', encoding='utf-8', newline='\n').write(src)
print(f'OK  VERSION = {new_version}   |   {len(files)} berkas masuk daftar offline')
print('Selanjutnya: unggah ulang SELURUH folder ke hosting Anda.')
