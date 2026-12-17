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

const HUE_WARDS = [
  'Phú Hội', 'Vĩnh Ninh', 'Phú Nhuận', 'Thuận Hòa', 'Tây Lộc',
  'Phú Hậu', 'Đúc', 'Thủy Biều', 'Hương Sơ', 'An Cựu',
  'An Đông', 'An Tây', 'Trường An', 'Phước Vĩnh', 'Vỹ Dạ',
  'Hương Long', 'Kim Long', 'Thủy Xuân', 'Hương An', 'Thủy Dương',
  'Thủy Phương', 'Phú Bài', 'Hương Thủy', 'Hương Trà', 'Tứ Hạ'
];

function makeWardCode(wardName, index) {
  const slug = wardName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return `P_${slug || 'WARD'}_${String(index + 1).padStart(2, '0')}`;
}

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
  ...HUE_WARDS.map((ward, idx) => ({
    username: makeWardCode(ward, idx),
    password: '123456',
    role: 'cdcs',
    fullName: `Cán bộ Phường ${ward}`,
    unit: `Phường ${ward} - TP. Huế`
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
  gift: [
    { id: '1', name: 'Nguyễn Văn An', dob: '1990-05-12', cccd: '048090001234', unit: 'Phường Phú Hội - TP. Huế', note: 'Khó khăn đột xuất', bank: '1023456789 - VCB' },
    { id: '2', name: 'Trần Thị Bình', dob: '1988-11-20', cccd: '048188005678', unit: 'Phường An Cựu - TP. Huế', note: 'Thu nhập thấp', bank: '9988776655 - BIDV' }
  ],
  trip: [
    { id: '101', name: 'Nguyễn Văn An', dob: '1990-05-12', cccd: '048090001234', unit: 'Phường Vỹ Dạ - TP. Huế', phone: '0905111222', relative: '1 vợ', route: 'Huế - Nghệ An', pickup: 'Bến xe phía Bắc Huế', time: '2027-02-02 06:00' }
  ]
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