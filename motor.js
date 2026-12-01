// Motor de cálculo. Tudo em centavos inteiros, para a soma fechar exatamente.
function calcular(m) {
  const c = x => Math.round(x*100);
  const v0 = c(m.cotasInicio*m.cotaInicio*m.cambioInicio);
  const vAtivo = c(m.cotasInicio*m.cotaFim*m.cambioInicio);
  const vCambio = c(m.cotasInicio*m.cotaFim*m.cambioFim);
  const v1 = c(m.cotasFim*m.cotaFim*m.cambioFim);
  const r = { v0, v1, ativo: vAtivo-v0, cambio: vCambio-vAtivo, aportes:0, resgates:0, taxas:0, custos:0, recebido:0 };
  for (const l of m.linhas) {
    const valor = c(l.cotas*m.cotaFim*m.cambioFim); // com sinal
    if (l.tipo==='taxa') r.taxas += valor;
    if (l.tipo==='aporte') { r.aportes += c(l.reais); r.custos -= c(l.reais)-valor; }
    if (l.tipo==='resgate') { r.resgates += valor; r.recebido += c(l.recebido); r.custos -= -valor-c(l.recebido); }
  }
  // a soma exibida na tela: início + entrou - saiu + ativo + câmbio + taxas e custos + arredondamento = fim
  r.arred = v1 - (v0 + r.aportes - r.recebido + r.ativo + r.cambio + r.taxas + r.custos);
  r.resultado = r.ativo + r.cambio + r.taxas + r.custos + r.arred; // ganhou ou perdeu
  return r;
}
// Taxas e custos pelo nome. O spread é o que sobra dos custos depois do IOF.
function detalharTaxas(meses, calc) {
  return meses.reduce((s,m) => {
    const r = calc(m), iof = Math.round(m.linhas.reduce((t,l)=>t+(l.iof||0),0)*100);
    s.adm += Math.abs(r.taxas); s.iof += iof; s.spread += Math.abs(r.custos) - iof; return s;
  }, {adm:0, iof:0, spread:0});
}
if (typeof module !== 'undefined') { module.exports = calcular; module.exports.detalharTaxas = detalharTaxas; }
