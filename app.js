const $ = id => document.getElementById(id);
const falado = c => { const v=Math.abs(Math.round(c)), re=Math.floor(v/100), ce=v%100;
  return [re?`${re} ${re===1?'real':'reais'}`:'', ce?`${ce} ${ce===1?'centavo':'centavos'}`:''].filter(Boolean).join(' e ') || 'zero reais'; };
const brl = c => (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const sinal = c => (c>0?'+':c<0?'−':'') + brl(Math.abs(c));
const num = (x,d=2) => x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const nomeMes = m => new Date(m+'-15T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const pct = (a,b) => num((a/b-1)*100,1).replace('-','−')+'%';

let pessoa = 0;
DADOS.perfis.forEach((p,i)=>{
  const b=document.createElement('button'); b.innerHTML=`${p.nome}<small>${p.desc}</small>`;
  b.onclick=()=>{pessoa=i; desenhar()}; $('perfil').append(b);
});
function abrir(id){
  document.querySelectorAll('[data-aba]').forEach(b=>{ b.setAttribute('aria-selected',b.dataset.aba===id); $(b.dataset.aba).hidden=b.dataset.aba!==id; });
}
document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>abrir(b.dataset.aba));
DADOS.perfis[0].meses.forEach((m,i)=>$('mes').add(new Option(nomeMes(m.mes),i)));
$('mes').value = 11;

// linhas do extrato com identificador, para ligar cada número à sua origem
function linhasExtrato(m){
  const L = [
    ['1','Saldo anterior de cotas',num(m.cotasInicio,4)],
    ['2','Valor da cota: anterior → atual',`US$ ${num(m.cotaInicio)} → US$ ${num(m.cotaFim)}`],
    ['3','Câmbio (R$ por US$): anterior → atual',`${num(m.cambioInicio)} → ${num(m.cambioFim)}`]];
  m.linhas.forEach(l=>{
    const id = String(L.length+1);
    if(l.tipo==='taxa') L.push([id,'Taxa de administração (em cotas)',num(l.cotas,4),l]);
    if(l.tipo==='aporte') L.push([id,`Aporte ${brl(l.reais*100)} (IOF ${brl(l.iof*100)} + spread de câmbio)`,'+'+num(l.cotas,4)+' cotas',l]);
    if(l.tipo==='resgate') L.push([id,`Resgate: IOF ${brl(l.iof*100)}, spread ${brl(l.spread*100)}, recebido ${brl(l.recebido*100)}`,num(l.cotas,4)+' cotas',l]);
  });
  L.push([String(L.length+1),'Saldo final de cotas',num(m.cotasFim,4)]);
  return L;
}

function desenhar(){
  [...$('perfil').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===pessoa));
  const p = DADOS.perfis[pessoa], i = +$('mes').value, m = p.meses[i], r = calcular(m);
  const L = linhasExtrato(m), ids = t => L.filter(l=>l[3]&&t.includes(l[3].tipo)).map(l=>l[0]);
  const ver = n => `<br><button class="ver" data-linhas="${n.join(',')}">Ver no extrato</button>`;
  const custos = r.taxas + r.custos;
  const usd = m.cotasFim*m.cotaFim;
  const verbo = r.resultado>=0 ? 'ganhou' : 'perdeu';

  $('resumo').innerHTML = `<div class="mut">Quanto você tem no fim de ${nomeMes(m.mes)}</div>
    <div class="big">${brl(r.v1)}</div>
    <div class="mut">US$ ${num(usd)} · ${num(m.cotasFim,4)} cotas · antes eram ${brl(r.v0)}</div>
    <div class="res" style="color:var(--${r.resultado>=0?'up':'down'})">${r.resultado>=0?'▲':'▼'} Seu investimento ${verbo} ${brl(Math.abs(r.resultado))} no mês</div>
    <div class="mut">Sem contar o que você colocou ou tirou.</div>`;

  const causas = [['o valor da cota',r.ativo],['o dólar',r.cambio],['as taxas e custos',custos]];
  const maior = causas.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];
  const mov = [r.aportes?`Você colocou ${brl(r.aportes)}.`:'', r.recebido?`Você tirou ${brl(r.recebido)} para a sua conta.`:''].join(' ').trim() || 'Você não colocou nem tirou dinheiro.';
  $('lina').innerHTML = `<p>${mov}</p>
    <p>A cota ${m.cotaFim>=m.cotaInicio?'subiu':'caiu'} ${pct(m.cotaFim,m.cotaInicio).replace('−','')} em dólar, e o dólar ${m.cambioFim>=m.cambioInicio?'subiu':'caiu'} ${pct(m.cambioFim,m.cambioInicio).replace('−','')} em reais.</p>
    <p>Por isso o investimento <b>${verbo} ${brl(Math.abs(r.resultado))}</b>; o que mais pesou foi <b>${maior[0]}</b> (${sinal(maior[1])}).</p>`;

  const passos = [
    {nome:'Você colocou',v:r.aportes, origem:`Soma do dinheiro que você colocou no mês.${ver(ids(['aporte']))}`},
    {nome:'Você tirou',v:-r.recebido, origem:`Dinheiro que caiu na sua conta.${ver(ids(['resgate']))}`},
    {nome:'Valor da cota',v:r.ativo, origem:`Cotas anteriores × mudança no valor da cota × câmbio anterior.<br><code>${num(m.cotasInicio,4)} × (${num(m.cotaFim)} − ${num(m.cotaInicio)}) × ${num(m.cambioInicio)}</code>${ver(['1','2','3'])}`},
    {nome:'Dólar',v:r.cambio, origem:`Cotas anteriores × valor atual da cota × mudança no câmbio.<br><code>${num(m.cotasInicio,4)} × ${num(m.cotaFim)} × (${num(m.cambioFim)} − ${num(m.cambioInicio)})</code>${ver(['1','2','3'])}`},
    {nome:'Taxas e custos',v:custos, origem:`Taxa de administração: ${sinal(r.taxas)}.<br>IOF e spread de câmbio${r.custos?'':' (não houve)'}: ${sinal(r.custos)}.${ver(ids(['taxa','aporte','resgate']))}`},
    {nome:'Arredondamento',v:r.arred, origem:'Diferença de centavos por arredondar cada parcela separadamente.'},
  ].filter(s=>s.v!==0);
  // modo simples: a mesma conta, em frases
  const frase = {'Você colocou':'Você colocou dinheiro','Você tirou':'Você tirou dinheiro',
    'Valor da cota':r.ativo>0?'A cota subiu':'A cota caiu','Dólar':r.cambio>0?'O dólar subiu':'O dólar caiu',
    'Taxas e custos':'Você pagou taxas e custos','Arredondamento':'Ajuste de centavos'};
  const passo = (cls,texto,valor) => `<div class="passo ${cls}"><span>${texto}</span><b>${valor}</b></div>`;
  $('simples').innerHTML = passo('total','Você tinha',brl(r.v0))
    + passos.map(s=>passo(s.v>0?'sobe':'desce',frase[s.nome],`${s.v>0?'somou':'tirou'} ${brl(Math.abs(s.v))}`)).join('')
    + passo('total','Agora você tem',brl(r.v1));

  // detalhado: conta passo a passo, com o saldo depois de cada mudança
  let acc = r.v0;
  const forcas = [['Valor da cota',r.ativo],['Dólar',r.cambio],['Taxas e custos',custos],['Ajuste de centavos',r.arred]].filter(f=>f[1]);
  const lado = s => forcas.filter(f=>Math.sign(f[1])===s);
  const soma_ = s => lado(s).reduce((t,f)=>t+Math.abs(f[1]),0), maxl = Math.max(soma_(1),soma_(-1));
  const corda = (s,titulo,cor) => `<div class="lado"><div class="gt"><span>${titulo}</span><b style="color:var(--${cor})">${brl(soma_(s))}</b></div>
    <div class="corda">${lado(s).map(f=>`<i style="width:${Math.abs(f[1])/maxl*100}%;background:var(--${cor})" title="${f[0]}: ${sinal(f[1])}">${Math.abs(f[1])/maxl>.3?f[0]:''}</i>`).join('')}</div>
    <div class="fichas">${lado(s).map(f=>`<span>${f[0]} <b>${brl(Math.abs(f[1]))}</b></span>`).join('')||'<span>nada</span>'}</div></div>`;
  $('grafico').innerHTML = `<h3>Cabo de guerra do mês</h3>${corda(1,'▲ Puxou para cima','up')}${corda(-1,'▼ Puxou para baixo','down')}
    <div class="placar">${r.resultado>=0?'A força para cima venceu':'A força para baixo venceu'} por <b>${brl(Math.abs(r.resultado))}</b>. Foi isso que o investimento ${verbo}.</div>
    ${r.aportes||r.recebido?`<p class="mut">Dinheiro que você colocou ou tirou não entra na disputa: muda o saldo, mas não é ganho nem perda.</p>`:''}`;
  $('ponte').innerHTML = `<div class="conta cab"><span>O que aconteceu</span><span>Mudança</span><span>Saldo</span></div>
    <div class="conta"><span>Saldo no começo do mês</span><span></span><span>${brl(r.v0)}</span></div>`
    + passos.map((s,k)=>{ acc+=s.v; return `<button class="conta" data-k="${k}" aria-expanded="false"><span>${s.nome} <small>ver a conta ▾</small></span><span style="color:var(--${s.v>0?'up':'down'})">${sinal(s.v)}</span><span>${brl(acc)}</span></button><div class="origem" id="o${k}" hidden>${s.origem}</div>`}).join('')
    + `<div class="conta fim"><span>Saldo no fim do mês</span><span>${sinal(r.v1-r.v0)}</span><span>${brl(r.v1)}</span></div>`;
  $('ponte').querySelectorAll('[data-k]').forEach(bt=>bt.onclick=()=>{
    const o=$('o'+bt.dataset.k); o.hidden=!o.hidden; bt.setAttribute('aria-expanded',!o.hidden);
  });
  $('ponte').querySelectorAll('.ver').forEach(bt=>bt.onclick=()=>{
    abrir('extratoaba'); const n=bt.dataset.linhas.split(',');
    document.querySelectorAll('#extrato tr[data-n]').forEach(tr=>tr.classList.toggle('marcada',n.includes(tr.dataset.n)));
    document.querySelector('#extrato .marcada')?.scrollIntoView({block:'center'});
  });
  const soma = r.v0 + passos.reduce((s,x)=>s+x.v,0);
  $('confere').textContent = soma===r.v1 ? `✓ Conta conferida: ${brl(r.v0)} somado às mudanças dá exatamente ${brl(r.v1)}.` : '⚠ A soma não fecha. Não use este resumo.';

  const grupo = (titulo,linhas) => `<tr class="grupo"><th colspan="2">${titulo}</th></tr>`+linhas.map(l=>`<tr data-n="${l[0]}"><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('');
  $('extrato').innerHTML = `<p class="mut"><b>${p.nome}</b> (pessoa fictícia) · Fundo Global Exemplo · ${nomeMes(m.mes)}</p><table>`
    + grupo('Preços do mês',L.slice(1,3)) + grupo('Suas cotas',[L[0],...L.slice(3,-1),L[L.length-1]]) + '</table>';
  $('ano').innerHTML = '<table><tr><th>Mês</th><th>Saldo</th><th>Ganhou/perdeu</th></tr>'+p.meses.map(m=>{const r=calcular(m);return `<tr><td>${nomeMes(m.mes)}</td><td>${brl(r.v1)}</td><td>${r.resultado>=0?'▲':'▼'} ${sinal(r.resultado)}</td></tr>`}).join('')+'</table>';
  const rs = p.meses.map(m=>calcular(m).resultado), topo = Math.max(...rs.map(Math.abs));
  $('barras').innerHTML = rs.map((v,k)=>{const mm=new Date(p.meses[k].mes+'-15T12:00').toLocaleDateString('pt-BR',{month:'short'}).replace('.','');
    const barra=`<i style="height:${Math.abs(v)/topo*100}%"></i>`;
    return `<button data-m="${k}" aria-pressed="${k===i}" aria-label="${nomeMes(p.meses[k].mes)}: ${sinal(v)}" title="${nomeMes(p.meses[k].mes)}: ${sinal(v)}"><span class="p">${v>0?barra:''}</span><span class="n">${v<0?barra:''}</span><span>${mm}</span></button>`}).join('');
  $('barras').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('mes').value=b.dataset.m; desenhar(); abrir('inicio')});
  const somaL = f => m.linhas.reduce((s,l)=>s+(f(l)||0),0);
  const iof = Math.round(somaL(l=>l.iof)*100), taxa = Math.abs(r.taxas);
  const spreadResgate = Math.round(somaL(l=>l.spread)*100);
  const T = [
    ['Cota','É um pedaço do fundo. O que você tem é uma quantidade de cotas, e cada uma tem um valor que pode subir ou cair.',`${num(m.cotasFim,4)} cotas × US$ ${num(m.cotaFim)} = US$ ${num(usd)}.`],
    ['Câmbio (dólar)','É quantos reais vale um dólar. Seu investimento está em dólar, então em reais ele muda mesmo que a cota fique parada.',`O câmbio foi de R$ ${num(m.cambioInicio)} para R$ ${num(m.cambioFim)}. Efeito: ${sinal(r.cambio)}.`],
    ['Patrimônio','É quanto vale hoje tudo o que você tem neste investimento.',`${brl(r.v1)}.`],
    ['Aporte','É o dinheiro novo que você coloca. Aumenta o saldo, mas não é lucro.',r.aportes?`Neste mês você colocou ${brl(r.aportes)}.`:'Não houve aporte neste mês.'],
    ['Resgate','É o dinheiro que você tira. Diminui o saldo, mas não é prejuízo.',r.recebido?`Neste mês caíram ${brl(r.recebido)} na sua conta, já sem os custos.`:'Não houve resgate neste mês.'],
    ['Taxa de administração','Paga o serviço de cuidar do investimento. Neste exemplo, é cobrada em cotas: você fica com um pouco menos delas.',`${brl(taxa)} neste mês (regra fictícia: ${num(DADOS.regras.taxaAdm*100,1)}% das cotas ao mês).`],
    ['IOF','Sigla de Imposto sobre Operações Financeiras, um imposto federal. Aqui aparece quando há aporte ou resgate. A alíquota usada é fictícia.',iof?`${brl(iof)} neste mês.`:'Não houve cobrança neste mês.'],
    ['Spread de câmbio','É a diferença entre a cotação de referência e a cotação usada na sua troca de moeda.',r.aportes?`No aporte, o dólar foi trocado ${num(DADOS.regras.spread*100,1)}% acima da referência.`:spreadResgate?`${brl(spreadResgate)} no resgate.`:'Não houve troca de moeda neste mês.'],
    ['Ganhou ou perdeu','É o resultado do investimento: a mudança no saldo, tirando o dinheiro que você colocou ou retirou.',`O saldo mudou ${sinal(r.v1-r.v0)}. Tirando aportes e resgates, o investimento ${verbo} ${brl(Math.abs(r.resultado))}.`]];
  const abertos = [...$('termos').querySelectorAll('details')].map(d=>d.open);
  $('termos').innerHTML = T.map(([nome,def,ex],k)=>`<details ${abertos[k]?'open':''}><summary>${nome}</summary><p>${def}</p><p class="ex"><b>No seu mês:</b> ${ex}</p></details>`).join('');
  pararVoz(); montarPerguntas(p);
  const ano = p.meses.map(calcular), tot = f => ano.reduce((s,x)=>s+f(x),0);
  const tab = ls => '<table>'+ls.map(l=>`<tr><td>${l[0]}</td><td>${l[1]}</td></tr>`).join('')+'</table>';
  $('relatorio').innerHTML = `<h3>Compasso · Relatório de ${nomeMes(m.mes)}</h3>
    <p class="mut">${p.nome} (pessoa fictícia) · Fundo Global Exemplo · Dados FICTÍCIOS · Não é recomendação de investimento</p>
    <h4>Resumo da Lina</h4>${$('lina').innerHTML}
    <h4>O mês</h4>${tab([['Saldo no começo',brl(r.v0)],...passos.map(s=>[s.nome,sinal(s.v)]),['Saldo no fim',brl(r.v1)],['Em dólar','US$ '+num(usd)],['Cotas',num(m.cotasFim,4)],['Resultado do investimento',sinal(r.resultado)]])}
    <h4>Os 12 meses (dez/2025 a nov/2026)</h4>${tab([['Resultado do investimento',sinal(tot(x=>x.resultado))],['Efeito do valor da cota',sinal(tot(x=>x.ativo))],['Efeito do dólar',sinal(tot(x=>x.cambio))],['Taxas e custos',sinal(tot(x=>x.taxas+x.custos))],['Você colocou',brl(tot(x=>x.aportes))],['Você recebeu de resgates',brl(tot(x=>x.recebido))]])}
    <h4>Minhas dúvidas</h4><p>${'<span class="pauta"></span>'.repeat(3)}</p>`;
  iniciarTeste(r, maior[0]);
}

document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-modo]').forEach(o=>{ o.setAttribute('aria-pressed',o===b); $(o.dataset.modo).hidden=o!==b; });
});

// Respostas calculadas a partir dos extratos, sempre com a origem
function montarPerguntas(p){
  const A = p.meses.map(m=>({m, r:calcular(m)}));
  const total = f => A.reduce((s,a)=>s+f(a.r),0);
  const nm = a => nomeMes(a.m.mes);
  const origem = (f,fonte) => `<details><summary>De onde veio</summary><p class="mut">${fonte}</p><table>${A.map(a=>`<tr><td>${nm(a)}</td><td>${sinal(f(a.r))}</td></tr>`).join('')}</table></details>`;
  const res = r=>r.resultado, custo = r=>r.taxas+r.custos, dol = r=>r.cambio;
  const ordem = A.slice().sort((a,b)=>a.r.resultado-b.r.resultado), pior = ordem[0], melhor = ordem[ordem.length-1];
  const Q = [
    ['Ganhei ou perdi no ano?', `Nos 12 meses, o investimento ${total(res)>=0?'ganhou':'perdeu'} <b>${brl(Math.abs(total(res)))}</b>, sem contar aportes e resgates.`, origem(res,'Resultado de cada extrato mensal.')],
    ['Quais taxas e custos paguei?', `No ano, foram <b>${brl(Math.abs(total(custo)))}</b>:${listaTaxas(detalharTaxas(p.meses, calcular))}`, origem(custo,'Linhas de taxa, aporte e resgate de cada extrato.')],
    ['Quanto o dólar pesou?', `A variação do dólar ${total(dol)>=0?'somou':'tirou'} <b>${brl(Math.abs(total(dol)))}</b> no ano.`, origem(dol,'Cotas, valor da cota e câmbio de cada extrato.')],
    ['Quanto coloquei e tirei?', `Você colocou <b>${brl(total(r=>r.aportes))}</b> e recebeu <b>${brl(total(r=>r.recebido))}</b> de resgates.`, origem(r=>r.aportes-r.recebido,'Linhas de aporte e resgate. A tabela mostra o que entrou menos o que saiu.')],
    ['Qual foi o melhor e o pior mês?', `Melhor: <b>${nm(melhor)}</b> (${sinal(melhor.r.resultado)}). Pior: <b>${nm(pior)}</b> (${sinal(pior.r.resultado)}).`, origem(res,'Resultado de cada extrato mensal.')]];
  $('resposta').innerHTML=''; $('perguntas').innerHTML='';
  Q.forEach(([perg,resp,fonte])=>{ const b=document.createElement('button'); b.textContent=perg; b.onclick=()=>$('resposta').innerHTML=`<p>${resp}</p>${fonte}`; $('perguntas').append(b); });
}

const NOMES = {adm:'Taxa de administração', iof:'IOF', spread:'Spread de câmbio'};
const listaTaxas = d => '<table>'+Object.keys(NOMES).map(k=>`<tr><td>${NOMES[k]}</td><td>${d[k]?brl(d[k]):'não houve'}</td></tr>`).join('')+'</table>';
// Tamanho da letra
let grande = false;
try { grande = localStorage.getItem('letra')==='1'; } catch(e) {}
function letra(){ document.documentElement.style.fontSize = grande?'125%':''; $('amais').setAttribute('aria-pressed',grande); $('amais').textContent = grande?'A− Letra normal':'A+ Aumentar letra'; }
$('amais').onclick = () => { grande=!grande; letra(); try { localStorage.setItem('letra',grande?'1':'0'); } catch(e) {} };
letra();

// Leitura em voz alta: uma frase por vez, com pausa entre elas
const voz = window.speechSynthesis;
let lendo = 0, espera;
function pararVoz(){ lendo=0; clearTimeout(espera); if(voz) voz.cancel(); $('ouvir').textContent='🔊 Ouvir a Lina'; }
function frasesFaladas(){
  const m = DADOS.perfis[pessoa].meses[+$('mes').value], r = calcular(m), custos = r.taxas+r.custos;
  const efeito = (nome,v) => v ? `${nome}, e isso ${v>0?'somou':'tirou'} ${falado(v)}.` : '';
  return [`Resumo de ${nomeMes(m.mes)}.`,
    `No fim do mês, você tem ${falado(r.v1)}.`,
    `No começo, eram ${falado(r.v0)}.`,
    r.aportes?`Você colocou ${falado(r.aportes)}.`:'',
    r.recebido?`Você tirou ${falado(r.recebido)}.`:'',
    efeito(r.ativo>0?'A cota subiu':'A cota caiu', r.ativo),
    efeito(r.cambio>0?'O dólar subiu':'O dólar caiu', r.cambio),
    custos?`Você pagou, em taxas e custos, ${falado(custos)}.`:'',
    `Resumindo: o seu investimento ${r.resultado>=0?'ganhou':'perdeu'} ${falado(r.resultado)} neste mês.`].filter(Boolean);
}
if(!voz) $('ouvir').hidden = true;
$('ouvir').onclick = () => {
  if(lendo) return pararVoz();
  const frases = frasesFaladas(), esta = lendo = Date.now();
  const vozes = voz.getVoices().filter(v=>/^pt[-_]BR/i.test(v.lang));
  const nota = v => [/natural|neural/i,/premium/i,/enhanced|aprimorad|melhorad/i,/google|online/i,/francisca|luciana|thalita/i].reduce((s,re,k)=>s+(re.test(v.name)?10-k:0),0);
  const melhor = vozes.sort((a,b)=>nota(b)-nota(a))[0];
  const ler = i => {
    if(lendo!==esta) return;
    if(i===frases.length) return pararVoz();
    const f = new SpeechSynthesisUtterance(frases[i]);
    f.lang='pt-BR'; if(melhor) f.voice=melhor; f.rate=.88;
    f.onend = () => espera = setTimeout(()=>ler(i+1), 700);
    voz.speak(f);
  };
  $('ouvir').textContent='⏹ Parar'; ler(0);
};
$('imprimir').onclick = () => window.print();
$('copiar').onclick = () => navigator.clipboard.writeText($('relatorio').innerText)
  .then(()=>$('copiar').textContent='Copiado ✓', ()=>$('copiar').textContent='Não foi possível copiar');

// Teste de compreensão cronometrado (nada é enviado nem salvo)
function iniciarTeste(r, maiorCausa){
  const T = $('teste');
  T.innerHTML = '<p class="mut">Para uma pessoa de fora testar: escolha o investidor e o mês, entregue o celular e peça para ela olhar a Visão geral. Depois ela volta aqui, toca em Começar e responde 3 perguntas de memória.</p><button id="go">Começar</button>';
  $('go').onclick = () => {
    const t0 = Date.now(); let acertos = 0, q = 0;
    const embaralhar = a => a.sort(()=>Math.random()-.5);
    const Q = [
      ['Quanto você tem agora?', embaralhar([brl(r.v1),brl(r.v0),brl(Math.abs(r.resultado))]), brl(r.v1)],
      ['No mês, o investimento ganhou ou perdeu?', ['Ganhou','Perdeu'], r.resultado>=0?'Ganhou':'Perdeu'],
      ['O que mais pesou nesse resultado?', ['o valor da cota','o dólar','as taxas e custos'], maiorCausa]];
    const prox = () => {
      if(q===Q.length){ T.innerHTML = `<p><b>${acertos} de 3 certas em ${Math.round((Date.now()-t0)/1000)} segundos.</b></p><p class="mut">Anote esse resultado como evidência de teste.</p><button id="again">Repetir</button>`; $('again').onclick=()=>iniciarTeste(r,maiorCausa); return; }
      const [perg,opcoes,certa] = Q[q];
      T.innerHTML = `<p>${q+1}. ${perg}</p><div class="opc">${opcoes.map(o=>`<button>${o}</button>`).join('')}</div>`;
      T.querySelectorAll('button').forEach(b=>b.onclick=()=>{ if(b.textContent===certa) acertos++; q++; prox(); });
    };
    prox();
  };
}
$('mes').onchange = desenhar;
desenhar();
