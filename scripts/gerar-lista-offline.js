// Gera offline-list.json: todos os arquivos que o botão "Baixar tudo para usar offline" guarda no aparelho.
// Uso: node scripts/gerar-lista-offline.js   (o workflow "Baixar sons" já roda isto sozinho)
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const fora = new Set(['.git', '.github', 'scripts', 'node_modules']);
const lista = [];
(function andar(d) {
  for (const n of fs.readdirSync(d).sort()) {
    if (fora.has(n)) continue;
    const p = path.join(d, n), rel = path.relative(raiz, p).split(path.sep).join('/');
    if (fs.statSync(p).isDirectory()) { andar(p); continue; }
    if (/\.(zip|md|txt)$/i.test(n) && n !== 'LICENCA.txt') continue;
    if (n === 'offline-list.json' || n === 'sw.js') continue;
    lista.push(rel);
  }
})(raiz);
fs.writeFileSync(path.join(raiz, 'offline-list.json'), JSON.stringify(lista, null, 0) + '\n');
console.log('offline-list.json:', lista.length, 'arquivos');
