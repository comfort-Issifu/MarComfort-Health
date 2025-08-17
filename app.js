// Utility functions
const $ = (q, el=document) => el.querySelector(q);
const $$ = (q, el=document) => Array.from(el.querySelectorAll(q));
const toast = (msg) => alert(msg);
const api = async (url, opts={}) => {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error((await res.json()).error || 'API error');
  return res.json();
};
const uid = () => 'u_' + Math.random().toString(36).slice(2, 10);
const nowISO = () => new Date().toISOString();

// Auth
const Auth = {
  sessionKey: 'marcomfort_session',

  async current() {
    const s = JSON.parse(sessionStorage.getItem(this.sessionKey) || localStorage.getItem(this.sessionKey) || 'null');
    if (!s) return null;
    try {
      const users = await api('/api/users');
      return users.find(u => u.uid === s.uid) || null;
    } catch { return null; }
  },

  async login({ email, password, remember }) {
    const user = await api('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const session = { uid: user.uid, at: nowISO() };
    if (remember) localStorage.setItem(this.sessionKey, JSON.stringify(session));
    else { sessionStorage.setItem(this.sessionKey, JSON.stringify(session)); localStorage.removeItem(this.sessionKey); }
    return user;
  },

  async signup({ name, email, password, role = 'patient' }) {
    const user = await api('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role })
    });
    localStorage.setItem(this.sessionKey, JSON.stringify({ uid: user.uid, at: nowISO() }));
    return user;
  },

  logout() { localStorage.removeItem(this.sessionKey); sessionStorage.removeItem(this.sessionKey); }
};

// Data model & CRUD
const DB = {
  async listDoctors() {
    return await api('/api/doctors');
  },
  async saveDoctors(docs) {
    // Not used directly; handled by add/update/delete endpoints
  },
  async addDoctor(doc) {
    return await api('/api/doctors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc)
    });
  },
  async updateDoctor(id, doc) {
    return await api(`/api/doctors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc)
    });
  },
  async deleteDoctor(id) {
    return await api(`/api/doctors/${id}`, { method: 'DELETE' });
  },
  async listAppts() {
    return await api('/api/appointments');
  },
  async addAppt(appt) {
    return await api('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(appt)
    });
  },
  async updateAppt(id, appt) {
    return await api(`/api/appointments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(appt)
    });
  },
  async deleteAppt(id) {
    return await api(`/api/appointments/${id}`, { method: 'DELETE' });
  },
  async listMsgs(aptId) {
    return await api(`/api/chat/${aptId}`);
  },
  async addMsg(aptId, msg) {
    return await api(`/api/chat/${aptId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msg)
    });
  }
};

// View state & router
const State = {
  view: 'home',
  user: null,
  geocode: null,
  open(view){
    State.view = view;
    $$('.view').forEach(v => v.classList.remove('active'));
    $(`#view-${view}`).classList.add('active');
    if (view === 'doctors') { renderDoctors(); populateDoctorSelect(); }
    if (view === 'appointments') { renderAppointments(); populateDoctorSelect(); }
    if (view === 'chat') { populateApptSelect(); renderChat(); }
  }
};

// --- update event handlers and render functions to use async/await ---
window.addEventListener('DOMContentLoaded', async () => {
  $('#year').textContent = new Date().getFullYear();
  $$('.nav-link, footer a, .quick-actions .btn').forEach(b => b.addEventListener('click', (e) => {
    const v = e.currentTarget.getAttribute('data-view'); if (v) State.open(v);
  }));
  $('#authBtn').addEventListener('click', () => $('#authCard').classList.toggle('hidden'));
  $('#logoutBtn').addEventListener('click', () => { Auth.logout(); location.reload(); });

  // tabs
  $$('.tab').forEach(t => t.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.remove('active')); t.classList.add('active');
    const panel = t.getAttribute('data-tab');
    $$('.tab-content form').forEach(f => f.classList.add('hidden'));
    $(`form[data-panel="${panel}"]`).classList.remove('hidden');
  }));

  // forms
  $('#loginForm').addEventListener('submit', onLogin);
  $('#signupForm').addEventListener('submit', onSignup);
  $('#doctorForm').addEventListener('submit', onSaveDoctor);
  $('#resetDocForm').addEventListener('click', resetDoctorForm);
  $('#geocodeBtn').addEventListener('click', onGeocode);
  $('#docSearch').addEventListener('input', renderDoctors);
  $('#apptForm').addEventListener('submit', onBook);
  $('#chatAppt').addEventListener('change', renderChat);
  $('#chatForm').addEventListener('submit', onSendMsg);

  const me = await Auth.current(); if (me) signedIn(me); else signedOut();
  State.open('home');
});

async function onLogin(e){
  e.preventDefault();
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  const remember = $('#rememberMe').checked;
  try {
    const user = await Auth.login({ email, password, remember });
    signedIn(user); $('#authCard').classList.add('hidden'); State.open('home');
  } catch (err) { toast(err.message); }
}

async function onSignup(e){
  e.preventDefault();
  const name = $('#signupName').value.trim();
  const email = $('#signupEmail').value.trim();
  const password = $('#signupPassword').value;
  const role = $('#signupRole').value;
  try {
    const user = await Auth.signup({ name, email, password, role });
    signedIn(user); $('#authCard').classList.add('hidden'); State.open('home');
  } catch (err) { toast(err.message); }
}

function signedIn(user){
  State.user = user;
  $('#authBtn').classList.add('hidden');
  $('#logoutBtn').classList.remove('hidden');
  const b = $('#userBadge'); b.classList.remove('hidden'); b.textContent = `${user.name} (${user.role})`;
  $('#profileCard').classList.remove('hidden');
  $('#profName').textContent = user.name; $('#profEmail').textContent = user.email; $('#profRole').textContent = user.role;
  $('#apptRoleNote').textContent = user.role === 'doctor'
    ? 'You are a doctor. Patients will book with you; you can confirm/complete appointments.'
    : 'You are a patient. Book appointments below.';
  renderDoctors(); populateDoctorSelect(); renderAppointments(); populateApptSelect();
}
function signedOut(){
  State.user = null;
  $('#authBtn').classList.remove('hidden'); $('#logoutBtn').classList.add('hidden'); $('#userBadge').classList.add('hidden');
}

async function renderDoctors(){
  const listEl = $('#doctorList'); const q = $('#docSearch').value?.toLowerCase() || '';
  const docs = (await DB.listDoctors()).filter(d => !q || d.name.toLowerCase().includes(q) || (d.specialty||'').toLowerCase().includes(q));
  listEl.innerHTML = docs.length ? '' : '<div class="muted">No doctors yet.</div>';
  if (docs.length) {
    listEl.innerHTML += `<div class="muted" style="margin-bottom:10px;font-size:1.1em;">Meet our amazing doctors! Each brings their own specialty and a smile to your care. 🌟</div>`;
  }
  for (const d of docs){
    const owned = State.user && d.ownerUid === State.user.uid;
    const emoji = d.emoji || '🩺';
    const div = document.createElement('div'); div.className = 'card-item';
    div.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;font-size:1.3em;">
        <span>${emoji}</span>
        <div>
          <div><strong style="font-size:1.1em;">${d.name}</strong> <span class="muted">(${d.specialty?d.specialty:'General'})</span></div>
          <div class="muted" style="font-size:0.95em;">${d.location?.display || d.address || '—'}</div>
        </div>
      </div>
      <div style="margin:6px 0 0 32px;font-size:0.98em;color:#4f46e5;">“Your health, our passion!”</div>
      <div class="item-actions">
        ${d.location ? `<a class="btn btn-ghost" target="_blank" href="https://www.openstreetmap.org/?mlat=${d.location.lat}&mlon=${d.location.lon}#map=18/${d.location.lat}/${d.location.lon}">Map</a>`:''}
        ${owned ? `<button class="btn btn-secondary" data-act="edit" data-id="${d.id}">Edit</button>
                   <button class="btn btn-ghost" data-act="del" data-id="${d.id}">Delete</button>`:''}
      </div>`;
    listEl.appendChild(div);
  }
  $$('#doctorList [data-act]').forEach(b => b.addEventListener('click', onDoctorAction));
}

async function onDoctorAction(e){
  const id = e.currentTarget.getAttribute('data-id');
  const act = e.currentTarget.getAttribute('data-act');
  if (act === 'edit'){
    const d = (await DB.listDoctors()).find(x => x.id === id); if (!d) return;
    $('#doctorId').value = d.id; $('#doctorName').value = d.name;
    $('#doctorSpecialty').value = d.specialty || ''; $('#doctorAddress').value = d.address || '';
    $('#geocodeResult').textContent = d.location?.display || '';
    State.open('doctors');
  } else if (act === 'del'){
    await DB.deleteDoctor(id);
    renderDoctors(); populateDoctorSelect();
  }
}

async function onGeocode(){
  const addr = $('#doctorAddress').value.trim(); if (!addr) return toast('Enter an address');
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addr)}`;
    const res = await fetch(url, { headers: { 'Accept-Language':'en', 'User-Agent':'marcomfort-demo' } });
    const data = await res.json(); const first = data?.[0];
    if (!first){ $('#geocodeResult').textContent = 'No result'; State.geocode = null; return; }
    State.geocode = { lat:+first.lat, lon:+first.lon, display:first.display_name };
    $('#geocodeResult').textContent = State.geocode.display;
  } catch { toast('Geocoding failed'); }
}

async function onSaveDoctor(e){
  e.preventDefault();
  if (!State.user || State.user.role !== 'doctor') return toast('Only doctors can add/edit doctors');
  const id = $('#doctorId').value;
  const name = $('#doctorName').value.trim();
  const specialty = $('#doctorSpecialty').value.trim();
  const address = $('#doctorAddress').value.trim();
  const payload = { name, specialty, address, ownerUid: State.user.uid };
  if (State.geocode) payload.location = { ...State.geocode };
  if (id) await DB.updateDoctor(id, payload);
  else await DB.addDoctor(payload);
  resetDoctorForm(); renderDoctors(); populateDoctorSelect();
}

function resetDoctorForm(){
  State.geocode = null; $('#doctorId').value=''; $('#doctorName').value=''; $('#doctorSpecialty').value='';
  $('#doctorAddress').value=''; $('#geocodeResult').textContent='';
}

async function populateDoctorSelect(){
  const sel = $('#apptDoctor'); if (!sel) return;
  sel.innerHTML = '';
  for (const d of await DB.listDoctors()){
    const opt = document.createElement('option'); opt.value = d.id; opt.textContent = `${d.name}${d.specialty?` • ${d.specialty}`:''}`;
    sel.appendChild(opt);
  }
}

function doctorIdMatchesUser(doctorId, uid, docs){
  const d = docs.find(x => x.id === doctorId);
  return d && d.ownerUid === uid;
}

async function renderAppointments(){
  const me = State.user; const listEl = $('#apptList'); listEl.innerHTML = '';
  if (!me){ listEl.innerHTML = '<div class="muted">Please sign in.</div>'; return; }
  const appts = await DB.listAppts();
  const docs = await DB.listDoctors();
  const filtered = appts.filter(a => me.role==='doctor' ? doctorIdMatchesUser(a.doctorId, me.uid, docs) : a.patientUid===me.uid);
  if (!filtered.length){ listEl.innerHTML = '<div class="muted">No appointments yet.</div>'; return; }
  for (const a of filtered){
    const doc = docs.find(d => d.id === a.doctorId);
    const owner = me.role === 'doctor';
    const div = document.createElement('div'); div.className='card-item';
    div.innerHTML = `
      <div><strong>${owner?'Patient':'Doctor'}:</strong> ${owner?(a.patientName||a.patientUid):(doc?.name||'—')}</div>
      <div class="muted">${a.date} at ${a.time} • ${a.reason||'—'}</div>
      <div class="muted">Status: <strong>${a.status}</strong></div>
      <div class="item-actions">
        ${owner?`<button class="btn btn-secondary" data-appt="${a.id}" data-act="confirm">Confirm</button>
                 <button class="btn btn-secondary" data-appt="${a.id}" data-act="complete">Complete</button>`:''}
        <button class="btn btn-ghost" data-appt="${a.id}" data-act="cancel">${owner?'Remove':'Cancel'}</button>
        <button class="btn btn-primary" data-appt="${a.id}" data-act="openChat">Open chat</button>
      </div>`;
    listEl.appendChild(div);
  }
  $$('#apptList [data-act]').forEach(b => b.addEventListener('click', onApptAction));
}

async function onBook(e){
  e.preventDefault();
  const me = State.user;
  if (!me || me.role!=='patient') return toast('Only patients can book');
  const doctorId=$('#apptDoctor').value, date=$('#apptDate').value, time=$('#apptTime').value, reason=$('#apptReason').value.trim();
  if (!doctorId || !date || !time) return toast('Complete all fields');
  await DB.addAppt({ doctorId, patientUid:me.uid, patientName:me.name, date, time, reason, status:'scheduled', createdAt:nowISO() });
  renderAppointments(); populateApptSelect(); State.open('appointments');
}

async function onApptAction(e){
  const id = e.currentTarget.getAttribute('data-appt');
  const act = e.currentTarget.getAttribute('data-act');
  const appts = await DB.listAppts(); const a = appts.find(x => x.id === id); if (!a) return;
  if (act==='confirm') { a.status='confirmed'; await DB.updateAppt(id, a); }
  if (act==='complete') { a.status='completed'; await DB.updateAppt(id, a); }
  if (act==='cancel') { await DB.deleteAppt(id); renderAppointments(); populateApptSelect(); return; }
  if (act==='openChat') { $('#chatAppt').value = id; State.open('chat'); renderChat(); return; }
  renderAppointments();
}

async function populateApptSelect(){
  const me = State.user, sel = $('#chatAppt'); if (!me || !sel) return;
  sel.innerHTML = '';
  const appts = await DB.listAppts();
  const docs = await DB.listDoctors();
  const filtered = appts.filter(a => me.role==='doctor' ? doctorIdMatchesUser(a.doctorId, me.uid, docs) : a.patientUid===me.uid);
  for (const a of filtered){
    const doc = docs.find(x => x.id === a.doctorId);
    const opt = document.createElement('option');
    opt.value = a.id; opt.textContent = `${a.date} ${a.time} — ${doc?.name || 'Doctor'}`;
    sel.appendChild(opt);
  }
}

async function renderChat(){
  const apptId = $('#chatAppt').value, stream = $('#chatStream');
  stream.innerHTML = '';
  if (!apptId){ stream.innerHTML = '<div class="muted">Choose an appointment to chat.</div>'; return; }
  const msgs = await DB.listMsgs(apptId);
  for (const m of msgs){
    const div = document.createElement('div');
    div.className = 'msg' + (m.senderUid === State.user?.uid ? ' mine' : '');
    div.textContent = m.text;
    stream.appendChild(div);
  }
  stream.scrollTop = stream.scrollHeight;
}

async function onSendMsg(e){
  e.preventDefault();
  const text = $('#chatText').value.trim(), apptId = $('#chatAppt').value;
  if (!text || !apptId || !State.user) return;
  await DB.addMsg(apptId, { id:'m_'+uid(), text, senderUid:State.user.uid, at:nowISO() });
  $('#chatText').value=''; renderChat();
}
