// server.js - MarComfort Backend
const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  } catch {
    return fallback;
  }
}
function writeJSON(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

// --- USERS ---
app.post('/api/signup', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  const users = readJSON('users.json', []);
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ error: 'Email already registered' });
  const uid = 'u_' + Math.random().toString(36).slice(2, 10);
  const user = { uid, name, email, password, role: role || 'patient' };
  users.push(user);
  writeJSON('users.json', users);
  res.json({ uid, name, email, role: user.role });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const users = readJSON('users.json', []);
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ uid: user.uid, name: user.name, email: user.email, role: user.role });
});

app.get('/api/users', (req, res) => {
  const users = readJSON('users.json', []);
  res.json(users.map(u => ({ uid: u.uid, name: u.name, email: u.email, role: u.role })));
});

// --- DOCTORS ---
app.get('/api/doctors', (req, res) => {
  res.json(readJSON('doctors.json', []));
});
app.post('/api/doctors', (req, res) => {
  const doc = req.body;
  const docs = readJSON('doctors.json', []);
  doc.id = doc.id || 'd_' + Math.random().toString(36).slice(2, 10);
  docs.push(doc);
  writeJSON('doctors.json', docs);
  res.json(doc);
});
app.put('/api/doctors/:id', (req, res) => {
  const docs = readJSON('doctors.json', []);
  const idx = docs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  docs[idx] = { ...docs[idx], ...req.body };
  writeJSON('doctors.json', docs);
  res.json(docs[idx]);
});
app.delete('/api/doctors/:id', (req, res) => {
  let docs = readJSON('doctors.json', []);
  docs = docs.filter(d => d.id !== req.params.id);
  writeJSON('doctors.json', docs);
  res.json({ ok: true });
});

// --- APPOINTMENTS ---
app.get('/api/appointments', (req, res) => {
  res.json(readJSON('appointments.json', []));
});
app.post('/api/appointments', (req, res) => {
  const appt = req.body;
  const appts = readJSON('appointments.json', []);
  appt.id = appt.id || 'a_' + Math.random().toString(36).slice(2, 10);
  appts.push(appt);
  writeJSON('appointments.json', appts);
  res.json(appt);
});
app.put('/api/appointments/:id', (req, res) => {
  const appts = readJSON('appointments.json', []);
  const idx = appts.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  appts[idx] = { ...appts[idx], ...req.body };
  writeJSON('appointments.json', appts);
  res.json(appts[idx]);
});
app.delete('/api/appointments/:id', (req, res) => {
  let appts = readJSON('appointments.json', []);
  appts = appts.filter(a => a.id !== req.params.id);
  writeJSON('appointments.json', appts);
  res.json({ ok: true });
});

// --- CHAT ---
app.get('/api/chat/:apptId', (req, res) => {
  res.json(readJSON(`chat_${req.params.apptId}.json`, []));
});
app.post('/api/chat/:apptId', (req, res) => {
  const msgs = readJSON(`chat_${req.params.apptId}.json`, []);
  msgs.push(req.body);
  writeJSON(`chat_${req.params.apptId}.json`, msgs);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`MarComfort backend running on http://localhost:${PORT}`);
});
