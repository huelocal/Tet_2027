// ===== CẤU HÌNH FIREBASE THẬT (cham-lo-tet-hue-2027) =====
const firebaseConfig = {
  apiKey: "AIzaSyASSy2RHTTAUgwomPvqjDyS_cyNQlTsrok",
  authDomain: "cham-lo-tet-hue-2027.firebaseapp.com",
  databaseURL: "https://cham-lo-tet-hue-2027-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "cham-lo-tet-hue-2027",
  storageBucket: "cham-lo-tet-hue-2027.firebasestorage.app",
  messagingSenderId: "520651134215",
  appId: "1:520651134215:web:654e41e647b92df53861a2"
};

const STORAGE_KEY = 'congdoan_tet_2027_data';
const SESSION_KEY = 'congdoan_tet_2027_session';

const HAS_FIREBASE_CONFIG =
  typeof firebase !== 'undefined' &&
  firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.includes('DAN_API_KEY') &&
  firebaseConfig.databaseURL &&
  !firebaseConfig.databaseURL.includes('DAN_PROJECT_ID');

let rtdb = null;
if (HAS_FIREBASE_CONFIG) {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    rtdb = firebase.database();
  } catch (err) {
    console.warn('Chưa khởi tạo được Firebase, tạm dùng localStorage:', err);
    rtdb = null;
  }
}

const HUE_UNITS = [
  { username: 'CD_THUANHOA_01', fullName: 'Cán bộ Công đoàn Phường Thuận Hoá', unit: 'Công đoàn Phường Thuận Hoá' },
  { username: 'CD_PHUXUAN_02',  fullName: 'Cán bộ Công đoàn Phường Phú Xuân',  unit: 'Công đoàn Phường Phú Xuân' },
  { username: 'CD_ANCUU_03',    fullName: 'Cán bộ Công đoàn Phường An Cựu',    unit: 'Công đoàn Phường An Cựu' },
  { username: 'CD_VYDA_04',     fullName: 'Cán bộ Công đoàn Phường Vỹ Dạ',     unit: 'Công đoàn Phường Vỹ Dạ' },
  { username: 'CD_HUONGTRA_05', fullName: 'Cán bộ Công đoàn Phường Hương Trà', unit: 'Công đoàn Phường Hương Trà' },
  { username: 'TCT_SO1_06',     fullName: 'Cán bộ Tổ công tác Số 1',           unit: 'Tổ công tác Số 1' },
  { username: 'TCT_SO2_07',     fullName: 'Cán bộ Tổ công tác Số 2',           unit: 'Tổ công tác Số 2' },
  { username: 'TCT_SO3_08',     fullName: 'Cán bộ Tổ công tác Số 3',           unit: 'Tổ công tác Số 3' },
  { username: 'TCT_SO4_09',     fullName: 'Cán bộ Tổ công tác Số 4',           unit: 'Tổ công tác Số 4' }
];

function toAsciiSlug(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const ACCOUNTS = [
  ...HUE_UNITS.map(u => ({
    username: u.username,
    password: '123456',
    role: 'cdcs',
    fullName: u.fullName,
    unit: u.unit
  })),
  {
    username: 'HUE_TP01',
    password: '123456',
    role: 'thanhpho',
    fullName: 'Cán bộ điều hành TP. Huế',
    unit: 'TP. Huế'
  }
];

const ALL_UNITS = ACCOUNTS.filter(a => a.role === 'cdcs').map(a => a.unit);

const defaultData = {
  gift: [],
  trip: []
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function authenticateUser(username, password) {
  const u = (username || '').trim().toUpperCase();
  const p = (password || '').trim();
  const found = ACCOUNTS.find(acc => acc.username.toUpperCase() === u && acc.password === p);
  if (!found) return null;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(found));
  return found;
}

function requireAuth(expectedRole) {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) {
    window.location.replace('index.html');
    return null;
  }
  try {
    const user = JSON.parse(raw);
    if (expectedRole && user.role !== expectedRole) {
      window.location.replace(user.role === 'cdcs' ? 'cdcs.html' : 'thanhpho.html');
      return null;
    }
    return user;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.replace('index.html');
    return null;
  }
}

function logoutSystem() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.replace('index.html');
}

function loadLocalDB() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || JSON.parse(JSON.stringify(defaultData));
  } catch {
    return JSON.parse(JSON.stringify(defaultData));
  }
}

function saveLocalDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function snapshotToArray(val) {
  if (!val) return [];
  return Object.entries(val).map(([key, item]) => ({ ...item, id: key }));
}

const localListeners = [];
function notifyLocal() {
  const db = loadLocalDB();
  localListeners.forEach(fn => fn(db));
}

function subscribeDB(onUpdate) {
  if (rtdb) {
    const state = { gift: [], trip: [] };
    rtdb.ref('gift').on('value', snap => {
      state.gift = snapshotToArray(snap.val());
      onUpdate({ gift: state.gift, trip: state.trip });
    });
    rtdb.ref('trip').on('value', snap => {
      state.trip = snapshotToArray(snap.val());
      onUpdate({ gift: state.gift, trip: state.trip });
    });
  } else {
    localListeners.push(onUpdate);
    onUpdate(loadLocalDB());
  }
}

async function addRecordFB(tab, record) {
  if (rtdb) {
    return rtdb.ref(tab).push({ ...record, createdAt: Date.now() });
  }
  const db = loadLocalDB();
  db[tab].push({ ...record, id: String(Date.now()), createdAt: Date.now() });
  saveLocalDB(db);
  notifyLocal();
}

async function bulkAddRecordsFB(tab, records) {
  if (rtdb) {
    const updates = {};
    const now = Date.now();
    records.forEach(r => {
      const newKey = rtdb.ref(tab).push().key;
      updates[`${tab}/${newKey}`] = { ...r, createdAt: now };
    });
    return rtdb.ref().update(updates);
  }
  const db = loadLocalDB();
  const now = Date.now();
  records.forEach((r, idx) => {
    db[tab].push({ ...r, id: `${now}_${idx}`, createdAt: now });
  });
  saveLocalDB(db);
  notifyLocal();
}

async function deleteRecordFB(tab, id) {
  if (rtdb) {
    return rtdb.ref(`${tab}/${id}`).remove();
  }
  const db = loadLocalDB();
  db[tab] = db[tab].filter(r => String(r.id) !== String(id));
  saveLocalDB(db);
  notifyLocal();
}

function dupKey(r) {
  return `${(r.cccd || '').trim()}_${(r.dob || '').trim()}`;
}

function getDuplicateCounts(db) {
  const counts = {};
  [...db.gift, ...db.trip].forEach(r => {
    const k = dupKey(r);
    if (k !== '_') counts[k] = (counts[k] || 0) + 1;
  });
  return counts;
}
