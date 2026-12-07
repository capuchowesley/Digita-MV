// Baixa os sons originais (tonejs-instruments, CC-BY 3.0), converte para MONO MP3 leve e grava em
// engines/<instrumento>/samples/<som>/ + index.json (+ LICENCA.txt). Só baixa o que está na lista abaixo.
// Uso (Node 18+, git e ffmpeg):   node scripts/baixar-samples.js
//   --src <pasta>   usa uma pasta que já tem <som>/*.mp3 (não clona o GitHub)
//   --so trompete   baixa só um instrumento da lista
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');

// pasta do instrumento em engines/  ->  sons do tonejs-instruments que ele usa
const PROJETOS = {
  trompete: ['trumpet'],
  flautadoce: ['flute'],
  violao: ['guitar-nylon', 'guitar-acoustic'],
  ukulele: ['guitar-nylon', 'guitar-acoustic'],
  violacaipira: ['guitar-nylon', 'guitar-acoustic'],
  // (os próximos instrumentos que ficarem sem a pasta samples entram aqui)
};
const BITRATE = '64k';
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const so = opt('--so');
const lista = Object.entries(PROJETOS).filter(([k]) => !so || k === so);
const sons = [...new Set(lista.flatMap(([, v]) => v))];

let src = opt('--src');
if (!src) {
  src = fs.mkdtempSync(path.join(os.tmpdir(), 'tonejs-instruments-'));
  console.log('Baixando amostras do GitHub:', sons.join(', '));
  const git = (a, cwd) => execFileSync('git', a, { cwd, stdio: 'inherit' });
  git(['clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/nbrosowsky/tonejs-instruments.git', src]);
  git(['sparse-checkout', 'set', ...sons.map(i => 'samples/' + i)], src);
  src = path.join(src, 'samples');
}
const NOTE = /^([A-G])(s?)(\d)\.(mp3|wav|ogg)$/i;
for (const [eng, nomes] of lista) {
  const out = path.join(__dirname, '..', 'engines', eng, 'samples');
  for (const inst of nomes) {
    const dir = path.join(src, inst);
    if (!fs.existsSync(dir)) { console.warn('Pasta não encontrada, pulando:', dir); continue; }
    const dst = path.join(out, inst);
    fs.rmSync(dst, { recursive: true, force: true });
    fs.mkdirSync(dst, { recursive: true });
    const urls = {};
    for (const f of fs.readdirSync(dir).sort()) {
      const m = f.match(NOTE); if (!m) continue;
      const nome = m[1].toUpperCase() + m[2].toLowerCase() + m[3];
      const chave = m[1].toUpperCase() + (m[2] ? '#' : '') + m[3];
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, f), '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', BITRATE, path.join(dst, nome + '.mp3')]);
      urls[chave] = nome + '.mp3';
    }
    if (!Object.keys(urls).length) throw new Error('Nenhuma amostra encontrada em ' + dir);
    fs.writeFileSync(path.join(dst, 'index.json'), JSON.stringify(urls, null, 1) + '\n');
    console.log(eng + '/' + inst + ':', Object.keys(urls).length, 'notas');
  }
  fs.writeFileSync(path.join(out, 'LICENCA.txt'),
    'Gravações: projeto tonejs-instruments (Nicholas Brosowsky),\n' +
    'licença Creative Commons Attribution 3.0 (CC-BY 3.0): https://github.com/nbrosowsky/tonejs-instruments\n' +
    'Os arquivos aqui foram convertidos para mono/MP3 (' + BITRATE + ') para o app ficar mais leve.\n');
}
