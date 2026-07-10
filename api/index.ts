import express from 'express';
import path from 'path';
import fs from 'fs';

const app = express();

app.use(express.json());

// Enable CORS for cross-origin requests (crucial for hybrid apps/APKs)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// ── DATA PERSISTENCE LAYER ──────────────────────────
let DATA_DIR = path.join(process.cwd(), 'data');

// Proactively check if the directory is actually writable (handles Vercel read-only filesystems)
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  // Test write to ensure it is not a read-only filesystem
  const testFile = path.join(DATA_DIR, '.write_test');
  fs.writeFileSync(testFile, 'test');
  fs.unlinkSync(testFile);
} catch (e) {
  console.warn("Working directory is read-only (like Vercel). Falling back to /tmp/fletes-data for database.", e);
  DATA_DIR = '/tmp/fletes-data';
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (mkdirError) {
    console.error("Could not create fallback directory /tmp/fletes-data", mkdirError);
  }
}

const USERS_FILE = path.join(DATA_DIR, 'users.json');
const AUTHORIZED_FILE = path.join(DATA_DIR, 'authorized.json');
const MUDANZAS_FILE = path.join(DATA_DIR, 'mudanzas.json');

function readJSON(file: string, fallback: any = []) {
  try {
    if (fs.existsSync(file)) {
      const data = fs.readFileSync(file, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error(`Error reading file ${file}:`, e);
  }
  return fallback;
}

function writeJSON(file: string, data: any) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error(`Error writing file ${file}:`, e);
  }
}

// Initial seed
const adminEmail = 'jeanpaulbarrera@gmail.com';
let authorizedEmails = readJSON(AUTHORIZED_FILE, [adminEmail]);
if (!authorizedEmails.includes(adminEmail)) {
  authorizedEmails.push(adminEmail);
  writeJSON(AUTHORIZED_FILE, authorizedEmails);
}

// ── API ROUTER ──────────────────────────────────────
const router = express.Router();

// Ping endpoint for connectivity testing
router.get('/ping', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Check if an email is authorized to register
router.post('/auth/check-email', (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Falta especificar el correo electrónico.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  const isAuthorized = authorizedEmails.includes(cleanEmail);
  res.json({ authorized: isAuthorized });
});

// Register a new user
router.post('/auth/register', (req, res) => {
  const { email, password, nombre } = req.body;
  if (!email || !password || !nombre) {
    res.status(400).json({ error: 'Faltan completar campos obligatorios.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  
  // 1. Authorization check: must be pre-authorized by the admin
  if (!authorizedEmails.includes(cleanEmail)) {
    res.status(403).json({ error: 'Este correo electrónico no está autorizado por el administrador. Solicitá acceso antes de registrarte.' });
    return;
  }

  // 2. Duplicate registration check
  const users = readJSON(USERS_FILE, []);
  const exists = users.some((u: any) => u.email === cleanEmail);
  if (exists) {
    res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
    return;
  }

  const newUser = {
    email: cleanEmail,
    password,
    nombre: nombre.trim(),
    activated: cleanEmail === adminEmail, // Admin starts activated
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeJSON(USERS_FILE, users);
  res.json({ success: true, nombre: newUser.nombre });
});

// User login
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Completá correo y contraseña.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  
  // Strict authorization check on login: even if they have an account, the email must still be in authorizedEmails
  if (!authorizedEmails.includes(cleanEmail)) {
    res.status(403).json({ error: 'Acceso denegado. Este correo electrónico ya no está autorizado por el administrador.' });
    return;
  }

  const users = readJSON(USERS_FILE, []);
  
  const user = users.find((u: any) => u.email === cleanEmail && u.password === password);
  if (!user) {
    res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    return;
  }

  res.json({
    email: user.email,
    nombre: user.nombre,
    activated: user.activated || cleanEmail === adminEmail
  });
});

// Forgot password
router.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Falta especificar el correo electrónico.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = readJSON(USERS_FILE, []);
  const userIdx = users.findIndex((u: any) => u.email === cleanEmail);

  if (userIdx === -1) {
    res.status(404).json({ error: 'El correo electrónico no está registrado.' });
    return;
  }

  // Generate a 6-digit random code
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  users[userIdx].resetCode = resetCode;
  users[userIdx].resetCodeExpires = Date.now() + 15 * 60 * 1000; // 15 mins

  writeJSON(USERS_FILE, users);

  res.json({
    success: true,
    message: 'Código de recuperación generado.',
    code: resetCode // Returning the code directly for developer ease / offline simulation
  });
});

// Reset password with code
router.post('/auth/reset-password', (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    res.status(400).json({ error: 'Faltan completar campos obligatorios.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = readJSON(USERS_FILE, []);
  const userIdx = users.findIndex((u: any) => u.email === cleanEmail);

  if (userIdx === -1) {
    res.status(404).json({ error: 'El correo electrónico no está registrado.' });
    return;
  }

  const user = users[userIdx];
  if (!user.resetCode || user.resetCode !== code.trim()) {
    res.status(400).json({ error: 'Código de recuperación incorrecto.' });
    return;
  }

  if (user.resetCodeExpires && Date.now() > user.resetCodeExpires) {
    res.status(400).json({ error: 'El código de recuperación ha expirado. Por favor, solicitá uno nuevo.' });
    return;
  }

  // Update password and clear reset code fields
  users[userIdx].password = newPassword;
  delete users[userIdx].resetCode;
  delete users[userIdx].resetCodeExpires;

  writeJSON(USERS_FILE, users);

  res.json({ success: true, message: 'Tu contraseña ha sido restablecida con éxito.' });
});

// Change password for logged-in user
router.post('/auth/change-password', (req, res) => {
  const { email, currentPassword, newPassword } = req.body;
  if (!email || !currentPassword || !newPassword) {
    res.status(400).json({ error: 'Faltan completar campos obligatorios.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = readJSON(USERS_FILE, []);
  const userIdx = users.findIndex((u: any) => u.email === cleanEmail);

  if (userIdx === -1) {
    res.status(404).json({ error: 'Usuario no encontrado.' });
    return;
  }

  if (users[userIdx].password !== currentPassword) {
    res.status(400).json({ error: 'La contraseña actual es incorrecta.' });
    return;
  }

  users[userIdx].password = newPassword;
  writeJSON(USERS_FILE, users);

  res.json({ success: true, message: 'Tu contraseña ha sido actualizada con éxito.' });
});

// Change user activation state (FLET-2025 or code)
router.post('/auth/activate', (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    res.status(400).json({ error: 'Datos incompletos.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  if (code !== 'FLET-2025') {
    res.status(400).json({ error: 'Código incorrecto.' });
    return;
  }

  const users = readJSON(USERS_FILE, []);
  const userIdx = users.findIndex((u: any) => u.email === cleanEmail);
  if (userIdx === -1) {
    res.status(404).json({ error: 'Usuario no encontrado.' });
    return;
  }

  users[userIdx].activated = true;
  writeJSON(USERS_FILE, users);
  res.json({ success: true });
});

// ── ADMIN: AUTHORIZED EMAILS MANAGEMENT ─────────────

// Get the list of all authorized emails
router.get('/admin/authorized', (req, res) => {
  const requester = req.query.requesterEmail as string;
  if (!requester || requester.toLowerCase() !== adminEmail) {
    res.status(403).json({ error: 'No tenés permisos de administrador.' });
    return;
  }
  res.json({ authorizedEmails });
});

// Add an email to authorized list
router.post('/admin/authorized', (req, res) => {
  const { requesterEmail, newEmail } = req.body;
  if (!requesterEmail || requesterEmail.toLowerCase() !== adminEmail) {
    res.status(403).json({ error: 'No tenés permisos de administrador.' });
    return;
  }
  if (!newEmail) {
    res.status(400).json({ error: 'Falta especificar el correo electrónico.' });
    return;
  }

  const cleanNew = newEmail.trim().toLowerCase();
  if (!authorizedEmails.includes(cleanNew)) {
    authorizedEmails.push(cleanNew);
    writeJSON(AUTHORIZED_FILE, authorizedEmails);
  }
  res.json({ success: true, authorizedEmails });
});

// Delete an email from authorized list
router.delete('/admin/authorized', (req, res) => {
  const requester = req.query.requesterEmail as string;
  const emailToRemove = req.query.email as string;

  if (!requester || requester.toLowerCase() !== adminEmail) {
    res.status(403).json({ error: 'No tenés permisos de administrador.' });
    return;
  }
  if (!emailToRemove) {
    res.status(400).json({ error: 'Falta especificar el correo electrónico.' });
    return;
  }

  const cleanRemove = emailToRemove.trim().toLowerCase();
  if (cleanRemove === adminEmail) {
    res.status(400).json({ error: 'No podés desautorizar tu propio correo de administrador.' });
    return;
  }

  authorizedEmails = authorizedEmails.filter((e: string) => e !== cleanRemove);
  writeJSON(AUTHORIZED_FILE, authorizedEmails);
  res.json({ success: true, authorizedEmails });
});

// ── MUDANZAS CONTROLLER ────────────────────────────

// Get all fletes / mudanzas
router.get('/mudanzas', (req, res) => {
  const userEmail = (req.query.userEmail as string || '').trim().toLowerCase();
  if (!userEmail) {
    res.status(400).json({ error: 'Falta especificar el correo del usuario.' });
    return;
  }

  const mudanzas = readJSON(MUDANZAS_FILE, []);
  
  // If request is from admin, return everything so they can supervise
  if (userEmail === adminEmail) {
    res.json({ mudanzas });
  } else {
    // Regular users only see their own moving jobs they created
    const filtered = mudanzas.filter((m: any) => m.userEmail === userEmail);
    res.json({ mudanzas: filtered });
  }
});

// Save a flete
router.post('/mudanzas', (req, res) => {
  const { userEmail, mudanza } = req.body;
  if (!userEmail || !mudanza) {
    res.status(400).json({ error: 'Faltan completar datos del flete.' });
    return;
  }

  const cleanEmail = userEmail.trim().toLowerCase();
  const mudanzas = readJSON(MUDANZAS_FILE, []);

  const freshMudanza = {
    ...mudanza,
    id: Date.now(),
    userEmail: cleanEmail,
    createdAt: new Date().toISOString()
  };

  mudanzas.push(freshMudanza);
  writeJSON(MUDANZAS_FILE, mudanzas);
  res.json({ success: true, mudanza: freshMudanza });
});

// Sync local fletes batch for a user
router.post('/mudanzas/sync', (req, res) => {
  const { userEmail, mudanzas: localMudanzas } = req.body;
  if (!userEmail) {
    res.status(400).json({ error: 'Falta especificar el correo del usuario.' });
    return;
  }
  const cleanEmail = userEmail.trim().toLowerCase();
  
  // Read existing server-side mudanzas
  const allMudanzas = readJSON(MUDANZAS_FILE, []);
  
  // Filter out any existing server mudanzas for this specific user
  const otherUsersMudanzas = allMudanzas.filter((m: any) => m.userEmail !== cleanEmail && m.userEmail !== undefined);
  
  // Clean and prepare the list from the client
  const updatedLocal = (localMudanzas || []).map((m: any) => ({
    ...m,
    userEmail: cleanEmail
  }));
  
  // Merge the fletes of this user with the other users' fletes
  const merged = [...otherUsersMudanzas, ...updatedLocal];
  writeJSON(MUDANZAS_FILE, merged);
  
  res.json({ success: true, mudanzas: updatedLocal });
});

// Update status
router.put('/mudanzas/:id/status', (req, res) => {
  const id = parseInt(req.params.id);
  const { status, userEmail } = req.body;
  if (!status || !userEmail) {
    res.status(400).json({ error: 'Datos incompletos.' });
    return;
  }

  const cleanEmail = userEmail.trim().toLowerCase();
  const mudanzas = readJSON(MUDANZAS_FILE, []);
  const idx = mudanzas.findIndex((m: any) => m.id === id);

  if (idx === -1) {
    res.status(404).json({ error: 'Flete no encontrado.' });
    return;
  }

  // Security check: must be owner or admin
  if (mudanzas[idx].userEmail !== cleanEmail && cleanEmail !== adminEmail) {
    res.status(403).json({ error: 'No tenés permisos para modificar este flete.' });
    return;
  }

  mudanzas[idx].estado = status;
  writeJSON(MUDANZAS_FILE, mudanzas);
  res.json({ success: true, mudanza: mudanzas[idx] });
});

// Delete flete
router.delete('/mudanzas/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const userEmail = (req.query.userEmail as string || '').trim().toLowerCase();

  if (!userEmail) {
    res.status(400).json({ error: 'Falta especificar el correo.' });
    return;
  }

  const mudanzas = readJSON(MUDANZAS_FILE, []);
  const idx = mudanzas.findIndex((m: any) => m.id === id);

  if (idx === -1) {
    res.status(404).json({ error: 'Flete no encontrado.' });
    return;
  }

  // Security check: must be owner or admin
  if (mudanzas[idx].userEmail !== userEmail && userEmail !== adminEmail) {
    res.status(403).json({ error: 'No tenés permisos para eliminar este flete.' });
    return;
  }

  const updated = mudanzas.filter((m: any) => m.id !== id);
  writeJSON(MUDANZAS_FILE, updated);
  res.json({ success: true });
});

// Reset database for a user
router.post('/mudanzas/reset', (req, res) => {
  const { userEmail } = req.body;
  if (!userEmail) {
    res.status(400).json({ error: 'Datos incompletos.' });
    return;
  }

  const cleanEmail = userEmail.trim().toLowerCase();
  const mudanzas = readJSON(MUDANZAS_FILE, []);

  let updated;
  if (cleanEmail === adminEmail) {
    // If admin resets, clear everything
    updated = [];
  } else {
    // Regular user clears only their own fletes
    updated = mudanzas.filter((m: any) => m.userEmail !== cleanEmail);
  }

  writeJSON(MUDANZAS_FILE, updated);
  res.json({ success: true });
});

// Mount the API Router under both prefixes to be completely robust
app.use('/api', router);
app.use('/', router);

export { app as apiApp };
export default app;
