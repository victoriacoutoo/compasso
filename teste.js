// Uso: node teste.js
const D = require('./dados.js'), calcular = require('./motor.js');
let n = 0, falhas = 0;
const ok = (cond, msg) => { n++; if (!cond) { falhas++; console.log('FALHOU:', msg); } };
for (const p of D.perfis) p.meses.forEach((m,i) => {
  const r = calcular(m), id = p.nome+' '+m.mes;
  ok(r.v0 + r.aportes - r.recebido + r.ativo + r.cambio + r.taxas + r.custos + r.arred === r.v1, id+': ponte do saldo não fecha');
  // ganho/perda = patrimônio final - inicial - o que entrou + o que saiu para o bolso
  ok(r.resultado === r.v1 - r.v0 - r.aportes + r.recebido, id+': resultado');
  ok(Math.abs(r.arred) <= 3, id+': arredondamento acima de 3 centavos ('+r.arred+')');
  const q = m.linhas.reduce((s,l)=>s+l.cotas, m.cotasInicio);
  ok(Math.abs(q - m.cotasFim) < 1e-6, id+': cotas');
  if (i) { const a = p.meses[i-1]; ok(a.cotasFim===m.cotasInicio && calcular(a).v1===r.v0, id+': saldo não continua do mês anterior'); }
});
console.log(`${n-falhas}/${n} verificações passaram`);
const neg = D.perfis.map(p => p.nome+': '+p.meses.filter(m=>calcular(m).resultado<0).length+' meses negativos');
console.log(neg.join(' | '));
// Detalhamento das taxas por nome
let nt = 0, ft = 0;
for (const p of D.perfis) p.meses.forEach(m => { const d = calcular.detalharTaxas([m], calcular), r = calcular(m);
  nt++; if (!(d.adm+d.iof+d.spread === Math.abs(r.taxas+r.custos) && d.adm>=0 && d.iof>=0 && d.spread>=0)) { ft++; console.log('FALHOU taxas:', p.nome, m.mes); } });
console.log(`${nt-ft}/${nt} detalhamentos de taxas conferidos`); falhas += ft;
process.exit(falhas?1:0);
