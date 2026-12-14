// Gera as imagens otimizadas usadas pela landing page.
//
// Os arquivos originais (masters) continuam em public/assets/ e NÃO são alterados.
// As versões otimizadas são gravadas em public/img/ com um hash do conteúdo no nome
// (ex.: financeiro-720.3f9a1c2b.webp). Por isso public/img/ pode ser servido com cache
// "immutable" (ver vercel.json): se a imagem mudar, o nome muda.
//
// NUNCA substitua manualmente um arquivo dentro de public/img/ mantendo o mesmo nome.
// Para trocar uma imagem: substitua o master em public/assets/, rode este script e
// atualize as referências em public/index.html usando scripts/image-manifest.json.
//
// Uso (não adiciona dependências ao projeto nem ao deploy):
//   npm install --no-save sharp
//   node scripts/optimize-images.mjs
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'public/assets');
const OUT = path.join(root, 'public/img');
const PUBLIC = path.join(root, 'public');

// [arquivo master, nome de saída, larguras, qualidade WebP]
// Prints reais do Notion usam qualidade mais alta para preservar a leitura dos textos.
const jobs = [
  ['financeiro.png', 'financeiro', [480, 720, 1080, 1745], 82],
  ['home.png', 'home', [480, 800, 1200, 1770], 82],
  ['agenda.png', 'agenda', [480, 800, 1200, 1732], 82],
  ['agenda-detalhes.png', 'agenda-detalhes', [480, 800, 1200, 1736], 82],
  ['habitos.png', 'habitos', [480, 800, 1200, 1747], 82],
  ['habitos-registros.png', 'habitos-registros', [480, 800, 1200, 1737], 82],
  ['metas.png', 'metas', [480, 800, 1200, 1730], 82],
  ['profissional.png', 'profissional', [480, 800, 1200, 1742], 82],
  ['desejos.png', 'desejos', [480, 852], 82],
  ['habitos-progresso.png', 'habitos-progresso', [311], 85],
  ['mockup-geral.webp', 'mockup-geral', [480, 768, 1080, 1440, 2048], 80],
  ['mockup-movimentos.webp', 'mockup-movimentos', [480, 768, 1080, 1440, 2048], 80],
  ['mockup-categorias.webp', 'mockup-categorias', [480, 768, 1080, 1440, 2048], 80],
  ['mockup-resumo.webp', 'mockup-resumo', [480, 768, 1080, 1440, 2048], 80],
  ['mockup-investimentos.webp', 'mockup-investimentos', [480, 768, 1080, 1440, 2048], 80],
  ['demo-poster.jpg', 'demo-poster', [720, 1440], 78],
];

const hash = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);

fs.mkdirSync(OUT, { recursive: true });
const manifest = {};

async function emit(name, buf, ext, meta) {
  const file = `${name}.${hash(buf)}.${ext}`;
  fs.writeFileSync(path.join(OUT, file), buf);
  return { file: `img/${file}`, ...meta, kb: +(buf.length / 1024).toFixed(1) };
}

for (const [src, name, widths, quality] of jobs) {
  const input = path.join(SRC, src);
  const { width: srcW, height: srcH } = await sharp(input).metadata();
  manifest[name] = { width: srcW, height: srcH, variants: [] };
  for (const w of widths) {
    const width = Math.min(w, srcW);
    const buf = await sharp(input).resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
    const { height } = await sharp(buf).metadata();
    manifest[name].variants.push(await emit(`${name}-${width}`, buf, 'webp', { width, height }));
  }
}

// Poster do vídeo mobile: primeiro quadro do próprio vídeo mobile (840x774),
// extraído previamente para scripts/sources/demo-poster-mobile.png.
const mobilePosterSrc = path.join(root, 'scripts/sources/demo-poster-mobile.png');
if (fs.existsSync(mobilePosterSrc)) {
  const buf = await sharp(mobilePosterSrc).webp({ quality: 78, effort: 6 }).toBuffer();
  const { width, height } = await sharp(buf).metadata();
  manifest['demo-poster-mobile'] = { width, height, variants: [await emit(`demo-poster-mobile-${width}`, buf, 'webp', { width, height })] };
}

// Imagem de compartilhamento (Open Graph): recorte 1200x630 do mockup real do financeiro.
{
  const buf = await sharp(path.join(SRC, 'mockup-geral.webp'))
    .resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' })
    .jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  manifest['og-image'] = { width: 1200, height: 630, variants: [await emit('og-image-1200', buf, 'jpg', { width: 1200, height: 630 })] };
}

// Favicons a partir da marca existente (quadrado laranja com o ✓ escuro).
const markSvg = size => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#f97316"/><path d="M18 33.5l9.5 9.5L47 22.5" fill="none" stroke="#0b0d10" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
fs.writeFileSync(path.join(PUBLIC, 'favicon.svg'), markSvg(64));
await sharp(markSvg(180)).resize(180, 180).png().toFile(path.join(PUBLIC, 'apple-touch-icon.png'));
// favicon.ico com um PNG 32x32 embutido (formato ICO com payload PNG).
{
  const png = await sharp(markSvg(32)).resize(32, 32).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
  header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(PUBLIC, 'favicon.ico'), Buffer.concat([header, png]));
}

// Remove variantes antigas que não fazem mais parte do manifesto.
const keep = new Set(Object.values(manifest).flatMap(m => m.variants.map(v => path.basename(v.file))));
for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, f));

fs.writeFileSync(path.join(root, 'scripts/image-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

// Atualiza no HTML as referências já existentes (img/<nome>-<largura>.<hash>.<ext>) para os novos hashes.
const current = new Map(Object.values(manifest).flatMap(m => m.variants.map(v => {
  const base = path.basename(v.file).replace(/\.[0-9a-f]{8}\.(webp|jpg)$/, '');
  return [base, v.file];
})));
const htmlFile = path.join(PUBLIC, 'index.html');
let html = fs.readFileSync(htmlFile, 'utf8');
const missing = new Set();
html = html.replace(/img\/([\w-]+-\d+)\.[0-9a-f]{8}\.(webp|jpg)/g, (match, base) => {
  if (current.has(base)) return current.get(base);
  missing.add(base); return match;
});
fs.writeFileSync(htmlFile, html);
if (missing.size) console.warn('ATENÇÃO: referências sem variante correspondente:', [...missing].join(', '));
let total = 0;
for (const [k, m] of Object.entries(manifest)) {
  console.log(k.padEnd(22), m.variants.map(v => `${v.width}w:${v.kb}KB`).join('  '));
  total += m.variants.reduce((s, v) => s + v.kb, 0);
}
console.log('total gerado:', (total / 1024).toFixed(2), 'MB');
