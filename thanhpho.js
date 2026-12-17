let currentUser = null;
let db = { gift: [], trip: [] };
let currentTab = 'gift';

function switchTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderAll();
}

function getFilteredRows() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const status = document.getElementById('statusFilter').value;
  const dupCounts = getDuplicateCounts(db);

  return db[currentTab].filter(r => {
    const isDup = dupCounts[dupKey(r)] > 1;
    if (status === 'DUP' && !isDup) return false;
    if (status === 'OK' && isDup) return false;
    if (!q) return true;
    return `${r.name} ${r.cccd} ${r.unit}`.toLowerCase().includes(q);
  });
}

function renderTable() {
  const head = document.getElementById('tableHead');
  const body = document.getElementById('tableBody');
  const rows = getFilteredRows();
  const dupCounts = getDuplicateCounts(db);

  if (currentTab === 'gift') {
    head.innerHTML = `<tr><th>STT</th><th>Đơn vị</th><th>Họ và tên</th><th>Ngày sinh</th><th>CCCD</th><th>Hoàn cảnh</th><th>STK Ngân hàng</th><th>Trạng thái</th></tr>`;
    body.innerHTML = rows.map((r, i) => {
      const isDup = dupCounts[dupKey(r)] > 1;
      return `<tr class="${isDup ? 'dup-row' : ''}">
        <td>${i + 1}</td>
        <td>${escapeHtml(r.unit)}</td>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${escapeHtml(r.dob)}</td>
        <td>${escapeHtml(r.cccd)}</td>
        <td>${escapeHtml(r.note || '-')}</td>
        <td>${escapeHtml(r.bank || '-')}</td>
        <td>${isDup ? '<span class="badge badge-dup">⚠ Trùng lặp</span>' : '<span class="badge badge-ok">Hợp lệ</span>'}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="8" style="text-align:center;color:#64748b;">Không có dữ liệu phù hợp</td></tr>';
  } else {
    head.innerHTML = `<tr><th>STT</th><th>Đơn vị</th><th>Họ và tên</th><th>Ngày sinh</th><th>CCCD</th><th>SĐT</th><th>Hành trình</th><th>Điểm đón</th><th>Trạng thái</th></tr>`;
    body.innerHTML = rows.map((r, i) => {
      const isDup = dupCounts[dupKey(r)] > 1;
      return `<tr class="${isDup ? 'dup-row' : ''}">
        <td>${i + 1}</td>
        <td>${escapeHtml(r.unit)}</td>
        <td><strong>${escapeHtml(r.name)}</strong></td>
        <td>${escapeHtml(r.dob)}</td>
        <td>${escapeHtml(r.cccd)}</td>
        <td>${escapeHtml(r.phone || '-')}</td>
        <td>${escapeHtml(r.route || '-')}</td>
        <td>${escapeHtml(r.pickup || '-')}</td>
        <td>${isDup ? '<span class="badge badge-dup">⚠ Trùng lặp</span>' : '<span class="badge badge-ok">Hợp lệ</span>'}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="9" style="text-align:center;color:#64748b;">Không có dữ liệu phù hợp</td></tr>';
  }
}

function renderAll() {
  if (!currentUser) return;
  const dupCounts = getDuplicateCounts(db);
  const totalDup = [...db.gift, ...db.trip].filter(r => dupCounts[dupKey(r)] > 1).length;
  const units = new Set([...db.gift, ...db.trip].map(r => r.unit));

  document.getElementById('statGift').innerText = db.gift.length;
  document.getElementById('statTrip').innerText = db.trip.length;
  document.getElementById('statDup').innerText = totalDup;
  document.getElementById('statUnits').innerText = `${units.size} / ${ALL_UNITS.length}`;
  renderTable();
}

function exportAllExcel() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(getFilteredRows()), 'TongHopTP_Hue');
  XLSX.writeFile(wb, `TongHop_ToanTP_Hue_${currentTab}.xlsx`);
}

(function initPage() {
  currentUser = requireAuth('thanhpho');
  if (!currentUser) return;
  document.getElementById('userBadge').innerText = `${currentUser.username} • ${currentUser.fullName}`;
  subscribeDB(nextDB => {
    db = nextDB;
    renderAll();
  });
})();
