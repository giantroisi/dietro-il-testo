#!/usr/bin/env node
// Verifica i percorsi scelti nei dati e il loro posizionamento nell'HTML.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { esc } from './genera/guscio.mjs';
import { inFrasi } from './genera/frasi.mjs';
import { COLLEGAMENTI_CONTESTUALI, collegamentiContestuali, collegamentoNelTesto, urlEditorialeEsterna } from './genera/collegamenti-contestuali.mjs';
const root = new URL('../', import.meta.url);
const urlPilota = 'https://sottolineature.it/opere/george-orwell-1984/';
assert.throws(() => urlEditorialeEsterna('https:example.org', 'fixture'), /URL editoriale esterno non valido/);
assert.equal(urlEditorialeEsterna(urlPilota, 'fixture'), urlPilota);
const songs = JSON.parse(readFileSync(new URL('dati/canzoni.json', root), 'utf8'));
const bySlug = new Map(songs.map(c => [c.slug, c]));
let links = 0;
for (const slug of Object.keys(COLLEGAMENTI_CONTESTUALI)) {
  const c = bySlug.get(slug);
  assert(c, `Sorgente inesistente: ${slug}`);
  const paragraph = collegamentiContestuali(c, bySlug, '../../');
  const html = readFileSync(new URL(`sito/canzone/${slug}/index.html`, root), 'utf8');
  const story = html.match(/<section class="blocco" id="storia">[\s\S]*?<\/section>/)?.[0];
  const scelta = COLLEGAMENTI_CONTESTUALI[slug];
  if (scelta.nelTesto) {
    const i = scelta.nelTesto.paragrafo;
    const j = scelta.nelTesto.frase;
    const testo = j === undefined ? collegamentoNelTesto(c, c.corpo[i], i, bySlug, '../../')
      : collegamentoNelTesto(c, inFrasi(c.corpo[i])[j], i, bySlug, '../../', j);
    assert(story?.includes(j === undefined ? `<p>${testo}</p>` : `<span class="aff-testo">${testo}</span>`), `${slug}: collegamento assente dalla prosa`);
    assert.equal(paragraph, '', `${slug}: paragrafo duplicato`);
    if (scelta.nelTesto.urlEsterna !== undefined) {
      const urlEsterna = esc(urlEditorialeEsterna(scelta.nelTesto.urlEsterna, slug));
      assert.equal((story.match(new RegExp(`href="${urlEsterna.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'g')) || []).length, 1,
        `${slug}: collegamento editoriale esterno assente o duplicato`);
      links++;
    }
  } else {
    assert(story?.includes(paragraph), `${slug}: percorso assente dalla storia`);
    assert.equal((html.match(/class="collegamenti-contestuali"/g) || []).length, 1, `${slug}: percorso duplicato`);
  }
  for (const target of COLLEGAMENTI_CONTESTUALI[slug].destinazioni || []) {
    readFileSync(new URL(`sito/canzone/${target}/index.html`, root));
    links++;
  }
}
console.log(`${Object.keys(COLLEGAMENTI_CONTESTUALI).length} percorsi contestuali, ${links} collegamenti: dati, destinazioni e posizione corretti.`);
