// Gera os extratos FICTÍCIOS (determinístico). Uso: node gerar-dados.js > dados.js
const meses = ['2025-12','2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11'];
// valor da cota (US$) e câmbio (R$ por US$) no fechamento; índice 0 = saldo anterior (nov/2025)
const cota  = [10.00,10.12,10.30,10.21,9.86,10.05,10.31,10.48,10.40,10.66,10.52,10.79,10.95];
const cambio= [5.40,5.47,5.38,5.31,5.44,5.29,5.18,5.25,5.39,5.33,5.46,5.31,5.22];
const regras = { iof: 0.011, spread: 0.015, taxaAdm: 0.001 };
const perfis = [
 { id:'ana', nome:'Ana', desc:'começando, aporta todo mês', inicial:420,
   mov: meses.map((m,i)=>({i, tipo:'aporte', reais: i===5?2500:800})) },
 { id:'roberto', nome:'Roberto', desc:'aposentado, faz resgates', inicial:18500,
   mov: [{i:2,tipo:'resgate',cotas:600},{i:5,tipo:'resgate',cotas:600},{i:8,tipo:'resgate',cotas:900},{i:11,tipo:'resgate',cotas:600}] },
 { id:'marina', nome:'Marina', desc:'aportou uma vez e acompanha', inicial:5200, mov: [] },
];
const r4 = x => Math.round(x*1e4)/1e4, r2 = x => Math.round(x*100)/100;
const saida = perfis.map(p => {
  let q = p.inicial;
  return { id:p.id, nome:p.nome, desc:p.desc, meses: meses.map((mes,i) => {
    const pr = cota[i+1], fx = cambio[i+1], abertura = q, linhas = [];
    const taxaCotas = r4(abertura*regras.taxaAdm);
    linhas.push({tipo:'taxa', cotas:-taxaCotas});
    q = r4(q - taxaCotas);
    for (const m of p.mov.filter(m=>m.i===i)) {
      if (m.tipo==='aporte') {
        const iof = r2(m.reais*regras.iof);
        const n = Math.floor((m.reais-iof)/(fx*(1+regras.spread))/pr*1e4)/1e4;
        linhas.push({tipo:'aporte', reais:m.reais, iof, cotas:n}); q = r4(q+n);
      } else {
        const bruto = r2(m.cotas*pr*fx), iof = r2(bruto*regras.iof), spread = r2(bruto*regras.spread);
        linhas.push({tipo:'resgate', cotas:-m.cotas, iof, spread, recebido:r2(bruto-iof-spread)}); q = r4(q-m.cotas);
      }
    }
    return { mes, cotasInicio:abertura, cotaInicio:cota[i], cambioInicio:cambio[i], cotaFim:pr, cambioFim:fx, linhas, cotasFim:q };
  })};
});
console.log('// DADOS FICTÍCIOS — gerado por gerar-dados.js');
console.log('const DADOS = ' + JSON.stringify({ficticio:true, regras, perfis:saida}) + ';');
console.log("if (typeof module !== 'undefined') module.exports = DADOS;");
