/* ==========================================================================
   CMS Jant Personel Yönetim Sistemi – Full & Flawless v3.0
   ========================================================================== */

// ─────────────────────────────────────────────
// Global State
// ─────────────────────────────────────────────
const appData = {
    personnel: [],
    logs: [],
    leaves: [],
    bonuses: [],
    announcements: [],
    shifts: [],
    duties: [],
    departments: []
};
let isLoggedIn = false;

// ─────────────────────────────────────────────
// Boot
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', boot);

async function boot() {
    startClock();
    renderCalendar();
    await loadAllData();
    setupNav();
    setupForms();
    setupMisc();
    showLogin();
}

// ─────────────────────────────────────────────
// Data Layer
// ─────────────────────────────────────────────
async function loadAllData() {
    try {
        await initDB();
        const stores = ['personnel','logs','leaves','bonuses','announcements','shifts','duties','departments'];
        const results = await Promise.all(stores.map(s => getAllData(s)));
        stores.forEach((s, i) => { appData[s] = results[i] || []; });
    } catch(e) { console.error('loadAllData hatası:', e); }
}

async function saveRecord(store, record) {
    appData[store].push(record);
    await putData(store, record);
}

async function removeRecord(store, id) {
    appData[store] = appData[store].filter(r => r.id !== id);
    await deleteData(store, id);
}

async function updateRecord(store, record) {
    const idx = appData[store].findIndex(r => r.id === record.id);
    if(idx > -1) appData[store][idx] = record;
    await putData(store, record);
}

async function clearAllData() {
    if(!confirm('TÜM VERİLERİ SİLMEK İSTEDİĞİNİZE EMİN MİSİNİZ?')) return;
    const stores = ['personnel','logs','leaves','bonuses','announcements','shifts','duties','departments'];
    for(const s of stores) {
        await clearStore(s);
        appData[s] = [];
    }
    alert('Sistem sıfırlandı.');
    window.location.reload();
}

// ─────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────
function showLogin() {
    get('login-screen').classList.add('active');
    get('dashboard-screen').classList.remove('active');
}

async function showDashboard() {
    get('login-screen').classList.remove('active');
    get('dashboard-screen').classList.add('active');
    await ensureDefaultDepts();
    refreshAll();
    toast('Hoş geldiniz, Yönetici');
}

function handleLogin(e) {
    if(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const user = val('username');
    const pass = val('password');
    
    console.log('Login attempt:', user);

    if(user === 'admin' && pass === 'cms123') {
        isLoggedIn = true;
        showDashboard();
    } else {
        const err = get('login-error');
        if(err) { 
            err.innerText = 'Kullanıcı adı veya şifre hatalı!'; 
            err.classList.add('shake');
            setTimeout(()=> {
                err.innerText='';
                err.classList.remove('shake');
            }, 3000); 
        }
    }
}
window.handleLogin = handleLogin;

function handleLogout() {
    isLoggedIn = false;
    showLogin();
}

// ─────────────────────────────────────────────
// Navigation Setup
// ─────────────────────────────────────────────
function setupNav() {
    document.querySelectorAll('.sidebar-nav li').forEach(li => {
        li.addEventListener('click', () => {
            document.querySelectorAll('.sidebar-nav li').forEach(n => n.classList.remove('active'));
            li.classList.add('active');
            const tgt = li.dataset.target;
            document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
            const section = get(tgt);
            if(section) section.classList.add('active');
            const title = get('current-page-title');
            if(title) title.innerText = li.innerText.trim();
            if(tgt === 'dbviewer-view') renderDBViewer('personnel');
            if(tgt === 'reports-view') generateReports();
            if(tgt === 'departments-view') renderDepartments();
        });
    });
    // Set first nav active
    const first = document.querySelector('.sidebar-nav li');
    if(first) first.classList.add('active');
}

// ─────────────────────────────────────────────
// Forms Setup
// ─────────────────────────────────────────────
function setupForms() {
    on('login-form',            'submit', handleLogin);
    on('btn-logout',            'click',  handleLogout);
    on('add-personnel-form',    'submit', addPersonnel);
    on('edit-personnel-form',   'submit', editPersonnel);
    on('add-leave-form',        'submit', addLeave);
    on('add-bonus-form',        'submit', addBonus);
    on('add-announcement-form', 'submit', addAnnouncement);
    on('add-shift-form',        'submit', addShift);
    on('add-duty-form',         'submit', addDuty);
    on('add-dept-form',         'submit', addDept);
    on('btn-clock-in',          'click',  () => logAttendance('GİRİŞ'));
    on('btn-clock-out',         'click',  () => logAttendance('ÇIKIŞ'));
    on('btn-calculate-salary',  'click',  calculateSalary);
    on('search-personnel',      'input',  e => renderPersonnelTable(e.target.value));
    on('prev-month',            'click',  () => { calDate.setMonth(calDate.getMonth()-1); renderCalendar(); });
    on('next-month',            'click',  () => { calDate.setMonth(calDate.getMonth()+1); renderCalendar(); });
    on('toggle-password',       'click',  togglePass);
    on('db-search',             'input',  e => filterDB(e.target.value));
    on('btn-db-refresh',        'click',  () => renderDBViewer(dbActiveStore));
    on('btn-refresh-dashboard', 'click',  refreshDashboard);
    on('btn-clear-data',        'click',  clearAllData);
    document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', e => { if(e.target === o) closeModal(o.id); }));
}

function setupMisc() {}

// ─────────────────────────────────────────────
// Master Refresh
// ─────────────────────────────────────────────
function refreshAll() {
    refreshDashboard();
    renderPersonnelTable();
    fillSelects();
    renderLogsTable();
    renderLeaveTable();
    renderBonusTable();
    renderAnnouncements();
    renderShiftTable();
    renderDutyTable();
    renderDepartments();
}

// ─────────────────────────────────────────────
// Dashboard
// ─────────────────────────────────────────────
function refreshDashboard() {
    animate('stat-total-personnel', appData.personnel.length);
    animate('stat-departments', new Set(appData.personnel.map(p => p.dept)).size);
    const today = new Date().toLocaleDateString('tr-TR');
    const todaySet = new Set();
    appData.logs.forEach(l => {
        if(l.type === 'GİRİŞ' && new Date(l.timestamp).toLocaleDateString('tr-TR') === today) todaySet.add(l.personnelId);
    });
    animate('stat-active-today', todaySet.size);
    renderActivity();
}

function renderActivity() {
    const list = get('dashboard-activity-list');
    if(!list) return;
    if(!appData.logs.length) { list.innerHTML = '<p class="empty-state">Henüz hareket bulunmuyor.</p>'; return; }
    list.innerHTML = appData.logs.slice(0,5).map(l => `
        <div class="act-item">
            <div class="act-icon ${l.type==='GİRİŞ'?'in':'out'}"><i class="fa-solid ${l.type==='GİRİŞ'?'fa-arrow-right-to-bracket':'fa-arrow-right-from-bracket'}"></i></div>
            <div class="act-details"><strong>${l.personnelName}</strong><span>${l.type} yapıldı</span></div>
            <div class="act-time">${new Date(l.timestamp).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}</div>
        </div>`).join('');
}

// ─────────────────────────────────────────────
// Personnel
// ─────────────────────────────────────────────
function renderPersonnelTable(filter = '') {
    const tbody = get('personnel-table-body');
    if(!tbody) return;
    const badge = get('personnel-count-badge');
    const list = filter
        ? appData.personnel.filter(p => [p.name,p.dept,p.id].some(v=>(v||'').toLowerCase().includes(filter.toLowerCase())))
        : appData.personnel;
    if(badge) badge.innerText = appData.personnel.length;
    if(!list.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;opacity:.5;">Kayıt bulunamadı.</td></tr>`;
        return;
    }
    tbody.innerHTML = list.map(p => `
        <tr>
            <td><strong style="color:var(--clr-primary-cms)">${p.id}</strong></td>
            <td>${p.name}</td>
            <td><span class="badge badge-dept">${p.dept}</span></td>
            <td>${Number(p.rate).toFixed(2)} ₺/Saat</td>
            <td>${new Date(p.dateAdded).toLocaleDateString('tr-TR')}</td>
            <td style="display:flex;gap:.4rem">
                <button class="btn-sm" onclick="openEditModal('${p.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-sm" style="color:var(--clr-danger)" onclick="deletePersonnel('${p.id}')"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        </tr>`).join('');
}

async function addPersonnel(e) {
    e.preventDefault();
    const p = {
        id: 'CMS-' + Math.random().toString(36).substr(2,5).toUpperCase(),
        name: val('new-name'),
        dept: val('new-dept'),
        rate: parseFloat(val('new-rate')) || 0,
        dateAdded: new Date().toISOString()
    };
    await saveRecord('personnel', p);
    closeModal('add-personnel-modal');
    refreshAll();
    toast('Personel eklendi: ' + p.name);
}

window.openEditModal = function(id) {
    const p = appData.personnel.find(x => x.id === id);
    if(!p) return;
    setVal('edit-id', p.id);
    setVal('edit-name', p.name);
    setVal('edit-dept', p.dept);
    setVal('edit-rate', p.rate);
    openModal('edit-personnel-modal');
};

async function editPersonnel(e) {
    e.preventDefault();
    const id = val('edit-id');
    const p = appData.personnel.find(x => x.id === id);
    if(!p) return;
    p.dept = val('edit-dept');
    p.rate = parseFloat(val('edit-rate')) || 0;
    await updateRecord('personnel', p);
    closeModal('edit-personnel-modal');
    refreshAll();
}

window.deletePersonnel = async function(id) {
    if(!confirm('Personeli silmek istediğinize emin misiniz?')) return;
    await removeRecord('personnel', id);
    refreshAll();
};

// ─────────────────────────────────────────────
// Selects
// ─────────────────────────────────────────────
function fillSelects() {
    const pIds = ['att-personnel-select','salary-personnel-select','leave-personnel-select','bonus-personnel-select','shift-personnel-select','duty-personnel-select'];
    const pOpts = '<option value="">-- Personel Seçin --</option>' + appData.personnel.map(p => `<option value="${p.id}">${p.id} – ${p.name}</option>`).join('');
    pIds.forEach(id => { const el = get(id); if(el) el.innerHTML = pOpts; });

    const dIds = ['new-dept', 'edit-dept'];
    const dOpts = appData.departments.map(d => `<option value="${d.name}">${d.name}</option>`).join('');
    dIds.forEach(id => { const el = get(id); if(el) el.innerHTML = dOpts; });
}

// ─────────────────────────────────────────────
// Attendance
// ─────────────────────────────────────────────
async function logAttendance(type) {
    const id = val('att-personnel-select');
    if(!id) { toast('Personel seçin!', true); return; }
    const p = appData.personnel.find(x => x.id === id);
    const log = { id: 'LOG-'+Date.now(), personnelId: id, personnelName: p.name, dept: p.dept, type, timestamp: new Date().toISOString() };
    appData.logs.unshift(log);
    await putData('logs', log);
    refreshAll();
    toast(type + ' kaydedildi!');
}

function renderLogsTable() {
    const tbody = get('attendance-table-body');
    if(!tbody) return;
    tbody.innerHTML = appData.logs.map(l => {
        const d = new Date(l.timestamp);
        return `<tr>
            <td>${d.toLocaleDateString('tr-TR')}</td>
            <td><strong>${d.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}</strong></td>
            <td>${l.personnelName}<br><small style="opacity:.5">${l.personnelId}</small></td>
            <td>${l.dept}</td>
            <td><span class="badge ${l.type==='GİRİŞ'?'badge-in':'badge-out'}">${l.type}</span></td>
        </tr>`;
    }).join('') || `<tr><td colspan="5" style="text-align:center;padding:2rem;opacity:.5">Kayıt yok.</td></tr>`;
}

// ─────────────────────────────────────────────
// Leave
// ─────────────────────────────────────────────
async function addLeave(e) {
    e.preventDefault();
    const id = val('leave-personnel-select'); if(!id) { toast('Personel seçin!',true); return; }
    const p = appData.personnel.find(x=>x.id===id);
    const r = { id:'LV-'+Date.now(), personnelId:id, personnelName:p.name, type:val('leave-type'), start:val('leave-start'), end:val('leave-end') };
    await saveRecord('leaves', r);
    closeModal('add-leave-modal'); refreshAll();
}

function renderLeaveTable() {
    const tbody = get('leave-table-body'); if(!tbody) return;
    tbody.innerHTML = appData.leaves.map(l => `<tr>
        <td>${l.personnelName}</td><td>${l.type}</td><td>${l.start}</td><td>${l.end}</td>
        <td><span class="badge" style="background:var(--clr-success)">Onaylandı</span></td>
        <td><button class="btn-sm" onclick="del('leaves','${l.id}')"><i class="fa-solid fa-trash-can"></i></button></td>
    </tr>`).join('') || `<tr><td colspan="6" style="text-align:center;padding:2rem;opacity:.5">Kayıt yok.</td></tr>`;
}

// ─────────────────────────────────────────────
// Bonus
// ─────────────────────────────────────────────
async function addBonus(e) {
    e.preventDefault();
    const id = val('bonus-personnel-select'); if(!id) { toast('Personel seçin!',true); return; }
    const p = appData.personnel.find(x=>x.id===id);
    const r = { id:'BN-'+Date.now(), personnelId:id, personnelName:p.name, amount:parseFloat(val('bonus-amount'))||0, reason:val('bonus-reason'), date:new Date().toISOString() };
    await saveRecord('bonuses', r);
    closeModal('add-bonus-modal'); refreshAll();
}

function renderBonusTable() {
    const tbody = get('bonus-table-body'); if(!tbody) return;
    tbody.innerHTML = appData.bonuses.map(b => `<tr>
        <td>${b.personnelName}</td><td><strong>${Number(b.amount).toFixed(2)} ₺</strong></td>
        <td>${new Date(b.date).toLocaleDateString('tr-TR')}</td><td>${b.reason}</td>
        <td><button class="btn-sm" onclick="del('bonuses','${b.id}')"><i class="fa-solid fa-trash-can"></i></button></td>
    </tr>`).join('') || `<tr><td colspan="5" style="text-align:center;padding:2rem;opacity:.5">Kayıt yok.</td></tr>`;
}

// ─────────────────────────────────────────────
// Announcements
// ─────────────────────────────────────────────
async function addAnnouncement(e) {
    e.preventDefault();
    const r = { id:'ANN-'+Date.now(), title:val('ann-title'), content:val('ann-content'), type:val('ann-type'), date:new Date().toISOString() };
    appData.announcements.unshift(r);
    await putData('announcements', r);
    closeModal('add-announcement-modal'); refreshAll();
}

function renderAnnouncements() {
    const c = get('announcements-container'); if(!c) return;
    if(!appData.announcements.length) { c.innerHTML = '<p class="empty-state">Duyuru bulunmuyor.</p>'; return; }
    c.innerHTML = appData.announcements.map(a => `
        <div class="ann-card glass-panel stat-card" style="flex-direction:column;align-items:flex-start;">
            <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
                <span class="badge ${a.type==='Önemli'?'badge-out':'badge-dept'}">${a.type}</span>
                <small style="opacity:.5">${new Date(a.date).toLocaleDateString('tr-TR')}</small>
            </div>
            <h4 style="margin:.7rem 0 .3rem;color:var(--clr-primary-cms)">${a.title}</h4>
            <p style="font-size:.85rem;opacity:.6">${a.content}</p>
            <button class="btn-sm" style="margin-top:.8rem;align-self:flex-end" onclick="del('announcements','${a.id}')"><i class="fa-solid fa-trash-can"></i></button>
        </div>`).join('');
}

// ─────────────────────────────────────────────
// Shift
// ─────────────────────────────────────────────
async function addShift(e) {
    e.preventDefault();
    const id = val('shift-personnel-select'); if(!id) { toast('Personel seçin!',true); return; }
    const p = appData.personnel.find(x=>x.id===id);
    const r = { id:'SH-'+Date.now(), personnelId:id, personnelName:p.name, date:val('shift-date'), type:val('shift-type') };
    await saveRecord('shifts', r);
    closeModal('add-shift-modal'); refreshAll();
}

function renderShiftTable() {
    const tbody = get('shift-table-body'); if(!tbody) return;
    tbody.innerHTML = appData.shifts.map(s => `<tr>
        <td>${s.date}</td><td>${s.personnelName}</td>
        <td><span class="badge badge-dept">${s.type}</span></td>
        <td><button class="btn-sm" onclick="del('shifts','${s.id}')"><i class="fa-solid fa-trash-can"></i></button></td>
    </tr>`).join('') || `<tr><td colspan="4" style="text-align:center;padding:2rem;opacity:.5">Kayıt yok.</td></tr>`;
}

// ─────────────────────────────────────────────
// Duty
// ─────────────────────────────────────────────
async function addDuty(e) {
    e.preventDefault();
    const id = val('duty-personnel-select'); if(!id) { toast('Personel seçin!',true); return; }
    const p = appData.personnel.find(x=>x.id===id);
    const r = { id:'DT-'+Date.now(), personnelId:id, personnelName:p.name, date:val('duty-date'), location:val('duty-location') };
    await saveRecord('duties', r);
    closeModal('add-duty-modal'); refreshAll();
}

function renderDutyTable() {
    const tbody = get('duty-table-body'); if(!tbody) return;
    tbody.innerHTML = appData.duties.map(d => `<tr>
        <td>${d.date}</td><td>${d.personnelName}</td>
        <td><span class="badge badge-in">${d.location}</span></td>
        <td><button class="btn-sm" onclick="del('duties','${d.id}')"><i class="fa-solid fa-trash-can"></i></button></td>
    </tr>`).join('') || `<tr><td colspan="4" style="text-align:center;padding:2rem;opacity:.5">Kayıt yok.</td></tr>`;
}

// ─────────────────────────────────────────────
// Salary
// ─────────────────────────────────────────────
function calculateSalary() {
    const pId = val('salary-personnel-select'); if(!pId) { toast('Personel seçin!',true); return; }
    const p = appData.personnel.find(x=>x.id===pId);
    const startStr = val('salary-start-date'), endStr = val('salary-end-date');
    if(!startStr || !endStr) { toast('Tarih aralığı seçin!',true); return; }
    
    const start = new Date(startStr); start.setHours(0,0,0,0);
    const end = new Date(endStr); end.setHours(23,59,59,999);
    
    const logs = appData.logs
        .filter(l => l.personnelId === pId)
        .map(l => ({...l, dt: new Date(l.timestamp)}))
        .filter(l => l.dt >= start && l.dt <= end)
        .sort((a,b) => a.dt - b.dt);

    let totalMs = 0;
    let lastIn = null;

    logs.forEach(l => {
        if(l.type === 'GİRİŞ') {
            lastIn = l.dt;
        } else if(l.type === 'ÇIKIŞ' && lastIn) {
            totalMs += (l.dt - lastIn);
            lastIn = null;
        }
    });

    const hours = totalMs / 3600000;
    const totalWage = hours * (p.rate || 0);
    
    const bonuses = appData.bonuses
        .filter(b => b.personnelId === pId)
        .map(b => ({...b, dt: new Date(b.date)}))
        .filter(b => b.dt >= start && b.dt <= end)
        .reduce((sum, b) => sum + (b.amount || 0), 0);

    const grandTotal = totalWage + bonuses;

    get('salary-result-card')?.classList.remove('hidden');
    setText('res-name', p.name); 
    setText('res-dept', p.dept);
    setText('res-rate', (p.rate || 0).toFixed(2) + ' ₺');
    setText('res-period', `${start.toLocaleDateString('tr-TR')} - ${end.toLocaleDateString('tr-TR')}`);
    setText('res-hours', Math.floor(hours) + ' Saat ' + Math.round((hours % 1) * 60) + ' Dakika');
    setText('res-total', grandTotal.toFixed(2) + ' ₺');
    
    toast('Maaş hesaplandı');
}

window.loadDBViewer = function() {
    renderDBViewer(dbActiveStore);
};

// ─────────────────────────────────────────────
// Departments
// ─────────────────────────────────────────────
const DEFAULT_DEPTS = [
    { id:'DEPT-001', name:'Üretim',           code:'ÜRT', color:'#b8860b', desc:'Jant üretim hattı ve montaj' },
    { id:'DEPT-002', name:'Kalite Kontrol',   code:'KK',  color:'#1e90ff', desc:'Ürün kalite denetimi ve test' },
    { id:'DEPT-003', name:'Ar-Ge',            code:'ARG', color:'#9370db', desc:'Araştırma, geliştirme' },
    { id:'DEPT-004', name:'Lojistik',         code:'LOJ', color:'#20b2aa', desc:'Sevkiyat, depo ve dağıtım' },
    { id:'DEPT-005', name:'İnsan Kaynakları', code:'İK',  color:'#ff6347', desc:'Personel işlemleri ve eğitim' },
    { id:'DEPT-006', name:'Yönetim',          code:'YNT', color:'#ffd700', desc:'Üst yönetim ve idari işler' },
    { id:'DEPT-007', name:'IT',               code:'IT',  color:'#32cd32', desc:'Bilgi işlem ve yazılım' },
];

async function ensureDefaultDepts() {
    if(appData.departments.length > 0) return;
    for(const d of DEFAULT_DEPTS) {
        d.createdAt = new Date().toISOString();
        await putData('departments', d);
        appData.departments.push(d);
    }
}

async function addDept(e) {
    e.preventDefault();
    const r = { id:'DEPT-'+Date.now(), name:val('dept-name'), code:val('dept-code').toUpperCase(), color:get('dept-color')?.value||'#b8860b', desc:val('dept-desc'), createdAt:new Date().toISOString() };
    await saveRecord('departments', r);
    closeModal('add-dept-modal'); renderDepartments();
}

function renderDepartments() {
    const grid = get('departments-grid'); if(!grid) return;
    const badge = get('dept-count-badge'); if(badge) badge.innerText = appData.departments.length;
    if(!appData.departments.length) { grid.innerHTML = '<p class="empty-state" style="grid-column:1/-1">Departman yok.</p>'; return; }
    grid.innerHTML = appData.departments.map(d => {
        const cnt = appData.personnel.filter(p=>p.dept===d.name).length;
        return `<div class="dept-card glass-panel" style="border-left:3px solid ${d.color}">
            <div class="dept-card-header">
                <div style="background:${d.color}22;color:${d.color};border:1px solid ${d.color}55;border-radius:8px;padding:.3rem .8rem;font-weight:700">${d.code}</div>
                <button class="btn-sm" style="color:var(--clr-danger)" onclick="delDept('${d.id}')"><i class="fa-solid fa-trash-can"></i></button>
            </div>
            <h3 style="margin:.8rem 0 .3rem">${d.name}</h3>
            <p style="font-size:.85rem;opacity:.55;margin-bottom:.8rem">${d.desc||''}</p>
            <span style="font-size:.85rem"><i class="fa-solid fa-users" style="color:${d.color};margin-right:.3rem"></i>${cnt} personel</span>
        </div>`;
    }).join('');
}

window.delDept = async function(id) {
    if(!confirm('Departmanı silmek istediğinize emin misiniz?')) return;
    await removeRecord('departments', id); renderDepartments();
};

// ─────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────
window.generateReports = function() {
    setText('rpt-total-personnel', appData.personnel.length);
    setText('rpt-total-depts', new Set(appData.personnel.map(p=>p.dept)).size);
    setText('rpt-total-logs', appData.logs.length);
    setText('rpt-total-leaves', appData.leaves.length);
    setText('rpt-total-bonuses', appData.bonuses.reduce((s,b)=>s+(b.amount||0),0).toFixed(0)+' ₺');
    setText('rpt-total-duties', appData.duties.length);
    renderBarChart('rpt-dept-bars', deptCountMap(), ['#b8860b','#1e90ff','#9370db','#20b2aa','#ff6347','#ffd700','#32cd32'], 'kişi');
    renderBarChart('rpt-leave-breakdown', leaveTypeMap(), ['#b8860b','#1e90ff','#9370db','#ff6347'], 'kayıt');
    renderTopEmployees();
};

function deptCountMap() {
    const m = {}; appData.personnel.forEach(p => m[p.dept]=(m[p.dept]||0)+1); return m;
}
function leaveTypeMap() {
    const m = {}; appData.leaves.forEach(l => m[l.type]=(m[l.type]||0)+1); return m;
}

function renderBarChart(containerId, dataMap, colors, unit) {
    const c = get(containerId); if(!c) return;
    const entries = Object.entries(dataMap).sort((a,b)=>b[1]-a[1]);
    const max = entries.length ? entries[0][1] : 1;
    if(!entries.length) { c.innerHTML = '<p style="opacity:.4;font-size:.9rem">Veri yok.</p>'; return; }
    c.innerHTML = entries.map(([label,count],i) => `
        <div class="dept-bar-row">
            <span class="dept-bar-label">${label}</span>
            <div class="dept-bar-track"><div class="dept-bar-fill" style="width:${(count/max)*100}%;background:${colors[i%colors.length]}"></div></div>
            <span class="dept-bar-value">${count} ${unit}</span>
        </div>`).join('');
}

function renderTopEmployees() {
    const tbody = get('rpt-top-employees'); if(!tbody) return;
    const cnt = {}; appData.logs.forEach(l => cnt[l.personnelId]=(cnt[l.personnelId]||0)+1);
    const sorted = Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,c])=>{
        const p = appData.personnel.find(x=>x.id===id);
        return { name:p?.name||'Bilinmiyor', dept:p?.dept||'-', count:c };
    });
    if(!sorted.length) { tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;opacity:.4">Log kaydı yok.</td></tr>`; return; }
    tbody.innerHTML = sorted.map((e,i)=>`<tr>
        <td><strong style="color:var(--clr-primary-cms)">#${i+1}</strong></td>
        <td>${e.name}</td><td><span class="badge badge-dept">${e.dept}</span></td>
        <td><strong>${e.count}</strong></td><td><span class="badge badge-in">Aktif</span></td>
    </tr>`).join('');
}

// ─────────────────────────────────────────────
// DB VIEWER (Reads directly from appData – always up to date)
// ─────────────────────────────────────────────
let dbActiveStore = 'personnel';

const DB_COLS = {
    personnel:     { id:'ID', name:'Ad Soyad', dept:'Departman', rate:'₺/Saat', dateAdded:'Kayıt Tarihi' },
    departments:   { id:'ID', code:'Kod', name:'Departman', desc:'Açıklama', createdAt:'Oluşturulma' },
    logs:          { id:'ID', personnelName:'Personel', dept:'Departman', type:'Tür', timestamp:'Tarih/Saat' },
    leaves:        { id:'ID', personnelName:'Personel', type:'İzin Türü', start:'Başlangıç', end:'Bitiş' },
    bonuses:       { id:'ID', personnelName:'Personel', amount:'Tutar (₺)', reason:'Açıklama', date:'Tarih' },
    announcements: { id:'ID', title:'Başlık', type:'Tür', content:'İçerik', date:'Tarih' },
    shifts:        { id:'ID', personnelName:'Personel', date:'Tarih', type:'Vardiya' },
    duties:        { id:'ID', personnelName:'Personel', date:'Tarih', location:'Konum' }
};

function renderDBViewer(store) {
    dbActiveStore = store;
    // highlight active tab
    document.querySelectorAll('.db-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.store === store);
    });
    paintDBTable(appData[store] || []);
}

function paintDBTable(data) {
    const thead = get('db-thead'), tbody = get('db-tbody'), countEl = get('db-record-count');
    if(!thead || !tbody) return;
    const cols = DB_COLS[dbActiveStore] || {};
    const keys = Object.keys(cols), labels = Object.values(cols);
    if(countEl) countEl.innerText = data.length + ' Kayıt';
    thead.innerHTML = `<tr>${labels.map(l=>`<th>${l}</th>`).join('')}<th>İşlem</th></tr>`;
    if(!data.length) { tbody.innerHTML = `<tr><td colspan="${keys.length+1}" style="text-align:center;padding:2rem;opacity:.4">Bu tabloda kayıt bulunamadı.</td></tr>`; return; }
    tbody.innerHTML = data.map(row => {
        const cells = keys.map(k => {
            let v = row[k] !== undefined ? row[k] : '–';
            if(typeof v==='string' && v.includes('T') && v.length>10 && !v.includes('DEPT-') && !v.includes('CMS-')) { try { v=new Date(v).toLocaleString('tr-TR'); } catch(_){} }
            if(k==='amount'||k==='rate') v = Number(v).toFixed(2)+' ₺';
            if(k==='type') { const cls=v==='GİRİŞ'?'badge-in':v==='ÇIKIŞ'?'badge-out':'badge-dept'; v=`<span class="badge ${cls}">${v}</span>`; }
            return `<td>${v}</td>`;
        }).join('');
        return `<tr>${cells}<td><button class="btn-sm" style="color:var(--clr-danger)" onclick="dbDel('${row.id}')"><i class="fa-solid fa-trash-can"></i></button></td></tr>`;
    }).join('');
}

function filterDB(q) {
    if(!q) { renderDBViewer(dbActiveStore); return; }
    const filtered = (appData[dbActiveStore]||[]).filter(row => Object.values(row).some(v=>String(v).toLowerCase().includes(q.toLowerCase())));
    paintDBTable(filtered);
}

window.dbDel = async function(id) {
    if(!confirm('Bu kaydı silmek istediğinize emin misiniz?')) return;
    await removeRecord(dbActiveStore, id);
    renderDBViewer(dbActiveStore);
    refreshAll();
    toast('Kayıt silindi.');
};

// ─────────────────────────────────────────────
// Generic delete (used in table rows)
// ─────────────────────────────────────────────
window.del = async function(store, id) {
    if(!confirm('Silmek istediğinize emin misiniz?')) return;
    await removeRecord(store, id);
    refreshAll();
};

// ─────────────────────────────────────────────
// Modal helpers
// ─────────────────────────────────────────────
window.openModal = function(id) {
    const el = get(id); if(!el) return;
    el.style.display='flex'; setTimeout(()=>el.classList.add('active'),10);
};
window.closeModal = function(id) {
    const el = get(id); if(!el) return;
    el.classList.remove('active');
    setTimeout(()=>{ el.style.display='none'; el.querySelector('form')?.reset(); }, 300);
};

// ─────────────────────────────────────────────
// Clock & Calendar
// ─────────────────────────────────────────────
function startClock() {
    const c=get('clock-display'), d=get('live-date');
    if(!c) return;
    const tick = () => {
        const now=new Date();
        c.innerText=now.toLocaleTimeString('tr-TR');
        if(d) d.innerText=now.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'});
    };
    tick(); setInterval(tick,1000);
}

let calDate = new Date();
function renderCalendar() {
    const grid=get('calendar-days'); if(!grid) return;
    grid.innerHTML='';
    const y=calDate.getFullYear(), m=calDate.getMonth();
    const first=new Date(y,m,1).getDay()||7;
    const days=new Date(y,m+1,0).getDate();
    const monthEl=get('calendar-month-year');
    if(monthEl) monthEl.innerText=new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric'}).format(calDate);
    for(let i=1;i<first;i++) grid.appendChild(Object.assign(document.createElement('div'),{className:'cal-empty'}));
    const today=new Date();
    for(let i=1;i<=days;i++) {
        const div=document.createElement('div');
        div.className='cal-day'+(i===today.getDate()&&m===today.getMonth()&&y===today.getFullYear()?' today':'');
        div.innerText=i; grid.appendChild(div);
    }
}

// ─────────────────────────────────────────────
// Misc Helpers
// ─────────────────────────────────────────────
function get(id)        { return document.getElementById(id); }
function val(id)        { return get(id)?.value || ''; }
function setVal(id,v)   { const el=get(id); if(el) el.value=v; }
function setText(id,v)  { const el=get(id); if(el) el.innerText=v; }
function on(id,ev,fn)   { get(id)?.addEventListener(ev,fn); }

function animate(id, end) {
    const el=get(id); if(!el) return;
    const start=parseInt(el.innerText)||0, dur=600;
    let t0=null;
    const step=ts=>{ if(!t0)t0=ts; const p=Math.min((ts-t0)/dur,1); el.innerText=Math.floor(p*(end-start)+start); if(p<1)requestAnimationFrame(step); };
    requestAnimationFrame(step);
}

function toast(msg, isErr=false) {
    let t=get('toast-msg');
    if(!t) { t=document.createElement('div'); t.id='toast-msg'; t.style.cssText='position:fixed;bottom:2rem;right:2rem;padding:.7rem 1.4rem;border-radius:10px;font-weight:600;font-size:.9rem;z-index:9999;transition:opacity .4s'; document.body.appendChild(t); }
    t.style.background=isErr?'#ef4444':'#D4AF37'; t.style.color=isErr?'#fff':'#000'; t.style.opacity='1'; t.innerText=msg;
    clearTimeout(t._timer); t._timer=setTimeout(()=>t.style.opacity='0',3000);
}

function togglePass() {
    const p=get('password'); if(!p) return;
    p.type=p.type==='password'?'text':'password';
    get('toggle-pass-icon')?.classList.toggle('fa-eye');
    get('toggle-pass-icon')?.classList.toggle('fa-eye-slash');
}
