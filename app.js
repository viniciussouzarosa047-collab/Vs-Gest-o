import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, memoryLocalCache, collection, doc, setDoc, deleteDoc, onSnapshot, getDocsFromServer } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';

{
/* ---------- utilitários ---------- */
const $ = s => document.querySelector(s);
const app = $('#app'), sheet = $('#sheet');
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = n => BRL.format(+n || 0);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoje = () => ymd(new Date());
const mesAtual = () => hoje().slice(0, 7);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtD = s => { if (!s) return ''; const d = parseD(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fmtC = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '';
const nomeMes = m => { const [y, mm] = m.split('-'); return `${MESES[+mm - 1]} ${y}`; };
const addMes = (m, k) => { const [y, mm] = m.split('-').map(Number); const d = new Date(y, mm - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const addDias = (s, k) => { const d = parseD(s); d.setDate(d.getDate() + k); return ymd(d); };
const num = s => { s = String(s ?? '').trim().replace(/[R$\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return Math.round((parseFloat(s) || 0) * 100) / 100; };
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const digits = s => String(s ?? '').replace(/\D/g, '');
const iniciais = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const LS = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } }, del(k) { try { localStorage.removeItem(k); } catch { } } };

const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  inicio: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  agenda: svg('<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'),
  clientes: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>'),
  fin: svg('<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v6M18 9v6"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  zap: svg('<path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.5-4.3a8.5 8.5 0 1 1 15.5-4.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .8a3.6 3.6 0 0 1-2.1-2.1l.8-1-1-2z"/>'),
  insta: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>'),
  cam: svg('<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  money: svg('<path d="M12 2.5v19M17 6.5H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6.5"/>')
};
const TIPOS = { gravacao: ['Gravação', 'var(--rec)'], edicao: ['Edição', 'var(--purple)'], arte: ['Arte / post', 'var(--orange)'], entrega: ['Entrega', 'var(--ok)'], reuniao: ['Reunião', 'var(--blue)'], outro: ['Outro', 'var(--mute)'] };
const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Boleto'];
const PRESETS = [
  ['Chá revelação · Reels completo', 300], ['Chá revelação · Reels + drone', 400],
  ['1 aninho · Vídeo Reels', 350], ['1 aninho · Reels + drone', 400], ['1 aninho · Pacote completo', 500]
];

/* ---------- estado ---------- */
const S = { user: null, clientes: [], agenda: [], lanc: [], cfg: {}, tab: LS.get('vs_tab') || 'inicio', mes: mesAtual(), modo: 'prox', busca: '', erro: '', pronto: false };
let auth, db, unsubs = [], timer;

const cli = id => S.clientes.find(c => c.id === id);
const nomeCli = id => (cli(id) || {}).nome || '';
const atrasado = l => !l.pago && l.venc && l.venc < hoje();

function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

/* ---------- configuração do Firebase ---------- */
function lerConfig() {
  const c = window.APP_CONFIG && window.APP_CONFIG.firebase;
  if (c && c.apiKey) return c;
  try { const j = JSON.parse(LS.get('vs_fb') || 'null'); if (j && j.apiKey) return j; } catch { }
  return null;
}
function extrair(t) {
  const o = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
    const m = t.match(new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']'));
    if (m) o[k] = m[1].trim();
  }
  return o.apiKey && o.projectId && o.appId ? o : null;
}

function telaSetup(msg) {
  app.innerHTML = `<div class="tela">
    <img class="logo" src="icon-192.png" alt="">
    <h1>Conectar o app</h1>
    <p>Cole aqui o bloco <b>firebaseConfig</b> do seu projeto no Firebase. Isso só é feito uma vez em cada iPhone.</p>
    <ol><li>No Firebase, abra Configurações do projeto.</li><li>Em “Seus apps”, toque no app da Web.</li><li>Copie o bloco que começa com <b>const firebaseConfig</b>.</li></ol>
    ${msg ? `<p class="atr"><b>${h(msg)}</b></p>` : ''}
    <form id="fsetup">
      <label class="campo"><span>Configuração</span><textarea name="cfg" rows="7" placeholder='apiKey: "AIza...", authDomain: "...", projectId: "...", appId: "..."' required></textarea></label>
      <button class="btn">Conectar</button>
    </form>
  </div>`;
  $('#fsetup').addEventListener('submit', e => {
    e.preventDefault();
    const c = extrair(new FormData(e.target).get('cfg') || '');
    if (!c) { telaSetup('Não encontrei apiKey, projectId e appId nesse texto. Copie o bloco inteiro.'); return; }
    LS.set('vs_fb', JSON.stringify(c)); location.reload();
  });
}

function telaLogin(msg) {
  app.innerHTML = `<div class="tela">
    <img class="logo" src="icon-192.png" alt="">
    <span class="marca"><i class="rec"></i>Vinicius Souza · Videomaker Mobile</span>
    <h1>Entrar</h1>
    <p>Use o login da empresa. Quem entrar com ele vê as mesmas informações, em tempo real.</p>
    ${msg ? `<p class="atr"><b>${h(msg)}</b></p>` : ''}
    <form id="flogin">
      <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" inputmode="email" required value="${h(LS.get('vs_email') || '')}"></label>
      <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="btn" id="bentrar">Entrar</button>
    </form>
    <button class="mini" id="besq" style="margin-top:12px">Esqueci a senha</button>
  </div>`;
  $('#flogin').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target), email = String(f.get('email')).trim();
    LS.set('vs_email', email); $('#bentrar').textContent = 'Entrando…';
    try { await signInWithEmailAndPassword(auth, email, String(f.get('senha'))); }
    catch (err) {
      const c = err && err.code || '';
      telaLogin(c.includes('network') ? 'Sem internet. Conecte para entrar pela primeira vez.' : c.includes('too-many') ? 'Muitas tentativas. Espere um pouco.' : 'E-mail ou senha incorretos.');
    }
  });
  $('#besq').addEventListener('click', async () => {
    const email = String(new FormData($('#flogin')).get('email') || '').trim();
    if (!email) { toast('Digite o e-mail primeiro'); return; }
    try { await sendPasswordResetEmail(auth, email); toast('Enviamos um link para ' + email); } catch { toast('Não consegui enviar. Confira o e-mail.'); }
  });
}

function iniciar(c) {
  try {
    const fb = initializeApp(c);
    auth = getAuth(fb);
    try { db = initializeFirestore(fb, { localCache: persistentLocalCache(), experimentalForceLongPolling: true }); }
    catch { db = initializeFirestore(fb, { localCache: memoryLocalCache(), experimentalForceLongPolling: true }); }
  } catch { LS.del('vs_fb'); telaSetup('Essa configuração não funcionou. Cole de novo.'); return; }
  onAuthStateChanged(auth, u => {
    unsubs.forEach(f => f()); unsubs = [];
    S.user = u;
    if (u) { assinar(); render(); } else telaLogin();
  });
}

const COLS = { clientes: 'clientes', agenda: 'agenda', lancamentos: 'lanc' };
function msgErro(e) {
  const c = (e && e.code) || '';
  if (c.includes('permission-denied')) return 'Sem permissão no banco: as regras do Firestore não foram publicadas ou o e-mail nelas está diferente do login. (permission-denied)';
  if (c.includes('not-found') || c.includes('failed-precondition')) return 'O banco de dados não foi encontrado. Confira se o Firestore foi criado com o ID (default). (' + c + ')';
  if (c.includes('unavailable')) return 'Sem conexão com o banco agora. O que você salvar fica no aparelho e sincroniza quando a internet voltar. (unavailable)';
  if (c.includes('unauthenticated')) return 'Sua sessão expirou. Saia e entre de novo. (unauthenticated)';
  return 'Não consegui falar com o banco. Código: ' + (c || (e && e.message) || 'desconhecido');
}
async function checarServidor() {
  if (!S.user) return;
  try {
    const snaps = await Promise.all(Object.keys(COLS).map(c => getDocsFromServer(collection(db, c))));
    Object.values(COLS).forEach((key, i) => { S[key] = snaps[i].docs.map(d => ({ ...d.data(), id: d.id })); });
    S.pronto = true; S.erro = ''; clearTimeout(timer);
  } catch (e) { S.erro = msgErro(e); }
  render();
}
let poll;
function assinar() {
  S.pronto = false; S.erro = '';
  clearTimeout(timer); clearInterval(poll);
  timer = setTimeout(() => { if (!S.pronto) checarServidor(); }, 6000);
  for (const [col, key] of Object.entries(COLS)) {
    unsubs.push(onSnapshot(collection(db, col), snap => {
      S[key] = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      if (!snap.metadata.fromCache) { S.pronto = true; clearTimeout(timer); S.erro = ''; }
      render();
    }, err => { clearTimeout(timer); S.erro = msgErro(err); render(); }));
  }
  unsubs.push(onSnapshot(doc(db, 'config', 'empresa'), d => { S.cfg = d.exists() ? d.data() : {}; }, () => { }));
  checarServidor();
  poll = setInterval(() => { if (document.visibilityState === 'visible') checarServidor(); }, 30000);
  unsubs.push(() => clearInterval(poll));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.user && db) checarServidor(); });

function salvar(col, id, data) {
  data.atualizadoEm = Date.now();
  setDoc(doc(db, col, id), data).then(() => { if (!S.pronto) checarServidor(); }).catch(e => { S.erro = msgErro(e); render(); toast('Não salvou: ' + ((e && e.code) || 'erro')); });
}
function excluir(col, id) {
  deleteDoc(doc(db, col, id)).catch(() => toast('Não consegui excluir'));
}

/* ---------- telas principais ---------- */
const TIT = { inicio: 'Início', agenda: 'Agenda', clientes: 'Clientes', fin: 'Faturamento' };

function render() {
  if (!S.user) return;
  const ae = document.activeElement, foco = ae && app.contains(ae) ? ae.id : '', pos = ae && ae.selectionStart;
  const view = VIEWS[S.tab] || VIEWS.inicio;
  app.innerHTML = `<header class="top"><div><span class="marca"><i class="rec"></i>Vinicius Souza</span><h1>${TIT[S.tab]}</h1></div>
    <button class="ic" data-a="ajustes" aria-label="Ajustes">${ICON.gear}</button></header>
    ${S.erro ? `<p class="erro">${h(S.erro)}</p>` : ''}
    <main>${view()}</main>
    <nav class="tabs">${Object.keys(TIT).map(t => `<button data-tab="${t}" class="${S.tab === t ? 'on' : ''}" aria-label="${TIT[t]}">${ICON[t]}<span>${TIT[t]}</span></button>`).join('')}</nav>
    <button class="fab" data-a="novo" aria-label="Adicionar">+</button>`;
  if (foco) { const el = document.getElementById(foco); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { } } }
}

function idsCobranca(e) { const c = e.cobrancas || {}; return { ent: c.ent || `ev-${e.id}-ent`, sal: c.sal || `ev-${e.id}-sal` }; }
function statusEvento(e) {
  const ids = idsCobranca(e), sal = S.lanc.find(l => l.id === ids.sal), ent = S.lanc.find(l => l.id === ids.ent);
  if (!sal || sal.pago) return ['Quitado', 'ok'];
  if (ent && ent.pago) return ['Falta ' + money(sal.valor), atrasado(sal) ? 'atr' : 'warn'];
  return [atrasado(sal) ? 'Atrasado' : 'A receber', atrasado(sal) ? 'atr' : 'warn'];
}
function sincronizarCobranca(eid, e) {
  const ev = { ...e, id: eid }, ids = idsCobranca(ev);
  const oldE = S.lanc.find(l => l.id === ids.ent), oldS = S.lanc.find(l => l.id === ids.sal);
  const total = +e.valorTotal || 0, ent = total > 0 ? Math.min(+e.entrada || 0, total) : 0;
  const cobr = { ...(e.cobrancas || {}) };
  if (!(total > 0)) {
    if (oldE && !oldE.pago) excluir('lancamentos', ids.ent);
    if (oldS && !oldS.pago) excluir('lancamentos', ids.sal);
    return cobr;
  }
  if (ent > 0) {
    let idE = ids.ent, prev = oldE;
    if (!prev) {
      const solto = S.lanc.find(l => !l.eventoId && l.clienteId && l.clienteId === e.clienteId && /entrada|sinal/i.test(l.desc || '') && Math.abs((+l.valor || 0) - ent) < 0.01);
      if (solto) { idE = solto.id; prev = solto; }
    }
    cobr.ent = idE;
    const pago = !!e.entradaPaga;
    salvar('lancamentos', idE, { desc: (prev && prev.desc) || `Entrada · ${e.titulo}`, clienteId: e.clienteId, valor: ent, venc: e.entradaData || hoje(), pago, pagoEm: pago ? ((prev && prev.pagoEm) || e.entradaData || hoje()) : '', forma: (prev && prev.forma) || 'Pix', obs: (prev && prev.obs) || '', eventoId: eid });
  } else if (oldE && !oldE.pago) { excluir('lancamentos', ids.ent); delete cobr.ent; }
  const saldo = Math.round((total - ent) * 100) / 100;
  if (saldo > 0) {
    cobr.sal = ids.sal;
    salvar('lancamentos', ids.sal, { desc: ent > 0 ? `Restante · ${e.titulo}` : e.titulo, clienteId: e.clienteId, valor: saldo, venc: e.data, pago: !!(oldS && oldS.pago), pagoEm: (oldS && oldS.pagoEm) || '', forma: (oldS && oldS.forma) || 'Pix', obs: (oldS && oldS.obs) || '', eventoId: eid });
  } else if (oldS && !oldS.pago) excluir('lancamentos', ids.sal);
  return cobr;
}

function itemEvento(e) {
  const t = TIPOS[e.tipo] || TIPOS.outro, c = nomeCli(e.clienteId);
  return `<div class="item ${e.feito ? 'feito' : ''}">
    <button class="chk ${e.feito ? 'on' : ''}" data-a="feito" data-id="${h(e.id)}" aria-label="Marcar como feito">${ICON.check}</button>
    <button class="tx" data-a="evento" data-id="${h(e.id)}" style="text-align:left;display:flex;gap:12px;align-items:center">
      <span class="hora">${e.hora ? h(e.hora) : '<small>dia todo</small>'}</span>
      <span class="tx"><span class="t">${h(e.titulo)}</span><span class="s"><span class="dot" style="background:${t[1]}"></span> ${t[0]}${c ? ' · ' + h(c) : ''}${e.local ? ' · ' + h(e.local) : ''}</span></span>
      ${+e.valorTotal > 0 ? (() => { const st = statusEvento(e); return `<span class="v">${money(e.valorTotal)}<small class="${st[1]}">${st[0]}</small></span>`; })() : ''}
    </button></div>`;
}

function itemLanc(l, mostrarData = true) {
  const at = atrasado(l), st = l.pago ? ['Pago', 'ok'] : at ? ['Atrasado', 'atr'] : ['A receber', 'warn'];
  const c = nomeCli(l.clienteId);
  return `<div class="item">
    <button class="chk ${l.pago ? 'on' : ''}" data-a="pago" data-id="${h(l.id)}" aria-label="Marcar como pago">${ICON.check}</button>
    <button class="tx" data-a="lanc" data-id="${h(l.id)}" style="text-align:left;display:flex;gap:10px;align-items:center">
      <span class="tx"><span class="t">${h(l.desc)}</span><span class="s">${c ? h(c) + ' · ' : ''}${mostrarData ? 'vence ' + fmtC(l.venc) : ''}${l.pago && l.forma ? ' · ' + h(l.forma) : ''}</span></span>
      <span class="v">${money(l.valor)}<small class="${st[1]}">${st[0]}</small></span>
    </button></div>`;
}

const VIEWS = {
  inicio() {
    const m = mesAtual(), hj = hoje();
    const L = S.lanc.filter(l => (l.venc || '').slice(0, 7) === m);
    const rec = L.filter(l => l.pago).reduce((a, l) => a + (+l.valor || 0), 0);
    const aRec = L.filter(l => !l.pago && !atrasado(l)).reduce((a, l) => a + (+l.valor || 0), 0);
    const atr = S.lanc.filter(atrasado).reduce((a, l) => a + (+l.valor || 0), 0);
    const prox = S.agenda.filter(e => e.data >= hj && !e.feito).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))).slice(0, 5);
    const abertas = S.lanc.filter(l => !l.pago).sort((a, b) => (a.venc || '').localeCompare(b.venc || '')).slice(0, 5);
    let html = `<section class="visor"><i class="c1"></i><i class="c2"></i>
      <div class="lbl"><i class="rec"></i><b>REC</b> Recebido em ${MESES[+m.slice(5) - 1]}</div>
      <div class="big">${money(rec)}</div>
      <div class="row"><span>A receber <strong>${money(aRec)}</strong></span>${atr ? `<span class="at">Atrasado <strong>${money(atr)}</strong></span>` : ''}<span>${S.clientes.length} cliente${S.clientes.length === 1 ? '' : 's'}</span></div>
    </section>`;
    html += `<h2>Próximos compromissos <button class="mini" data-tab="agenda">Ver agenda</button></h2>`;
    if (prox.length) {
      let dAnt = '';
      html += prox.map(e => { const cab = e.data !== dAnt ? `<div class="dia ${e.data === hj ? 'hj' : ''}">${e.data === hj ? 'Hoje' : e.data === addDias(hj, 1) ? 'Amanhã' : fmtD(e.data)}</div>` : ''; const fim = dAnt && e.data !== dAnt ? '</div>' : ''; const ini = e.data !== dAnt ? '<div class="lista">' : ''; dAnt = e.data; return fim + cab + ini + itemEvento(e); }).join('') + '</div>';
    } else html += `<div class="vazio"><p>Nada marcado para os próximos dias.</p><button class="btn sec" data-a="novoEvento">Marcar compromisso</button></div>`;
    html += `<h2>Cobranças em aberto <button class="mini" data-tab="fin">Ver tudo</button></h2>`;
    html += abertas.length ? `<div class="lista">${abertas.map(l => itemLanc(l)).join('')}</div>` : `<div class="vazio"><p>Nenhuma cobrança pendente.</p></div>`;
    return html;
  },

  agenda() {
    const hj = hoje();
    let L = S.modo === 'prox' ? S.agenda.filter(e => e.data >= hj) : S.agenda.filter(e => e.data < hj);
    L.sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
    if (S.modo !== 'prox') L = L.reverse().slice(0, 80);
    let html = `<div class="seg"><button data-a="modo" data-v="prox" class="${S.modo === 'prox' ? 'on' : ''}">Próximos</button><button data-a="modo" data-v="ant" class="${S.modo !== 'prox' ? 'on' : ''}">Anteriores</button></div>`;
    if (!L.length) return html + `<div class="vazio" style="margin-top:14px"><p>${S.modo === 'prox' ? 'Sua agenda está livre.' : 'Nenhum compromisso anterior.'}</p>${S.modo === 'prox' ? '<button class="btn sec" data-a="novoEvento">Marcar compromisso</button>' : ''}</div>`;
    const grupos = {};
    L.forEach(e => (grupos[e.data] = grupos[e.data] || []).push(e));
    for (const [d, evs] of Object.entries(grupos)) {
      const rot = d === hj ? 'Hoje' : d === addDias(hj, 1) ? 'Amanhã' : fmtD(d);
      html += `<div class="dia ${d === hj ? 'hj' : ''}">${rot}</div><div class="lista">${evs.map(itemEvento).join('')}</div>`;
    }
    return html;
  },

  clientes() {
    const q = S.busca.trim().toLowerCase();
    const L = S.clientes.filter(c => !q || [c.nome, c.contato, c.instagram, c.telefone].join(' ').toLowerCase().includes(q)).sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
    let html = `<input class="busca" id="busca" type="search" placeholder="Buscar cliente" value="${h(S.busca)}" autocomplete="off">`;
    if (!S.clientes.length) return html + `<div class="vazio"><p>Nenhum cliente cadastrado ainda.</p>
      <button class="btn" data-a="novoCliente">Cadastrar cliente</button></div>`;
    if (!L.length) return html + `<div class="vazio"><p>Nenhum cliente encontrado.</p></div>`;
    return html + `<div class="lista">${L.map(c => {
      const aberto = S.lanc.filter(l => l.clienteId === c.id && !l.pago).reduce((a, l) => a + (+l.valor || 0), 0);
      const sub = c.tipo === 'mensal' ? `Mensal${c.valor ? ' · ' + money(c.valor) : ''}` : 'Avulso';
      return `<button class="item" data-a="cliente" data-id="${h(c.id)}"><span class="av">${h(iniciais(c.nome))}</span>
        <span class="tx"><span class="t">${h(c.nome)}</span><span class="s">${sub}${c.contato ? ' · ' + h(c.contato) : ''}</span></span>
        ${aberto ? `<span class="v">${money(aberto)}<small class="warn">em aberto</small></span>` : ''}</button>`;
    }).join('')}</div>`;
  },

  fin() {
    const m = S.mes, hj = hoje();
    const L = S.lanc.filter(l => (l.venc || '').slice(0, 7) === m).sort((a, b) => (a.venc || '').localeCompare(b.venc || ''));
    const soma = f => L.filter(f).reduce((a, l) => a + (+l.valor || 0), 0);
    const rec = soma(l => l.pago), aRec = soma(l => !l.pago && l.venc >= hj), atr = soma(l => !l.pago && l.venc < hj);
    const meses = [-5, -4, -3, -2, -1, 0].map(k => addMes(m, k));
    const vals = meses.map(mm => S.lanc.filter(l => l.pago && (l.venc || '').slice(0, 7) === mm).reduce((a, l) => a + (+l.valor || 0), 0));
    const max = Math.max(...vals, 1);
    const mensais = S.clientes.filter(c => c.tipo === 'mensal' && +c.valor > 0);
    const faltam = mensais.filter(c => !S.lanc.some(l => l.id === `m-${c.id}-${m}`));
    let html = `<div class="mesnav"><button data-a="mes" data-v="-1" aria-label="Mês anterior">‹</button><b>${nomeMes(m)}</b><button data-a="mes" data-v="1" aria-label="Próximo mês">›</button></div>
      <div class="tot"><div><span>Recebido</span><b class="ok">${money(rec)}</b></div><div><span>A receber</span><b>${money(aRec)}</b></div><div><span>Atrasado</span><b class="${atr ? 'atr' : ''}">${money(atr)}</b></div></div>
      <h2>Recebido por mês <small>últimos 6</small></h2>
      <div class="barras">${vals.map((v, i) => `<div class="${i === 5 ? 'on' : ''}"><small>${v ? money(v).replace(/,\d\d$/, '') : ''}</small><i style="height:${Math.max(3, v / max * 100)}%"></i></div>`).join('')}</div>
      <div class="rot">${meses.map(mm => `<span>${MESES[+mm.slice(5) - 1].slice(0, 3)}</span>`).join('')}</div>`;
    if (faltam.length) html += `<button class="btn lin" data-a="gerar" style="margin-top:16px">Gerar ${faltam.length} mensalidade${faltam.length > 1 ? 's' : ''} de ${MESES[+m.slice(5) - 1]}</button>`;
    html += `<h2>Lançamentos <small>${L.length}</small></h2>`;
    html += L.length ? `<div class="lista">${L.map(l => itemLanc(l)).join('')}</div>` : `<div class="vazio"><p>Nenhum lançamento em ${nomeMes(m)}.</p><button class="btn sec" data-a="novoLanc">Lançar cobrança</button></div>`;
    return html;
  }
};

/* ---------- painéis (sheets) ---------- */
function abrir(html) {
  sheet.innerHTML = `<div class="scrim" data-a="fechar"></div><div class="panel" role="dialog" aria-modal="true"><div class="alca"></div>${html}</div>`;
  sheet.classList.add('open'); document.body.style.overflow = 'hidden';
}
function fechar() { sheet.classList.remove('open'); sheet.innerHTML = ''; document.body.style.overflow = ''; }
const cab = (t, extra = '') => `<div class="phead"><h3>${t}</h3><button type="button" data-a="fechar">${extra || 'Fechar'}</button></div>`;
const optsClientes = sel => `<option value="">Sem cliente</option>` + [...S.clientes].sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR')).map(c => `<option value="${h(c.id)}" ${c.id === sel ? 'selected' : ''}>${h(c.nome)}</option>`).join('');
const btnExcluir = (col, id) => `<button type="button" class="btn lin" data-a="excluir" data-col="${col}" data-id="${h(id)}" style="margin-top:10px">Excluir</button>`;

function formEvento(e = {}, novo = !e.id) {
  abrir(`${cab(novo ? 'Novo compromisso' : 'Compromisso')}
  <form data-kind="evento" data-id="${h(e.id || '')}">
    <label class="campo"><span>O que é</span><input name="titulo" required value="${h(e.titulo)}" placeholder="Ex.: Gravação reels do mês"></label>
    <div class="dois">
      <label class="campo"><span>Tipo</span><select name="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${(e.tipo || 'gravacao') === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
      <label class="campo"><span>Cliente</span><select name="clienteId">${optsClientes(e.clienteId)}</select></label>
    </div>
    <div class="dois">
      <label class="campo"><span>Data</span><input name="data" type="date" required value="${h(e.data || hoje())}"></label>
      <label class="campo"><span>Horário</span><input name="hora" type="time" value="${h(e.hora)}"></label>
    </div>
    <label class="campo"><span>Local</span><input name="local" value="${h(e.local)}" placeholder="Endereço ou nome do lugar"></label>
    <label class="campo"><span>Anotações</span><textarea name="notas" placeholder="Roteiro, equipamentos, contato no local…">${h(e.notas)}</textarea></label>
    <h2 style="margin-top:20px">Valor do trabalho</h2>
    <label class="campo"><span>Valor total</span><input name="valorTotal" inputmode="decimal" value="${+e.valorTotal ? h(String(e.valorTotal).replace('.', ',')) : ''}" placeholder="0,00 (deixe vazio se não tiver)"></label>
    <label class="switch">Teve entrada (sinal)?<input type="checkbox" name="temEntrada" id="temEntrada" ${+e.entrada > 0 ? 'checked' : ''}></label>
    <div id="entbox" style="${+e.entrada > 0 ? '' : 'display:none'}">
      <div class="dois">
        <label class="campo"><span>Valor da entrada</span><input name="entrada" inputmode="decimal" value="${+e.entrada ? h(String(e.entrada).replace('.', ',')) : ''}" placeholder="0,00"></label>
        <label class="campo"><span>Data da entrada</span><input name="entradaData" type="date" value="${h(e.entradaData || hoje())}"></label>
      </div>
      <label class="switch">Entrada já foi paga<input type="checkbox" name="entradaPaga" ${e.entradaPaga === false ? '' : 'checked'}></label>
    </div>
    <p class="nota" id="resumoValor"></p>
    <button type="button" class="btn sec" data-a="calendario" style="margin:6px 0 12px">${ICON.agenda} Adicionar ao Calendário do iPhone</button>
    <p class="nota" style="margin-top:-6px">O iPhone avisa às 08:00 do dia (ou 1 hora antes, se for antes das 8h).</p>
    ${novo ? `<label class="campo"><span>Repetir</span><select name="repetir"><option value="0">Não repetir</option><option value="4">Toda semana, por 4 semanas</option><option value="8">Toda semana, por 8 semanas</option><option value="12">Toda semana, por 12 semanas</option></select></label>` : `<label class="switch">Feito<input type="checkbox" name="feito" ${e.feito ? 'checked' : ''}></label>`}
    <button class="btn">Salvar</button>
    ${novo ? '' : btnExcluir('agenda', e.id)}
  </form>`);
  resumoValor();
}

/* ---------- calendário do iPhone (.ics) ---------- */
const icsTxt = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsUTC = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function gerarICS(e) {
  const dia = e.data.replace(/-/g, ''), c = nomeCli(e.clienteId);
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VS Gestao//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${(e.id || novoId())}@vs-gestao`, `DTSTAMP:${icsUTC(new Date())}`];
  let gatilho;
  if (e.hora) {
    const ini = new Date(`${e.data}T${e.hora}:00-03:00`), fim = new Date(ini.getTime() + 2 * 3600e3);
    linhas.push(`DTSTART:${icsUTC(ini)}`, `DTEND:${icsUTC(fim)}`);
    const [hh, mm] = e.hora.split(':').map(Number), antes = hh * 60 + mm - 8 * 60;
    gatilho = antes > 0 ? `-PT${antes}M` : '-PT60M';
  } else {
    linhas.push(`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${addDias(e.data, 1).replace(/-/g, '')}`);
    gatilho = 'PT8H';
  }
  const desc = [c && 'Cliente: ' + c, +e.valorTotal > 0 && 'Valor: ' + money(e.valorTotal), e.notas].filter(Boolean).join('\n');
  linhas.push(`SUMMARY:${icsTxt(e.titulo + (c ? ' · ' + c : ''))}`);
  if (e.local) linhas.push(`LOCATION:${icsTxt(e.local)}`);
  if (desc) linhas.push(`DESCRIPTION:${icsTxt(desc)}`);
  linhas.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTxt('Hoje: ' + e.titulo)}`, `TRIGGER:${gatilho}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return linhas.join('\r\n') + '\r\n';
}
function abrirCalendario(e) {
  if (!e.titulo || !/^\d{4}-\d{2}-\d{2}$/.test(e.data || '')) { toast('Preencha o nome e a data primeiro'); return; }
  const ics = gerarICS(e);
  try { location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); }
  catch {
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'compromisso.ics'; document.body.appendChild(a); a.click(); a.remove();
  }
}

function formCliente(c = {}) {
  const novo = !c.id;
  abrir(`${cab(novo ? 'Novo cliente' : 'Editar cliente')}
  <form data-kind="cliente" data-id="${h(c.id || '')}">
    <label class="campo"><span>Nome da empresa ou cliente</span><input name="nome" required value="${h(c.nome)}"></label>
    <label class="campo"><span>Pessoa de contato</span><input name="contato" value="${h(c.contato)}"></label>
    <div class="dois">
      <label class="campo"><span>WhatsApp</span><input name="telefone" type="tel" inputmode="tel" value="${h(c.telefone)}" placeholder="(22) 99999-9999"></label>
      <label class="campo"><span>Instagram</span><input name="instagram" value="${h(c.instagram)}" placeholder="@perfil" autocapitalize="off"></label>
    </div>
    <label class="campo"><span>Tipo de contrato</span><select name="tipo"><option value="mensal" ${c.tipo === 'mensal' ? 'selected' : ''}>Pacote mensal</option><option value="avulso" ${c.tipo !== 'mensal' ? 'selected' : ''}>Avulso / evento</option></select></label>
    <div class="dois">
      <label class="campo"><span>Valor mensal</span><input name="valor" inputmode="decimal" value="${c.valor ? h(String(c.valor).replace('.', ',')) : ''}" placeholder="0,00"></label>
      <label class="campo"><span>Vence todo dia</span><input name="dia" type="number" inputmode="numeric" min="1" max="31" value="${h(c.dia || 10)}"></label>
    </div>
    <label class="campo"><span>Observações</span><textarea name="obs">${h(c.obs)}</textarea></label>
    <button class="btn">Salvar</button>
    ${novo ? '' : btnExcluir('clientes', c.id)}
  </form>`);
}

function formLanc(l = {}) {
  const novo = !l.id;
  abrir(`${cab(novo ? 'Nova cobrança' : 'Cobrança')}
  ${novo ? `<div class="chips">${PRESETS.map(([d, v], i) => `<button type="button" data-a="preset" data-i="${i}"><b>${money(v)}</b>${h(d)}</button>`).join('')}</div><p class="nota">Toque num serviço da sua tabela para preencher.</p>` : ''}
  <form data-kind="lanc" data-id="${h(l.id || '')}">
    <label class="campo"><span>Descrição</span><input name="desc" required value="${h(l.desc)}" placeholder="Ex.: Pacote mensal de dezembro"></label>
    <label class="campo"><span>Cliente</span><select name="clienteId">${optsClientes(l.clienteId)}</select></label>
    <div class="dois">
      <label class="campo"><span>Valor</span><input name="valor" required inputmode="decimal" value="${l.valor ? h(String(l.valor).replace('.', ',')) : ''}" placeholder="0,00"></label>
      <label class="campo"><span>Vencimento</span><input name="venc" type="date" required value="${h(l.venc || hoje())}"></label>
    </div>
    <label class="switch">Já foi pago<input type="checkbox" name="pago" ${l.pago ? 'checked' : ''}></label>
    <div class="dois">
      <label class="campo"><span>Pago em</span><input name="pagoEm" type="date" value="${h(l.pagoEm)}"></label>
      <label class="campo"><span>Forma</span><select name="forma">${FORMAS.map(f => `<option ${(l.forma || 'Pix') === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
    </div>
    <label class="campo"><span>Observações</span><textarea name="obs">${h(l.obs)}</textarea></label>
    <button class="btn">Salvar</button>
    ${!novo && !l.pago ? `<a class="btn sec" style="margin-top:10px;text-decoration:none" href="${h(linkCobranca(l))}" target="_blank" rel="noopener">${ICON.zap} Cobrar no WhatsApp</a>` : ''}
    ${novo ? '' : btnExcluir('lancamentos', l.id)}
  </form>`);
}

function waLink(tel, texto) {
  let d = digits(tel);
  if (d && !(d.startsWith('55') && d.length >= 12)) d = '55' + d;
  return `https://wa.me/${d}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
}
function linkCobranca(l) {
  const c = cli(l.clienteId) || {};
  const nome = c.contato || c.nome || '';
  let t = `Olá${nome ? ' ' + nome.split(' ')[0] : ''}, tudo bem? Passando para lembrar do pagamento de "${l.desc}", no valor de ${money(l.valor)}, com vencimento em ${fmtC(l.venc)}.`;
  if (S.cfg.pix) t += `\n\nChave Pix: ${S.cfg.pix}${S.cfg.titular ? ' (' + S.cfg.titular + ')' : ''}`;
  t += `\n\nObrigado! Vinicius Souza · Videomaker Mobile`;
  return waLink(c.telefone, t);
}

function detalheCliente(id) {
  const c = cli(id); if (!c) return;
  const ls = S.lanc.filter(l => l.clienteId === id).sort((a, b) => (b.venc || '').localeCompare(a.venc || ''));
  const pago = ls.filter(l => l.pago).reduce((a, l) => a + (+l.valor || 0), 0);
  const aberto = ls.filter(l => !l.pago).reduce((a, l) => a + (+l.valor || 0), 0);
  const evs = S.agenda.filter(e => e.clienteId === id && e.data >= hoje()).sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))).slice(0, 5);
  const ig = String(c.instagram || '').replace(/^@/, '').replace(/[^\w.]/g, '');
  abrir(`${cab(h(c.nome))}
    <p class="nota" style="margin-top:-4px">${c.tipo === 'mensal' ? `Pacote mensal${c.valor ? ' · ' + money(c.valor) + ' · vence dia ' + h(c.dia || 10) : ''}` : 'Cliente avulso'}${c.contato ? ' · ' + h(c.contato) : ''}</p>
    <div class="acoes">
      ${c.telefone ? `<a class="btn sec" style="text-decoration:none" href="${h(waLink(c.telefone))}" target="_blank" rel="noopener">${ICON.zap} WhatsApp</a>` : `<span class="btn sec" style="opacity:.5">Sem WhatsApp</span>`}
      ${ig ? `<a class="btn sec" style="text-decoration:none" href="https://instagram.com/${h(ig)}" target="_blank" rel="noopener">${ICON.insta} Instagram</a>` : `<span class="btn sec" style="opacity:.5">Sem Instagram</span>`}
    </div>
    ${c.telefone ? `<p class="nota">WhatsApp: ${h(c.telefone)}</p>` : ''}
    <div class="stats"><div><span>Total recebido</span><b class="ok">${money(pago)}</b></div><div><span>Em aberto</span><b class="${aberto ? 'warn' : ''}">${money(aberto)}</b></div></div>
    <div class="acoes"><button class="btn" data-a="novoEvento" data-cli="${h(id)}">+ Compromisso</button><button class="btn" data-a="novoLanc" data-cli="${h(id)}">+ Cobrança</button></div>
    <h2>Próximos compromissos</h2>
    ${evs.length ? `<div class="lista">${evs.map(e => `<button class="item" data-a="evento" data-id="${h(e.id)}"><span class="tx"><span class="t">${h(e.titulo)}</span><span class="s">${fmtD(e.data)}${e.hora ? ' · ' + h(e.hora) : ''}</span></span></button>`).join('')}</div>` : '<p class="nota">Nada marcado.</p>'}
    <h2>Cobranças</h2>
    ${ls.length ? `<div class="lista">${ls.slice(0, 12).map(l => itemLanc(l)).join('')}</div>` : '<p class="nota">Nenhuma cobrança ainda.</p>'}
    ${c.obs ? `<h2>Observações</h2><p style="white-space:pre-wrap;margin:0">${h(c.obs)}</p>` : ''}
    <button class="btn sec" data-a="editCliente" data-id="${h(id)}" style="margin-top:20px">Editar cliente</button>`);
}

function ajustes() {
  abrir(`${cab('Ajustes')}
    <p class="nota">Conectado como <b>${h(S.user.email)}</b>. Quem usar este mesmo login vê as mesmas informações.</p>
    <form data-kind="cfg">
      <label class="campo"><span>Chave Pix (vai na mensagem de cobrança)</span><input name="pix" value="${h(S.cfg.pix)}" autocapitalize="off"></label>
      <label class="campo"><span>Nome do titular do Pix</span><input name="titular" value="${h(S.cfg.titular)}"></label>
      <button class="btn">Salvar</button>
    </form>
    <h2>Importar dados</h2>
    <p class="nota" style="margin-top:-4px">Escolha um arquivo de importação (.json) preparado para o app. Clientes com o mesmo nome não são duplicados.</p>
    <label class="btn sec" style="position:relative;overflow:hidden">Escolher arquivo<input type="file" id="fimport" style="position:absolute;inset:0;opacity:0;font-size:16px"></label>
    <div id="impprev"></div>
    <button class="btn sec" data-a="sair" style="margin-top:22px">Sair desta conta</button>
    ${window.APP_CONFIG && window.APP_CONFIG.firebase ? '' : `<button class="btn lin" data-a="reset" style="margin-top:10px">Trocar banco de dados</button>`}
    <p class="nota" style="text-align:center;margin-top:18px">VS Gestão · versão 1.4</p>`);
}

function escolhaNovo() {
  abrir(`${cab('Adicionar')}
    <div class="escolha">
      <button data-a="novoEvento">${ICON.cam} Compromisso na agenda</button>
      <button data-a="novoLanc">${ICON.money} Cobrança / recebimento</button>
      <button data-a="novoCliente">${ICON.user} Cliente</button>
    </div>`);
}

/* ---------- importação ---------- */
let IMP = null;
const normNome = n => String(n || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function lerImport(texto) {
  const j = JSON.parse(texto);
  if (!j || j.tipo !== 'vs-gestao-import') throw new Error('formato');
  const arr = v => Array.isArray(v) ? v : [];
  return { clientes: arr(j.clientes), lancamentos: arr(j.lancamentos), agenda: arr(j.agenda), titulo: String(j.titulo || 'Importação') };
}
function previaImport() {
  const box = $('#impprev'); if (!box || !IMP) return;
  const existentes = new Set(S.clientes.map(c => normNome(c.nome)));
  const novos = IMP.clientes.filter(c => !existentes.has(normNome(c.nome))).length;
  const total = IMP.lancamentos.reduce((a, l) => a + (+l.valor || 0), 0);
  box.innerHTML = `<div class="stats" style="grid-template-columns:1fr"><div><span>${h(IMP.titulo)}</span>
    <b>${IMP.lancamentos.length} lançamento${IMP.lancamentos.length === 1 ? '' : 's'} · ${money(total)}</b>
    <span>${novos} cliente${novos === 1 ? '' : 's'} novo${novos === 1 ? '' : 's'}${IMP.clientes.length - novos ? ` · ${IMP.clientes.length - novos} já cadastrado${IMP.clientes.length - novos === 1 ? '' : 's'}` : ''} · ${IMP.agenda.length} compromisso${IMP.agenda.length === 1 ? '' : 's'}</span></div></div>
    <button class="btn rec2" data-a="importar">Importar agora</button>`;
}
function executarImport() {
  if (!IMP) return;
  const porNome = new Map(S.clientes.map(c => [normNome(c.nome), c.id]));
  const ref = {};
  IMP.clientes.forEach(c => {
    const nome = String(c.nome || '').trim(); if (!nome) return;
    const existe = porNome.get(normNome(nome));
    if (existe) { ref[c.ref] = existe; return; }
    const id = String(c.id || novoId()).replace(/[^\w-]/g, '');
    ref[c.ref] = id; porNome.set(normNome(nome), id);
    salvar('clientes', id, { nome, contato: String(c.contato || ''), telefone: String(c.telefone || ''), instagram: String(c.instagram || ''), tipo: c.tipo === 'mensal' ? 'mensal' : 'avulso', valor: +c.valor || 0, dia: Math.min(31, Math.max(1, parseInt(c.dia) || 10)), obs: String(c.obs || '') });
  });
  const ok = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  IMP.lancamentos.forEach(l => {
    if (!ok(l.venc)) return;
    const cid = ref[l.clienteRef] || '';
    const id = l.mensalidade && cid ? `m-${cid}-${l.mensalidade}` : String(l.id || novoId()).replace(/[^\w-]/g, '');
    salvar('lancamentos', id, { desc: String(l.desc || ''), clienteId: cid, valor: +l.valor || 0, venc: l.venc, pago: !!l.pago, pagoEm: l.pago ? (ok(l.pagoEm) ? l.pagoEm : l.venc) : '', forma: String(l.forma || ''), obs: String(l.obs || '') });
  });
  IMP.agenda.forEach(e => {
    if (!ok(e.data)) return;
    const id = String(e.id || novoId()).replace(/[^\w-]/g, '');
    salvar('agenda', id, { titulo: String(e.titulo || ''), tipo: TIPOS[e.tipo] ? e.tipo : 'outro', clienteId: ref[e.clienteRef] || '', data: e.data, hora: String(e.hora || ''), local: String(e.local || ''), notas: String(e.notas || ''), serie: '', feito: false });
  });
  toast(`Importado: ${IMP.lancamentos.length} lançamentos`);
  IMP = null; fechar();
}
sheet.addEventListener('change', ev => {
  if (ev.target.id !== 'fimport') return;
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  f.text().then(t => { IMP = lerImport(t); previaImport(); }).catch(() => { IMP = null; toast('Esse arquivo não é uma importação do app'); });
});

/* ---------- eventos ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-tab],[data-a]');
  if (!b) return;
  if (b.dataset.tab) { S.tab = b.dataset.tab; LS.set('vs_tab', S.tab); fechar(); render(); window.scrollTo(0, 0); return; }
  const a = b.dataset.a, id = b.dataset.id;
  switch (a) {
    case 'fechar': fechar(); break;
    case 'ajustes': ajustes(); break;
    case 'novo':
      if (S.tab === 'agenda') formEvento(); else if (S.tab === 'clientes') formCliente(); else if (S.tab === 'fin') formLanc({ venc: S.mes === mesAtual() ? hoje() : S.mes + '-10' }); else escolhaNovo();
      break;
    case 'novoEvento': formEvento({ clienteId: b.dataset.cli || '' }, true); break;
    case 'novoLanc': formLanc({ clienteId: b.dataset.cli || '' }); break;
    case 'novoCliente': formCliente(); break;
    case 'evento': { const e = S.agenda.find(x => x.id === id); if (e) formEvento(e, false); break; }
    case 'lanc': { const l = S.lanc.find(x => x.id === id); if (l) formLanc(l); break; }
    case 'cliente': detalheCliente(id); break;
    case 'editCliente': formCliente(cli(id)); break;
    case 'feito': { const e = S.agenda.find(x => x.id === id); if (e) { const n = { ...e, feito: !e.feito }; delete n.id; salvar('agenda', id, n); } break; }
    case 'pago': {
      const l = S.lanc.find(x => x.id === id); if (!l) break;
      const n = { ...l, pago: !l.pago, pagoEm: !l.pago ? (l.pagoEm || hoje()) : '' }; delete n.id;
      salvar('lancamentos', id, n); toast(n.pago ? 'Marcado como pago' : 'Voltou para a receber');
      if (sheet.classList.contains('open') && l.clienteId) setTimeout(() => detalheCliente(l.clienteId), 50);
      break;
    }
    case 'modo': S.modo = b.dataset.v; render(); break;
    case 'mes': S.mes = addMes(S.mes, +b.dataset.v); render(); break;
    case 'preset': {
      const [d, v] = PRESETS[+b.dataset.i], f = sheet.querySelector('form');
      f.desc.value = d; f.valor.value = String(v).replace('.', ','); break;
    }
    case 'gerar': {
      const m = S.mes; let n = 0;
      S.clientes.filter(c => c.tipo === 'mensal' && +c.valor > 0).forEach(c => {
        const lid = `m-${c.id}-${m}`; if (S.lanc.some(l => l.id === lid)) return;
        const [y, mm] = m.split('-').map(Number), ult = new Date(y, mm, 0).getDate();
        salvar('lancamentos', lid, { desc: `Pacote mensal · ${MESES[mm - 1]}`, clienteId: c.id, valor: +c.valor, venc: `${m}-${pad(Math.min(+c.dia || 10, ult))}`, pago: false, pagoEm: '', forma: 'Pix', obs: '' }); n++;
      });
      toast(`${n} mensalidade${n === 1 ? '' : 's'} lançada${n === 1 ? '' : 's'}`); break;
    }
    case 'excluir':
      if (b.dataset.ok) {
        if (b.dataset.col === 'agenda') { const e = S.agenda.find(x => x.id === id); if (e) { const ids = idsCobranca(e); [ids.ent, ids.sal].forEach(lid => { const l = S.lanc.find(x => x.id === lid); if (l && !l.pago && l.eventoId === id) excluir('lancamentos', lid); }); } }
        excluir(b.dataset.col, id); fechar(); toast('Excluído');
      }
      else { b.dataset.ok = '1'; b.textContent = 'Toque de novo para confirmar'; b.classList.add('rec2'); b.classList.remove('lin'); }
      break;
    case 'importar': executarImport(); break;
    case 'calendario': {
      const f = sheet.querySelector('form[data-kind="evento"]'); if (!f) break;
      const old = S.agenda.find(x => x.id === f.dataset.id) || {};
      abrirCalendario({ id: f.dataset.id || '', titulo: f.titulo.value.trim(), data: f.data.value, hora: f.hora.value, local: f.local.value.trim(), notas: f.notas.value.trim(), clienteId: f.clienteId.value, valorTotal: num(f.valorTotal.value) || old.valorTotal || 0 });
      break;
    }
    case 'sair': fechar(); signOut(auth); break;
    case 'reset': LS.del('vs_fb'); fechar(); signOut(auth).finally(() => location.reload()); break;
  }
});

function resumoValor() {
  const f = sheet.querySelector('form[data-kind="evento"]'); if (!f) return;
  const box = $('#entbox'), r = $('#resumoValor'), tem = f.temEntrada.checked;
  if (box) box.style.display = tem ? '' : 'none';
  const total = num(f.valorTotal.value), ent = tem ? num(f.entrada.value) : 0;
  if (!r) return;
  if (!(total > 0)) { r.textContent = ''; return; }
  r.textContent = ent > 0
    ? `Vai para o Faturamento: entrada de ${money(Math.min(ent, total))}${f.entradaPaga.checked ? ' (paga)' : ''} e restante de ${money(Math.max(0, total - ent))} com vencimento no dia da gravação.`
    : `Vai para o Faturamento: ${money(total)} a receber, com vencimento no dia da gravação.`;
}
sheet.addEventListener('input', resumoValor);
sheet.addEventListener('change', resumoValor);

document.addEventListener('input', ev => {
  if (ev.target.id === 'busca') { S.busca = ev.target.value; render(); }
});

sheet.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = ev.target, k = f.dataset.kind, id = f.dataset.id, d = Object.fromEntries(new FormData(f));
  if (k === 'evento') {
    const total = num(d.valorTotal), tem = !!d.temEntrada && num(d.entrada) > 0;
    const base = { titulo: d.titulo.trim(), tipo: d.tipo, clienteId: d.clienteId, data: d.data, hora: d.hora, local: d.local.trim(), notas: d.notas.trim(),
      valorTotal: total, entrada: tem ? num(d.entrada) : 0, entradaData: tem ? (d.entradaData || hoje()) : '', entradaPaga: tem ? !!d.entradaPaga : false };
    if (id) {
      const old = S.agenda.find(x => x.id === id) || {};
      const ev = { ...base, serie: old.serie || '', feito: !!d.feito, cobrancas: old.cobrancas || {} };
      ev.cobrancas = sincronizarCobranca(id, ev);
      salvar('agenda', id, ev);
    } else {
      const rep = +d.repetir || 0, serie = rep ? novoId() : '';
      for (let i = 0; i < Math.max(1, rep); i++) {
        const eid = novoId() + i, ev = { ...base, data: addDias(d.data, 7 * i), serie, feito: false, cobrancas: {} };
        if (i > 0) { ev.entrada = 0; ev.entradaData = ''; ev.entradaPaga = false; }
        ev.cobrancas = sincronizarCobranca(eid, ev);
        salvar('agenda', eid, ev);
      }
      if (rep) toast(`${rep} compromissos criados`); else if (total > 0) toast('Salvo e lançado no Faturamento');
    }
  } else if (k === 'cliente') {
    salvar('clientes', id || novoId(), { nome: d.nome.trim(), contato: d.contato.trim(), telefone: d.telefone.trim(), instagram: d.instagram.trim(), tipo: d.tipo, valor: num(d.valor), dia: Math.min(31, Math.max(1, parseInt(d.dia) || 10)), obs: d.obs.trim() });
  } else if (k === 'lanc') {
    const pago = !!d.pago;
    salvar('lancamentos', id || novoId(), { desc: d.desc.trim(), clienteId: d.clienteId, valor: num(d.valor), venc: d.venc, pago, pagoEm: pago ? (d.pagoEm || hoje()) : '', forma: d.forma, obs: d.obs.trim() });
  } else if (k === 'cfg') {
    S.cfg = { pix: d.pix.trim(), titular: d.titular.trim() };
    salvar('config', 'empresa', { ...S.cfg }); toast('Ajustes salvos');
  }
  fechar();
});

/* ---------- início ---------- */
const cfg = lerConfig();
if (cfg) iniciar(cfg); else telaSetup();
}
