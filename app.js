// BukuKu: senarai buku teks + DSKP, satu halaman.
// Data dari data.json dalam repo yang sama. Untuk tambah atau tukar fail, edit data.json:
//   tahap[].subjek[].buku_teks[] / dskp[] = { label, fail, url }
//   url = pautan kongsi Google Drive (kosong = belum diisi)
{
const $ = s => document.querySelector(s);
const DL = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
let DATA = [];

// Pautan kongsi Drive -> pautan muat turun terus
function driveDownload(url){
  const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
  if (!m) return url;
  // iPhone/iPad: buka paparan PDF Google Drive (boleh baca terus, ada butang muat turun / simpan ke Files)
  return IOS ? `https://drive.google.com/file/d/${m[1]}/view` : `https://drive.google.com/uc?export=download&id=${m[1]}`;
}
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function el(tag, attrs = {}, kids = []){
  const e = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs)){
    if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v);
  }
  kids.forEach(k => e.append(k));
  return e;
}

function link(f, cls, text){
  const a = el('a', {class: cls, href: f.url ? driveDownload(f.url) : '#', rel: 'noopener', title: f.fail});
  if (f.url && IOS) a.target = '_blank';
  a.innerHTML = DL; a.append(text);
  if (!f.url) a.addEventListener('click', e => { e.preventDefault(); toast('Pratonton: pautan Google Drive untuk fail ini belum diisi.'); });
  return a;
}

// Satu versi = satu butang "Muat turun". Beberapa versi = satu butang setiap versi (SK, DLP, Jilid 1...).
function actions(files, subjek){
  if (files.length === 1){
    const a = link(files[0], 'btn bt', 'Muat turun');
    a.setAttribute('aria-label', `Muat turun ${JENIS[mode]} ${subjek}`);
    return [a];
  }
  const d = el('details', {class:'pick'});
  const sm = el('summary', {class:'btn bt', 'aria-label': `Muat turun ${JENIS[mode]} ${subjek}, ${files.length} versi`});
  sm.innerHTML = DL; sm.append('Muat turun'); sm.insertAdjacentHTML('beforeend', CHEV);
  const menu = el('div', {class:'menu'}, [el('p', {text: `Pilih versi · ${subjek}`})]);
  files.forEach(f => menu.append(link(f, 'opt', f.label.replace(' KP2027', '') || 'Muat turun')));
  d.append(sm, menu);
  d.addEventListener('toggle', () => { if (d.open) document.querySelectorAll('details.pick[open]').forEach(o => o !== d && (o.open = false)); });
  return [d];
}

const JENIS = {buku_teks:'Buku Teks', dskp:'DSKP'};
let mode = 'buku_teks';
try { mode = localStorage.getItem('bukuku-jenis') === 'dskp' ? 'dskp' : 'buku_teks'; } catch {}

function setMode(m){
  mode = m;
  try { localStorage.setItem('bukuku-jenis', m); } catch {}
  document.querySelectorAll('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  render();
}

function render(){
  const raw = $('#q').value.trim(), q = raw.toLowerCase();
  const list = $('#list'); list.replaceChildren();
  const shown = DATA.map(t => ({...t, subjek: t.subjek.filter(s => s[mode].length && (!q || s.nama.toLowerCase().includes(q)))})).filter(t => t.subjek.length);
  if (!shown.length) list.append(el('p', {class:'empty', text: q ? `Tiada ${JENIS[mode]} untuk "${raw}".` : `Belum ada ${JENIS[mode]}.`}));
  shown.forEach(t => {
    const [jenis, no] = t.nama.split(' ');
    const h = el('h2'); h.append(jenis, el('b', {text: no}), el('small', {text:`${t.subjek.length} subjek`}));
    const ul = el('ul', {class:'list'});
    t.subjek.forEach(s => {
      const f = s[mode];
      ul.append(el('li', {class: 'row'}, [
        el('span', {class:'nm', text: s.nama}),
        el('span', {class:'acts'}, actions(f, s.nama))
      ]));
    });
    list.append(el('section', {class:'ting', id: slug(t.nama), 'aria-label': t.nama}, [h, ul]));
  });
  const nav = $('#jump'); nav.replaceChildren();
  ['Tahun','Tingkatan'].forEach(j => {
    const items = shown.filter(t => t.nama.startsWith(j + ' '));
    if (!items.length) return;
    const ln = el('div', {class:'ln'}, [el('span', {class:'grp', text: j})]);
    items.forEach(t => ln.append(el('a', {href:`#${slug(t.nama)}`, 'data-id': slug(t.nama), 'aria-label': t.nama, text: t.nama.split(' ')[1]})));
    nav.append(ln);
  });
  spy();
}

let io;
function spy(){
  io && io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    document.querySelectorAll('.jump a').forEach(a => {
      const on = a.dataset.id === e.target.id; a.classList.toggle('on', on);
    });
  }), {rootMargin:'-210px 0px -55% 0px'});
  document.querySelectorAll('section.ting').forEach(s => io.observe(s));
}

let tt;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }

async function load(){
  let d;
  try {
    const r = await fetch('data.json', {cache:'no-cache'});
    if (!r.ok) throw new Error(r.status);
    d = await r.json();
  } catch {
    $('#list').replaceChildren(el('p', {class:'empty', text:'Senarai tak dapat dimuatkan. Semak sambungan internet dan cuba lagi.'}));
    return;
  }
  DATA = d.tahap;
  for (const m of Object.keys(JENIS)) $(`#n-${m}`).textContent = `${DATA.reduce((a,t) => a + t.subjek.filter(x => x[m].length).length, 0)} subjek`;
  document.querySelectorAll('.mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
  const kosong = DATA.every(t => t.subjek.every(s => [...s.buku_teks, ...s.dskp].every(f => !f.url)));
  $('#preview').hidden = !kosong;
  $('#status').textContent = `${d.dikemas_kini ? `Senarai dikemas kini ${new Date(d.dikemas_kini + 'T00:00').toLocaleDateString('ms-MY', {day:'numeric', month:'long', year:'numeric'})}` : ''}.`;
  render();
}

$('#q').addEventListener('input', render);
document.querySelectorAll('.mode button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));
document.addEventListener('click', e => { if (!e.target.closest('details.pick')) document.querySelectorAll('details.pick[open]').forEach(o => o.open = false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.pick[open]').forEach(o => o.open = false); });
load();

// PWA
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let deferred;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#install').hidden = false; });
$('#install').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#install').hidden = true; });
}
