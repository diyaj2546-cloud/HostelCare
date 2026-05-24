/* =========================================================
   HostelCare — script.js
   Full Supabase-backed hostel management system
   ========================================================= */

'use strict';

// ─── 1. SUPABASE CLIENT ──────────────────────────────────────────────────────

let supabase = null;

function initSupabase(url, key) {
  supabase = window.supabase.createClient(url, key);
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
  updateDbBadge(true);
}

function tryAutoConnectSupabase() {
  const url = localStorage.getItem('sb_url');
  const key = localStorage.getItem('sb_key');
  if (url && key) { initSupabase(url, key); }
}

function updateDbBadge(connected) {
  const badge = document.getElementById('db-status-badge');
  if (!badge) return;
  badge.textContent = connected ? 'Supabase' : 'Local';
  badge.style.background = connected ? '#D1FAE5' : '#E5E7EB';
  badge.style.color = connected ? '#065F46' : '#6B7280';
}

// ─── 2. DB CONFIG MODAL ──────────────────────────────────────────────────────

function openDbConfigModal() {
  const url = localStorage.getItem('sb_url') || '';
  const key = localStorage.getItem('sb_key') || '';
  document.getElementById('db-url').value = url;
  document.getElementById('db-key').value = key;
  document.getElementById('db-config-modal').classList.remove('hidden');
}

function closeDbConfigModal() {
  document.getElementById('db-config-modal').classList.add('hidden');
}

function saveDbConfig(e) {
  e.preventDefault();
  const url = document.getElementById('db-url').value.trim();
  const key = document.getElementById('db-key').value.trim();
  if (!url || !key) return showToast('Please enter both URL and key.', 'error');
  initSupabase(url, key);
  showToast('Supabase connected! Syncing data...', 'success');
  closeDbConfigModal();
  if (currentUser) { refreshAllData(); }
}

// ─── 3. APP STATE ────────────────────────────────────────────────────────────

let currentUser = null;
let allComplaints = [];
let allOutpasses = [];
let allCleanings = [];
let allVisitors = [];
let allInventory = [];
let allUsers = [];
let donutChart = null;
let barChart = null;

// ─── 4. GEOGRAPHY DATA ───────────────────────────────────────────────────────

const geoData = {
  'Maharashtra': {
    'Mumbai': ['IIT Bombay', 'NMIMS', 'Mumbai University', 'Other'],
    'Pune': ['Symbiosis', 'MIT Pune', 'Savitribai Phule Pune University', 'Other'],
    'Nagpur': ['VNIT Nagpur', 'RTM Nagpur University', 'Other'],
  },
  'Karnataka': {
    'Bengaluru': ['IISc', 'Manipal University', 'Christ University', 'BMSCE', 'Other'],
    'Mysuru': ['University of Mysore', 'NIE Mysuru', 'Other'],
  },
  'Tamil Nadu': {
    'Chennai': ['IIT Madras', 'Anna University', 'Loyola College', 'Other'],
    'Coimbatore': ['PSG Tech', 'CIT', 'Other'],
  },
  'Delhi': {
    'New Delhi': ['IIT Delhi', 'DU North Campus', 'Jamia Millia', 'Other'],
  },
  'Telangana': {
    'Hyderabad': ['BITS Pilani Hyderabad', 'UoH', 'CBIT', 'Other'],
  },
  'Rajasthan': {
    'Jaipur': ['BITS Pilani', 'Manipal Jaipur', 'University of Rajasthan', 'Other'],
    'Pilani': ['BITS Pilani Main Campus', 'Other'],
  },
  'Gujarat': {
    'Ahmedabad': ['IIM Ahmedabad', 'DAIICT', 'Gujarat University', 'Other'],
    'Surat': ['SVNIT Surat', 'Other'],
  },
};

function populateStates(stateElId) {
  const el = document.getElementById(stateElId);
  if (!el) return;
  Object.keys(geoData).forEach(s => {
    const opt = document.createElement('option');
    opt.value = s; opt.textContent = s;
    el.appendChild(opt);
  });
}

function populateCities() {
  const state = document.getElementById('login-state').value;
  const cityEl = document.getElementById('login-city');
  cityEl.innerHTML = '<option value="" disabled selected>Select City...</option>';
  cityEl.disabled = true;
  document.getElementById('login-institution').innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  document.getElementById('login-institution').disabled = true;
  if (!state || !geoData[state]) return;
  Object.keys(geoData[state]).forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    cityEl.appendChild(opt);
  });
  cityEl.disabled = false;
}

function populateInstitutions() {
  const state = document.getElementById('login-state').value;
  const city = document.getElementById('login-city').value;
  const el = document.getElementById('login-institution');
  el.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  el.disabled = true;
  if (!state || !city || !geoData[state]?.[city]) return;
  geoData[state][city].forEach(inst => {
    const opt = document.createElement('option');
    opt.value = inst; opt.textContent = inst;
    el.appendChild(opt);
  });
  el.disabled = false;
}

function handleInstitutionChange() {
  const val = document.getElementById('login-institution').value;
  const otherEl = document.getElementById('login-institution-other');
  otherEl.classList.toggle('hidden', val !== 'Other');
}

function populateRegCities() {
  const state = document.getElementById('reg-state').value;
  const cityEl = document.getElementById('reg-city');
  cityEl.innerHTML = '<option value="" disabled selected>Select City...</option>';
  cityEl.disabled = true;
  document.getElementById('reg-institution').innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  document.getElementById('reg-institution').disabled = true;
  if (!state || !geoData[state]) return;
  Object.keys(geoData[state]).forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    cityEl.appendChild(opt);
  });
  cityEl.disabled = false;
}

function populateRegInstitutions() {
  const state = document.getElementById('reg-state').value;
  const city = document.getElementById('reg-city').value;
  const el = document.getElementById('reg-institution');
  el.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  el.disabled = true;
  if (!state || !city || !geoData[state]?.[city]) return;
  geoData[state][city].forEach(inst => {
    const opt = document.createElement('option');
    opt.value = inst; opt.textContent = inst;
    el.appendChild(opt);
  });
  el.disabled = false;
}

function handleRegInstitutionChange() {
  const val = document.getElementById('reg-institution').value;
  const otherEl = document.getElementById('reg-institution-other');
  otherEl.classList.toggle('hidden', val !== 'Other');
}

// ─── 5. TOAST NOTIFICATIONS ──────────────────────────────────────────────────

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const icons = { success: 'check-circle', error: 'x-circle', info: 'info' };
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i data-lucide="${icons[type] || 'info'}" style="width:16px;height:16px;flex-shrink:0;"></i> ${message}`;
  container.appendChild(toast);
  lucide.createIcons({ nodes: [toast] });
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ─── 6. PAGE ROUTING ─────────────────────────────────────────────────────────

function showPage(name) {
  document.querySelectorAll('section.page').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`page-${name}`);
  if (target) target.classList.add('active');
}

function navigate(page) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navLink = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navLink) navLink.classList.add('active');
  document.querySelectorAll('.content-area > section.page, .content-area section.page').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) {
    target.classList.add('active');
    target.classList.remove('hidden');
  }
  // Refresh relevant data
  if (page === 'dashboard') refreshDashboard();
  if (page === 'tracker') renderTracker();
  if (page === 'admin') renderAdmin();
  if (page === 'admin-outpass') renderAdminOutpass();
  if (page === 'outpass') renderOutpass();
  if (page === 'cleaning') renderCleaning();
  if (page === 'visitors') renderVisitors();
  if (page === 'inventory') renderInventory();
  if (page === 'technician') renderTechnician();
  if (page === 'mess') renderMessMenu();
}

// ─── 7. ROLE VISIBILITY ──────────────────────────────────────────────────────

function applyRoleVisibility(role) {
  // Nav
  document.querySelectorAll('.student-only-nav').forEach(el => el.classList.toggle('hidden', role !== 'student'));
  document.querySelectorAll('.admin-only-nav').forEach(el => el.classList.toggle('hidden', role !== 'admin'));
  document.querySelectorAll('.tech-only-nav').forEach(el => el.classList.toggle('hidden', role !== 'technician'));

  // Sections
  document.querySelectorAll('.student-only-section').forEach(el => el.classList.toggle('hidden', role !== 'student'));
  document.querySelectorAll('.admin-only-section').forEach(el => el.classList.toggle('hidden', role !== 'admin'));
  document.querySelectorAll('.tech-only-section').forEach(el => el.classList.toggle('hidden', role !== 'technician'));
}

// ─── 8. AUTH — LOGIN ─────────────────────────────────────────────────────────

let selectedLoginRole = 'student';
let selectedRegRole = 'student';

function setupRoleToggles() {
  document.querySelectorAll('.role-btn:not(.reg-role-btn)').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.role-btn:not(.reg-role-btn)').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedLoginRole = btn.dataset.role;
      // Show/hide role-specific fields
      document.querySelector('.student-only')?.classList.toggle('hidden', selectedLoginRole !== 'student');
      document.querySelector('.admin-only')?.classList.toggle('hidden', selectedLoginRole !== 'admin');
      document.querySelector('.tech-only')?.classList.toggle('hidden', selectedLoginRole !== 'technician');
    });
  });

  document.querySelectorAll('.reg-role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.reg-role-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedRegRole = btn.dataset.role;
      document.querySelectorAll('.reg-student-only').forEach(el => el.classList.toggle('hidden', selectedRegRole !== 'student'));
      document.querySelectorAll('.reg-admin-only').forEach(el => el.classList.toggle('hidden', selectedRegRole !== 'admin'));
      document.querySelectorAll('.reg-tech-only').forEach(el => el.classList.toggle('hidden', selectedRegRole !== 'technician'));
    });
  });
}

async function handleLogin(e) {
  e.preventDefault();
  if (!supabase) return showToast('Please connect Supabase first (click the Database icon).', 'error');

  const institution = document.getElementById('login-institution').value === 'Other'
    ? document.getElementById('login-institution-other').value.trim()
    : document.getElementById('login-institution').value;
  const password = document.getElementById('login-password').value;

  let loginId;
  if (selectedLoginRole === 'student') loginId = document.getElementById('login-id').value.trim();
  else if (selectedLoginRole === 'admin') loginId = document.getElementById('login-emp-id').value.trim();
  else loginId = document.getElementById('login-tech-id').value.trim();

  if (!loginId || !password || !institution) return showToast('Please fill all fields.', 'error');

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('loginId', loginId)
    .eq('password', password)
    .eq('role', selectedLoginRole)
    .eq('institution', institution)
    .single();

  if (error || !data) return showToast('Invalid credentials. Please try again.', 'error');

  loginSuccess(data);
}

function loginSuccess(user) {
  currentUser = user;
  localStorage.setItem('hc_user', JSON.stringify(user));

  document.getElementById('page-login').classList.remove('active');
  document.getElementById('app-layout').classList.remove('hidden');

  document.getElementById('nav-user-name').textContent = user.name?.split(' ')[0] || user.loginId;
  document.getElementById('nav-avatar').textContent = (user.name || user.loginId)[0].toUpperCase();
  document.getElementById('nav-institution').textContent = user.institution || 'HostelCare';
  document.getElementById('dash-name').textContent = user.name?.split(' ')[0] || 'User';
  document.getElementById('dash-room-info').textContent =
    user.role === 'student' ? `Room ${user.room || '–'} • Block ${user.block || '–'}` : user.role.charAt(0).toUpperCase() + user.role.slice(1);
  document.getElementById('dash-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  if (user.role === 'student') {
    const roomEl = document.getElementById('raise-room');
    const blockEl = document.getElementById('raise-block');
    if (roomEl) roomEl.value = user.room || '';
    if (blockEl) blockEl.value = user.block || '';
  }

  applyRoleVisibility(user.role);
  lucide.createIcons();

  const defaultPage = user.role === 'admin' ? 'admin' : user.role === 'technician' ? 'technician' : 'dashboard';
  navigate(defaultPage);
  refreshAllData();
}

// ─── 9. AUTH — REGISTER ──────────────────────────────────────────────────────

function previewRegPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const preview = document.getElementById('reg-photo-preview');
  preview.classList.remove('hidden');
  preview.textContent = `📷 ${file.name}`;
}

async function handleRegister(e) {
  e.preventDefault();
  if (!supabase) return showToast('Please connect Supabase first.', 'error');

  const institution = document.getElementById('reg-institution').value === 'Other'
    ? document.getElementById('reg-institution-other').value.trim()
    : document.getElementById('reg-institution').value;
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  let loginId, room = '', block = '';
  if (selectedRegRole === 'student') {
    loginId = document.getElementById('reg-id').value.trim();
    room = document.getElementById('reg-room').value.trim();
    block = document.getElementById('reg-block').value.trim();
  } else if (selectedRegRole === 'admin') {
    loginId = document.getElementById('reg-emp-id').value.trim();
  } else {
    loginId = document.getElementById('reg-tech-id').value.trim();
  }

  if (!name || !loginId || !password || !institution) return showToast('Please fill all required fields.', 'error');

  const id = `${selectedRegRole.toUpperCase()}_${Date.now()}`;
  const { error } = await supabase.from('users').insert([{
    id, loginId, name, email, password, institution,
    role: selectedRegRole, room, block
  }]);

  if (error) {
    if (error.code === '23505') return showToast('This ID is already registered.', 'error');
    return showToast('Registration failed: ' + error.message, 'error');
  }

  showToast('Account created successfully! Please sign in.', 'success');
  showPage('login');
}

// ─── 10. LOGOUT ──────────────────────────────────────────────────────────────

function logout() {
  currentUser = null;
  localStorage.removeItem('hc_user');
  allComplaints = []; allOutpasses = []; allCleanings = [];
  allVisitors = []; allInventory = []; allUsers = [];
  document.getElementById('app-layout').classList.add('hidden');
  showPage('login');
  lucide.createIcons();
}

// ─── 11. DATA FETCHING ───────────────────────────────────────────────────────

async function refreshAllData() {
  if (!supabase || !currentUser) return;
  await Promise.all([
    fetchComplaints(), fetchOutpasses(), fetchCleanings(),
    fetchVisitors(), fetchInventory(), fetchUsers()
  ]);
  refreshDashboard();
  renderTracker();
  renderAdmin();
  renderAdminOutpass();
  renderOutpass();
  renderCleaning();
  renderVisitors();
  renderInventory();
  renderTechnician();
  renderRosters();
}

async function fetchComplaints() {
  let q = supabase.from('complaints').select('*').order('timestamp', { ascending: false });
  if (currentUser.role === 'student') q = q.eq('userId', currentUser.id);
  if (currentUser.role === 'technician') q = q.eq('assignedTo', currentUser.loginId);
  const { data } = await q;
  allComplaints = data || [];
}

async function fetchOutpasses() {
  let q = supabase.from('outpasses').select('*').order('timestamp', { ascending: false });
  if (currentUser.role === 'student') q = q.eq('userId', currentUser.id);
  const { data } = await q;
  allOutpasses = data || [];
}

async function fetchCleanings() {
  let q = supabase.from('cleanings').select('*').order('timestamp', { ascending: false });
  if (currentUser.role === 'student') q = q.eq('userId', currentUser.id);
  const { data } = await q;
  allCleanings = data || [];
}

async function fetchVisitors() {
  let q = supabase.from('visitors').select('*').order('timestamp', { ascending: false });
  if (currentUser.role === 'student') q = q.eq('userId', currentUser.id);
  const { data } = await q;
  allVisitors = data || [];
}

async function fetchInventory() {
  const { data } = await supabase.from('inventory').select('*');
  allInventory = data || [];
}

async function fetchUsers() {
  if (currentUser.role !== 'admin') return;
  const { data } = await supabase.from('users').select('*');
  allUsers = data || [];
}

// ─── 12. DASHBOARD ───────────────────────────────────────────────────────────

function refreshDashboard() {
  const total = allComplaints.length;
  const pending = allComplaints.filter(c => c.status === 'Pending').length;
  const progress = allComplaints.filter(c => c.status === 'In Progress').length;
  const resolved = allComplaints.filter(c => c.status === 'Resolved').length;

  setText('metric-total', total);
  setText('metric-pending', pending);
  setText('metric-progress', progress);
  setText('metric-resolved', resolved);

  renderTimeline();
  renderDonutChart(pending, progress, resolved, total - pending - progress - resolved);
  renderAdminMetrics();
}

function renderTimeline() {
  const el = document.getElementById('dash-timeline');
  if (!el) return;
  const recent = allComplaints.slice(0, 5);
  if (!recent.length) {
    el.innerHTML = '<p class="text-secondary text-sm">No recent activity.</p>';
    return;
  }
  el.innerHTML = recent.map(c => `
    <div class="timeline-item">
      <div class="timeline-dot ${c.status === 'Resolved' ? 'resolved' : c.status === 'In Progress' ? 'progress' : 'pending'}"></div>
      <div class="timeline-content">
        <div class="font-semibold text-sm">${c.category} — ${c.subCategory || 'General'}</div>
        <div class="text-xs text-secondary">${formatDate(c.timestamp)} &bull; <span class="${statusClass(c.status)}">${c.status}</span></div>
      </div>
    </div>`).join('');
}

function renderDonutChart(pending, progress, resolved, closed) {
  const canvas = document.getElementById('donut-chart');
  if (!canvas) return;
  if (typeof Chart === 'undefined') return;
  if (donutChart) donutChart.destroy();
  const total = pending + progress + resolved + closed;
  if (total === 0) {
    document.getElementById('donut-empty').style.display = 'block';
    canvas.style.display = 'none';
    return;
  }
  document.getElementById('donut-empty').style.display = 'none';
  canvas.style.display = 'block';
  donutChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Pending', 'In Progress', 'Resolved', 'Closed'],
      datasets: [{ data: [pending, progress, resolved, closed], backgroundColor: ['#F59E0B', '#3B82F6', '#10B981', '#9CA3AF'], borderWidth: 0 }]
    },
    options: { cutout: '70%', plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
  });
}

function renderAdminMetrics() {
  if (currentUser?.role !== 'admin') return;
  const open = allComplaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length;
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const resolvedToday = allComplaints.filter(c => c.status === 'Resolved' && c.timestamp >= todayStart.getTime()).length;
  setText('admin-total-open', open);
  setText('admin-resolved-today', resolvedToday);
  renderBarChart();
}

function renderBarChart() {
  const canvas = document.getElementById('admin-bar-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  if (barChart) barChart.destroy();
  const cats = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Internet', 'Other'];
  const counts = cats.map(c => allComplaints.filter(x => x.category === c).length);
  barChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: cats,
      datasets: [{ label: 'Complaints', data: counts, backgroundColor: '#3B3BCA', borderRadius: 6 }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  });
}

// ─── 13. RAISE COMPLAINT ─────────────────────────────────────────────────────

function updatePreview() {
  const cat = document.getElementById('raise-category')?.value || '–';
  const sub = document.getElementById('raise-sub')?.value || 'Sub-category';
  const room = document.getElementById('raise-room')?.value || '–';
  const block = document.getElementById('raise-block')?.value || '–';
  const urgency = document.querySelector('input[name="urgency"]:checked')?.value || 'Low';
  const desc = document.getElementById('raise-desc')?.value || '...';
  setText('prev-category', cat);
  setText('prev-sub', sub);
  setText('prev-location', `${block} / Room ${room}`);
  setText('prev-urgency', urgency);
  setText('prev-desc', desc);
}

async function handleRaiseComplaint(e) {
  e.preventDefault();
  if (!supabase || !currentUser) return showToast('Not logged in or Supabase not connected.', 'error');

  const category = document.getElementById('raise-category').value;
  const subCategory = document.getElementById('raise-sub').value.trim();
  const room = document.getElementById('raise-room').value.trim();
  const block = document.getElementById('raise-block').value.trim();
  const urgency = document.querySelector('input[name="urgency"]:checked')?.value || 'Low';
  const description = document.getElementById('raise-desc').value.trim();
  const timePref = document.getElementById('raise-time').value;

  if (!category || !description) return showToast('Please fill category and description.', 'error');

  const id = `HC-${Date.now().toString(36).toUpperCase()}`;
  const { error } = await supabase.from('complaints').insert([{
    id, userId: currentUser.id, userName: currentUser.name,
    room, category, subCategory, urgency, description, timePref,
    status: 'Pending', timestamp: Date.now(), assignedTo: '', comment: '', rating: null
  }]);

  if (error) return showToast('Failed to submit: ' + error.message, 'error');

  // Show success modal
  document.getElementById('modal-ticket-id').textContent = id;
  document.getElementById('modal-eta').textContent = urgency === 'High' ? '2–4 hours' : urgency === 'Medium' ? '12–24 hours' : '24–48 hours';
  document.getElementById('success-modal').classList.remove('hidden');

  document.getElementById('raise-form').reset();
  updatePreview();
  await fetchComplaints();
  refreshDashboard();
}

function closeSuccessModal() {
  document.getElementById('success-modal').classList.add('hidden');
  navigate('tracker');
}

// ─── 14. TRACKER ─────────────────────────────────────────────────────────────

function renderTracker() {
  const tbody = document.getElementById('tracker-tbody');
  const empty = document.getElementById('tracker-empty');
  if (!tbody) return;

  const filter = document.querySelector('.tab-btn.active')?.dataset.filter || 'All';
  const search = document.getElementById('track-search')?.value.toLowerCase() || '';
  const catFilter = document.getElementById('track-category')?.value || 'All';
  const urgFilter = document.getElementById('track-urgency')?.value || 'All';

  let data = allComplaints;
  if (filter !== 'All') data = data.filter(c => c.status === filter);
  if (catFilter !== 'All') data = data.filter(c => c.category === catFilter);
  if (urgFilter !== 'All') data = data.filter(c => c.urgency === urgFilter);
  if (search) data = data.filter(c => c.id.toLowerCase().includes(search) || c.description?.toLowerCase().includes(search));

  // Update tab badges
  setText('badge-all', allComplaints.length);
  setText('badge-pending', allComplaints.filter(c => c.status === 'Pending').length);
  setText('badge-progress', allComplaints.filter(c => c.status === 'In Progress').length);
  setText('badge-resolved', allComplaints.filter(c => c.status === 'Resolved').length);
  setText('badge-closed', allComplaints.filter(c => c.status === 'Closed').length);

  if (!data.length) {
    tbody.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  tbody.innerHTML = data.map(c => `
    <tr>
      <td><span class="font-mono text-xs font-bold text-primary">${c.id}</span></td>
      <td>${c.category}</td>
      <td class="text-sm text-secondary" style="max-width:200px;">${c.description?.substring(0, 60)}${c.description?.length > 60 ? '...' : ''}</td>
      <td>${c.room || '–'}</td>
      <td><span class="badge ${urgencyClass(c.urgency)}">${c.urgency}</span></td>
      <td class="text-xs text-secondary">${formatDate(c.timestamp)}</td>
      <td><span class="badge ${statusClass(c.status)}">${c.status}</span></td>
      <td>${c.status === 'Resolved' && !c.rating ? `<button class="btn btn-outline btn-sm" onclick="rateComplaint('${c.id}')">Rate</button>` : c.rating ? '⭐'.repeat(c.rating) : '–'}</td>
    </tr>`).join('');
}

async function rateComplaint(id) {
  const rating = parseInt(prompt('Rate this resolution (1–5 stars):'));
  if (!rating || rating < 1 || rating > 5) return showToast('Enter a rating between 1 and 5.', 'error');
  await supabase.from('complaints').update({ rating, status: 'Closed' }).eq('id', id);
  await fetchComplaints();
  renderTracker();
  showToast('Thank you for your feedback!', 'success');
}

// ─── 15. ADMIN / WARDEN PANEL ────────────────────────────────────────────────

function renderAdmin() {
  const tbody = document.getElementById('admin-tbody');
  const empty = document.getElementById('admin-empty');
  if (!tbody) return;

  const search = document.getElementById('admin-search')?.value.toLowerCase() || '';
  let data = allComplaints;
  if (search) data = data.filter(c => c.userName?.toLowerCase().includes(search) || c.id.toLowerCase().includes(search));

  if (!data.length) {
    tbody.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  const staffList = allUsers.filter(u => u.role === 'technician');
  const staffOptions = staffList.map(s => `<option value="${s.loginId}">${s.name}</option>`).join('');

  tbody.innerHTML = data.map(c => `
    <tr>
      <td><span class="font-mono text-xs font-bold text-primary">${c.id}</span></td>
      <td><div class="font-semibold text-sm">${c.userName || 'Unknown'}</div><div class="text-xs text-muted">Room ${c.room || '–'}</div></td>
      <td>${c.category}${c.subCategory ? ' / ' + c.subCategory : ''}</td>
      <td><span class="badge ${urgencyClass(c.urgency)}">${c.urgency}</span></td>
      <td>
        <select class="filter-select text-xs" onchange="updateComplaintStatus('${c.id}', this.value)">
          ${['Pending', 'In Progress', 'Resolved', 'Closed'].map(s => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
      <td>
        <select class="filter-select text-xs" onchange="assignComplaint('${c.id}', this.value)">
          <option value="">Unassigned</option>
          ${staffOptions}
          ${c.assignedTo && !staffList.find(s => s.loginId === c.assignedTo) ? `<option value="${c.assignedTo}" selected>${c.assignedTo}</option>` : ''}
        </select>
      </td>
      <td>
        <input type="text" class="text-xs border rounded px-2 py-1" style="width:150px;" placeholder="Add comment..." value="${c.comment || ''}"
          onblur="addWardenComment('${c.id}', this.value)">
      </td>
    </tr>`).join('');

  // Fix selected for assign
  data.forEach(c => {
    if (c.assignedTo) {
      const row = tbody.querySelector(`tr select[onchange*="${c.id}"][onchange*="assign"]`);
      if (row) row.value = c.assignedTo;
    }
  });
}

async function updateComplaintStatus(id, status) {
  await supabase.from('complaints').update({ status }).eq('id', id);
  await fetchComplaints();
  refreshDashboard();
  showToast(`Status updated to "${status}"`, 'success');
}

async function assignComplaint(id, staffId) {
  await supabase.from('complaints').update({ assignedTo: staffId }).eq('id', id);
  showToast(staffId ? `Assigned to ${staffId}` : 'Assignment cleared', 'success');
  await fetchComplaints();
  renderTechnician();
}

async function addWardenComment(id, comment) {
  await supabase.from('complaints').update({ comment }).eq('id', id);
}

// ─── 16. NOTICES ─────────────────────────────────────────────────────────────

async function postNotice() {
  if (!supabase) return showToast('Supabase not connected.', 'error');
  const text = document.getElementById('notice-text').value.trim();
  if (!text) return showToast('Notice text cannot be empty.', 'error');
  const { error } = await supabase.from('notices').insert([{ text, date: Date.now() }]);
  if (error) return showToast('Failed to post notice.', 'error');
  document.getElementById('notice-text').value = '';
  showToast('Notice published to all students!', 'success');
  await loadLatestNotice();
}

async function clearNotice() {
  if (!supabase) return;
  const { data } = await supabase.from('notices').select('id').order('date', { ascending: false }).limit(1);
  if (data?.length) {
    await supabase.from('notices').delete().eq('id', data[0].id);
    showToast('Notice cleared.', 'success');
    document.getElementById('announcement-banner').classList.add('hidden');
  }
}

async function loadLatestNotice() {
  if (!supabase) return;
  const { data } = await supabase.from('notices').select('*').order('date', { ascending: false }).limit(1);
  const banner = document.getElementById('announcement-banner');
  const bannerText = document.getElementById('banner-text');
  if (data?.length && banner && bannerText) {
    bannerText.textContent = data[0].text;
    banner.classList.remove('hidden');
  } else {
    banner?.classList.add('hidden');
  }
}

// ─── 17. OUTPASS ─────────────────────────────────────────────────────────────

async function handleOutpass(e) {
  e.preventDefault();
  if (!supabase || !currentUser) return showToast('Not connected.', 'error');
  const start = document.getElementById('outpass-start')?.value;
  const end = document.getElementById('outpass-end')?.value;
  const reason = document.getElementById('outpass-reason')?.value.trim();
  if (!start || !end || !reason) return showToast('Please fill all fields.', 'error');
  const id = `OP-${Date.now().toString(36).toUpperCase()}`;
  await supabase.from('outpasses').insert([{
    id, userId: currentUser.id, userName: currentUser.name, start, end, reason, status: 'Pending', timestamp: Date.now()
  }]);
  document.getElementById('outpass-form').reset();
  document.getElementById('outpass-form-card').classList.add('hidden');
  await fetchOutpasses();
  renderOutpass();
  showToast('Out-pass request submitted!', 'success');
}

function renderOutpass() {
  const tbody = document.getElementById('outpass-tbody');
  if (!tbody) return;
  tbody.innerHTML = allOutpasses.map(op => `
    <tr>
      <td class="font-mono text-xs font-bold text-primary">${op.id}</td>
      <td class="text-sm">${op.start} → ${op.end}</td>
      <td class="text-sm text-secondary">${op.reason}</td>
      <td><span class="badge ${op.status === 'Approved' ? 'badge-resolved' : op.status === 'Rejected' ? 'badge-high' : 'badge-pending'}">${op.status}</span></td>
    </tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">No out-pass requests yet.</td></tr>';
}

function renderAdminOutpass() {
  const tbody = document.getElementById('admin-outpass-tbody');
  if (!tbody) return;
  tbody.innerHTML = allOutpasses.map(op => `
    <tr>
      <td><div class="font-semibold text-sm">${op.userName || '–'}</div></td>
      <td class="text-sm">${op.start} → ${op.end}</td>
      <td class="text-sm text-secondary">${op.reason}</td>
      <td><span class="badge ${op.status === 'Approved' ? 'badge-resolved' : op.status === 'Rejected' ? 'badge-high' : 'badge-pending'}">${op.status}</span></td>
      <td>
        ${op.status === 'Pending'
          ? `<div class="flex gap-2">
               <button class="btn btn-primary btn-sm" onclick="approveOutpass('${op.id}', 'Approved')">Approve</button>
               <button class="btn btn-outline btn-sm" onclick="approveOutpass('${op.id}', 'Rejected')">Reject</button>
             </div>`
          : `<span class="text-secondary text-xs">Actioned</span>`}
      </td>
    </tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted p-4">No pending requests.</td></tr>';
}

async function approveOutpass(id, status) {
  await supabase.from('outpasses').update({ status }).eq('id', id);
  await fetchOutpasses();
  renderAdminOutpass();
  showToast(`Out-pass ${status.toLowerCase()}!`, 'success');
}

// ─── 18. CLEANING SCHEDULER ──────────────────────────────────────────────────

async function handleCleaning(e) {
  e.preventDefault();
  if (!supabase || !currentUser) return showToast('Not connected.', 'error');
  const date = document.getElementById('clean-date').value;
  const time = document.getElementById('clean-time').value;
  const notes = document.getElementById('clean-notes').value.trim();
  const id = `CL-${Date.now().toString(36).toUpperCase()}`;
  await supabase.from('cleanings').insert([{
    id, userId: currentUser.id, userName: currentUser.name,
    room: currentUser.room, date, time, notes, status: 'Scheduled', timestamp: Date.now()
  }]);
  document.getElementById('cleaning-form').reset();
  document.getElementById('cleaning-form-card').classList.add('hidden');
  await fetchCleanings();
  renderCleaning();
  showToast('Cleaning slot booked!', 'success');
}

function renderCleaning() {
  const tbody = document.getElementById('cleaning-tbody');
  if (!tbody) return;
  tbody.innerHTML = allCleanings.map(cl => `
    <tr>
      <td class="font-mono text-xs font-bold text-primary">${cl.id}</td>
      <td class="text-sm">${cl.date} at ${cl.time}</td>
      <td class="text-sm text-secondary">${cl.notes || '–'}</td>
      <td><span class="badge ${cl.status === 'Done' ? 'badge-resolved' : 'badge-pending'}">${cl.status}</span></td>
    </tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">No cleaning slots booked yet.</td></tr>';
}

// ─── 19. VISITORS ─────────────────────────────────────────────────────────────

function openVisitorModal() {
  document.getElementById('add-visitor-modal').classList.remove('hidden');
}
function closeVisitorModal() {
  document.getElementById('add-visitor-modal').classList.add('hidden');
}

async function submitVisitorForm(e) {
  e.preventDefault();
  if (!supabase || !currentUser) return showToast('Not connected.', 'error');
  const name = document.getElementById('visitor-name').value.trim();
  const relationship = document.getElementById('visitor-relation').value;
  const date = document.getElementById('visitor-date').value;
  const id = `VIS-${Date.now().toString(36).toUpperCase()}`;
  await supabase.from('visitors').insert([{
    id, userId: currentUser.id, name, relationship, date, status: 'Expected', timestamp: Date.now()
  }]);
  closeVisitorModal();
  document.getElementById('add-visitor-form').reset();
  await fetchVisitors();
  renderVisitors();
  showToast('Visitor pre-registered! Gate pass generated.', 'success');
}

function renderVisitors() {
  const container = document.getElementById('visitor-list');
  if (!container) return;
  if (!allVisitors.length) {
    container.innerHTML = '<p class="text-secondary text-sm">No visitors registered yet.</p>';
    return;
  }
  container.innerHTML = allVisitors.map(v => `
    <div class="card p-5 flex flex-col gap-2">
      <div class="flex-between">
        <div class="font-nunito font-bold text-lg">${v.name}</div>
        <span class="badge ${v.status === 'Expected' ? 'badge-pending' : 'badge-resolved'}">${v.status}</span>
      </div>
      <div class="text-sm text-secondary">${v.relationship} &bull; ${v.date}</div>
      <div class="text-xs font-mono text-primary mt-1">Gate Pass: ${v.id}</div>
    </div>`).join('');
}

// ─── 20. INVENTORY ────────────────────────────────────────────────────────────

function addInventoryItem() {
  document.getElementById('add-inventory-modal').classList.remove('hidden');
  lucide.createIcons();
}
function closeAddInventoryModal() {
  document.getElementById('add-inventory-modal').classList.add('hidden');
}

async function handleAddInventory(e) {
  e.preventDefault();
  if (!supabase) return showToast('Not connected.', 'error');
  const name = document.getElementById('add-inv-name').value.trim();
  const category = document.getElementById('add-inv-category').value;
  const stock = parseInt(document.getElementById('add-inv-stock').value);
  const status = document.getElementById('add-inv-status').value;
  const id = `INV-${Date.now().toString(36).toUpperCase()}`;
  await supabase.from('inventory').insert([{ id, name, category, stock, status }]);
  closeAddInventoryModal();
  document.getElementById('add-inventory-form').reset();
  await fetchInventory();
  renderInventory();
  showToast('Inventory item added!', 'success');
}

function renderInventory() {
  const tbody = document.getElementById('inventory-tbody');
  if (!tbody) return;
  tbody.innerHTML = allInventory.map(item => `
    <tr>
      <td class="font-semibold">${item.name}</td>
      <td>${item.category}</td>
      <td>
        <div class="flex items-center gap-2">
          <button class="btn btn-outline btn-sm" onclick="adjustStock('${item.id}', -1)">–</button>
          <span class="font-bold">${item.stock}</span>
          <button class="btn btn-outline btn-sm" onclick="adjustStock('${item.id}', 1)">+</button>
        </div>
      </td>
      <td><span class="badge ${item.status === 'Good' ? 'badge-resolved' : item.status === 'Low' ? 'badge-pending' : 'badge-high'}">${item.status}</span></td>
      <td>
        <button class="btn btn-outline btn-sm text-red-600" onclick="deleteInventoryItem('${item.id}')">Remove</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted p-4">No inventory items yet.</td></tr>';
}

async function adjustStock(id, delta) {
  const item = allInventory.find(i => i.id === id);
  if (!item) return;
  const newStock = Math.max(0, item.stock + delta);
  const newStatus = newStock === 0 ? 'Out of Stock' : newStock <= 5 ? 'Low' : 'Good';
  await supabase.from('inventory').update({ stock: newStock, status: newStatus }).eq('id', id);
  await fetchInventory();
  renderInventory();
}

async function deleteInventoryItem(id) {
  if (!confirm('Remove this inventory item?')) return;
  await supabase.from('inventory').delete().eq('id', id);
  await fetchInventory();
  renderInventory();
  showToast('Item removed.', 'success');
}

// ─── 21. TECHNICIAN PORTAL ───────────────────────────────────────────────────

function renderTechnician() {
  const container = document.getElementById('tech-tasks-container');
  if (!container || currentUser?.role !== 'technician') return;

  const myTasks = allComplaints.filter(c => c.assignedTo === currentUser.loginId);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const resolvedToday = myTasks.filter(c => c.status === 'Resolved' && c.timestamp >= todayStart.getTime()).length;

  setText('tech-assigned', myTasks.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length);
  setText('tech-resolved', resolvedToday);

  if (!myTasks.length) {
    container.innerHTML = '<p class="text-secondary text-sm">No tasks assigned to you yet.</p>';
    return;
  }

  container.innerHTML = myTasks.map(c => `
    <div class="card p-5">
      <div class="flex-between mb-2">
        <div>
          <span class="font-mono text-xs text-primary font-bold">${c.id}</span>
          <span class="badge ${urgencyClass(c.urgency)} ml-2">${c.urgency}</span>
        </div>
        <span class="badge ${statusClass(c.status)}">${c.status}</span>
      </div>
      <div class="font-semibold">${c.category} — ${c.subCategory || ''}</div>
      <div class="text-sm text-secondary mt-1">${c.description}</div>
      <div class="text-xs text-muted mt-1">Room ${c.room || '–'} &bull; ${c.timePref || 'Anytime'}</div>
      ${c.comment ? `<div class="info-box bg-blue-50 text-blue-dark text-sm p-3 rounded-lg mt-3">💬 ${c.comment}</div>` : ''}
      ${c.status !== 'Resolved' && c.status !== 'Closed'
        ? `<button class="btn btn-primary btn-sm mt-3" onclick="techMarkResolved('${c.id}')">Mark as Resolved</button>`
        : ''}
    </div>`).join('');
}

async function techMarkResolved(id) {
  await supabase.from('complaints').update({ status: 'Resolved' }).eq('id', id);
  await fetchComplaints();
  renderTechnician();
  showToast('Complaint marked as resolved!', 'success');
}

// ─── 22. MESS MENU ───────────────────────────────────────────────────────────

const messMenu = {
  Monday:    { breakfast: 'Idli, Sambar, Chutney', lunch: 'Dal Tadka, Rice, Chapati, Salad', dinner: 'Chole, Rice, Roti, Raita' },
  Tuesday:   { breakfast: 'Poha, Tea', lunch: 'Rajma, Rice, Chapati', dinner: 'Paneer Butter Masala, Naan, Dal' },
  Wednesday: { breakfast: 'Aloo Paratha, Curd', lunch: 'Sambar Rice, Papad', dinner: 'Kadhi Pakoda, Rice, Roti' },
  Thursday:  { breakfast: 'Upma, Coconut Chutney', lunch: 'Dal Makhani, Rice, Chapati', dinner: 'Veg Biryani, Boondi Raita' },
  Friday:    { breakfast: 'Bread Toast, Boiled Egg, Tea', lunch: 'Choley Bhature', dinner: 'Mix Veg, Rice, Roti' },
  Saturday:  { breakfast: 'Puri Bhaji', lunch: 'Dum Biryani, Raita', dinner: 'Dal Fry, Rice, Chapati' },
  Sunday:    { breakfast: 'Chole Bhature, Sweet', lunch: 'Special Thali (Paneer + Chicken)', dinner: 'Pasta / Noodles, Soup' },
};

function renderMessMenu() {
  const container = document.getElementById('mess-menu-container');
  if (!container) return;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const days = Object.keys(messMenu);
  container.innerHTML = days.map(day => `
    <div class="card p-5 ${day === today ? 'border-2 border-primary' : ''}">
      <div class="flex-between mb-3">
        <h3 class="font-nunito font-bold text-lg">${day}</h3>
        ${day === today ? '<span class="badge badge-resolved">Today</span>' : ''}
      </div>
      <div class="flex flex-col gap-2">
        <div class="text-sm"><span class="font-semibold text-secondary">☀️ Breakfast:</span> ${messMenu[day].breakfast}</div>
        <div class="text-sm"><span class="font-semibold text-secondary">🍱 Lunch:</span> ${messMenu[day].lunch}</div>
        <div class="text-sm"><span class="font-semibold text-secondary">🌙 Dinner:</span> ${messMenu[day].dinner}</div>
      </div>
    </div>`).join('');
}

// ─── 23. ROSTERS ─────────────────────────────────────────────────────────────

function renderRosters() {
  if (currentUser?.role !== 'admin') return;

  const students = allUsers.filter(u => u.role === 'student');
  const staff = allUsers.filter(u => u.role === 'technician');
  const admins = allUsers.filter(u => u.role === 'admin');

  const studentTbody = document.getElementById('roster-students');
  if (studentTbody) {
    studentTbody.innerHTML = students.map(u => {
      const count = allComplaints.filter(c => c.userId === u.id).length;
      return `<tr><td>${u.room || '–'} / ${u.block || '–'}</td><td>${u.name}</td><td class="font-mono text-xs">${u.loginId}</td><td>${count}</td></tr>`;
    }).join('') || '<tr><td colspan="4" class="text-center text-muted p-4">No students registered.</td></tr>';
  }

  const staffTbody = document.getElementById('roster-staff');
  if (staffTbody) {
    staffTbody.innerHTML = staff.map(u => {
      const count = allComplaints.filter(c => c.assignedTo === u.loginId && c.status === 'Resolved').length;
      return `<tr><td class="font-mono text-xs">${u.loginId}</td><td>${u.name}</td><td>${count}</td></tr>`;
    }).join('') || '<tr><td colspan="3" class="text-center text-muted p-4">No staff registered.</td></tr>';
  }

  const adminTbody = document.getElementById('roster-admins');
  if (adminTbody) {
    adminTbody.innerHTML = admins.map(u =>
      `<tr><td class="font-mono text-xs">${u.loginId}</td><td>${u.name}</td><td><span class="badge badge-resolved">Active</span></td></tr>`
    ).join('') || '<tr><td colspan="3" class="text-center text-muted p-4">No admins registered.</td></tr>';
  }
}

// ─── 24. ADD USER MODAL (ADMIN) ──────────────────────────────────────────────

let addUserRole = 'student';

function openAddUserModal() {
  document.getElementById('add-user-modal').classList.remove('hidden');
  lucide.createIcons();
}
function closeAddUserModal() {
  document.getElementById('add-user-modal').classList.add('hidden');
}
function setAddUserRole(role) {
  addUserRole = role;
  document.querySelectorAll('.add-role-btn').forEach(b => b.classList.toggle('active', b.dataset.role === role));
  document.querySelectorAll('.add-student-only').forEach(el => el.classList.toggle('hidden', role !== 'student'));
  document.querySelectorAll('.add-admin-only').forEach(el => el.classList.toggle('hidden', role !== 'admin'));
  document.querySelectorAll('.add-tech-only').forEach(el => el.classList.toggle('hidden', role !== 'technician'));
}

async function handleAddUser(e) {
  e.preventDefault();
  if (!supabase) return showToast('Not connected.', 'error');
  const name = document.getElementById('add-name').value.trim();
  let loginId, room = '', block = '';
  if (addUserRole === 'student') {
    loginId = document.getElementById('add-id-student').value.trim();
    room = document.getElementById('add-room').value.trim();
    block = document.getElementById('add-block').value.trim();
  } else if (addUserRole === 'admin') {
    loginId = document.getElementById('add-id-admin').value.trim();
  } else {
    loginId = document.getElementById('add-id-tech').value.trim();
  }
  if (!name || !loginId) return showToast('Name and ID are required.', 'error');
  const id = `${addUserRole.toUpperCase()}_${Date.now()}`;
  const { error } = await supabase.from('users').insert([{
    id, loginId, name, institution: currentUser.institution,
    role: addUserRole, room, block, password: loginId
  }]);
  if (error) return showToast('Failed to create user: ' + error.message, 'error');
  closeAddUserModal();
  document.getElementById('add-user-form').reset();
  await fetchUsers();
  renderRosters();
  showToast(`User ${name} created! Default password: ${loginId}`, 'success');
}

// ─── 25. EXPORT CSV ──────────────────────────────────────────────────────────

function exportStudentCSV() {
  const headers = ['Ticket ID', 'Category', 'Sub-Category', 'Room', 'Urgency', 'Description', 'Status', 'Date'];
  const rows = allComplaints.map(c => [c.id, c.category, c.subCategory, c.room, c.urgency, `"${c.description}"`, c.status, formatDate(c.timestamp)]);
  downloadCSV('my-complaints.csv', headers, rows);
}

function exportAdminCSV() {
  const headers = ['Ticket ID', 'Student', 'Room', 'Category', 'Urgency', 'Status', 'Assigned To', 'Comment', 'Date'];
  const rows = allComplaints.map(c => [c.id, c.userName, c.room, c.category, c.urgency, c.status, c.assignedTo, `"${c.comment}"`, formatDate(c.timestamp)]);
  downloadCSV('all-complaints.csv', headers, rows);
}

function exportData(type) {
  if (type === 'complaints') exportAdminCSV();
  else if (type === 'users') {
    const headers = ['ID', 'Name', 'Login ID', 'Role', 'Room', 'Block', 'Institution'];
    const rows = allUsers.map(u => [u.id, u.name, u.loginId, u.role, u.room, u.block, u.institution]);
    downloadCSV('users.csv', headers, rows);
  }
}

function downloadCSV(filename, headers, rows) {
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

// ─── 26. NOTIFICATIONS ───────────────────────────────────────────────────────

function toggleNotifications() {
  const dropdown = document.getElementById('notif-dropdown');
  dropdown.classList.toggle('hidden');
  if (!dropdown.classList.contains('hidden')) buildNotifications();
}

function buildNotifications() {
  const list = document.getElementById('notif-list');
  const unread = allComplaints.filter(c => c.status === 'Resolved' && !c.rating).slice(0, 5);
  const badge = document.getElementById('notif-badge');
  if (unread.length) {
    badge.textContent = unread.length;
    badge.classList.remove('hidden');
    list.innerHTML = unread.map(c =>
      `<div class="p-3 border-b hover:bg-gray-50 cursor-pointer text-sm" onclick="navigate('tracker'); toggleNotifications();">
        <div class="font-semibold">${c.id} resolved ✅</div>
        <div class="text-xs text-muted">Rate your experience</div>
      </div>`
    ).join('');
  } else {
    badge.classList.add('hidden');
    list.innerHTML = '<div class="p-4 text-sm text-muted text-center">No new notifications</div>';
  }
}

// ─── 27. DARK THEME ──────────────────────────────────────────────────────────

function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? '' : 'dark');
  localStorage.setItem('hc_theme', isDark ? 'light' : 'dark');
  const icon = document.getElementById('theme-icon');
  if (icon) icon.setAttribute('data-lucide', isDark ? 'moon' : 'sun');
  lucide.createIcons();
}

// ─── 28. UTILITIES ───────────────────────────────────────────────────────────

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function formatDate(ts) {
  if (!ts) return '–';
  return new Date(parseInt(ts)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function statusClass(status) {
  const map = { 'Pending': 'badge-pending', 'In Progress': 'badge-progress', 'Resolved': 'badge-resolved', 'Closed': 'badge-resolved' };
  return map[status] || 'badge-pending';
}

function urgencyClass(urgency) {
  const map = { 'High': 'badge-high', 'Medium': 'badge-pending', 'Low': 'badge-resolved' };
  return map[urgency] || '';
}

// ─── 29. TAB SWITCHING ───────────────────────────────────────────────────────

function setupTrackerTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTracker();
    });
  });
}

// ─── 30. CHART.JS LAZY LOAD ──────────────────────────────────────────────────

function loadChartJS(callback) {
  if (typeof Chart !== 'undefined') { callback(); return; }
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
  script.onload = callback;
  document.head.appendChild(script);
}

// ─── 31. INIT ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Restore theme
  const savedTheme = localStorage.getItem('hc_theme');
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    const icon = document.getElementById('theme-icon');
    if (icon) icon.setAttribute('data-lucide', 'sun');
  }

  // Populate geo dropdowns
  populateStates('login-state');
  populateStates('reg-state');

  // Setup role toggles
  setupRoleToggles();

  // Setup tracker tabs
  setupTrackerTabs();

  // Login form
  document.getElementById('login-form')?.addEventListener('submit', handleLogin);

  // Register form
  document.getElementById('register-form')?.addEventListener('submit', handleRegister);

  // Raise complaint form
  document.getElementById('raise-form')?.addEventListener('submit', handleRaiseComplaint);

  // Outpass form
  document.getElementById('outpass-form')?.addEventListener('submit', handleOutpass);

  // Cleaning form
  document.getElementById('cleaning-form')?.addEventListener('submit', handleCleaning);

  // DB config form
  document.getElementById('db-config-form')?.addEventListener('submit', saveDbConfig);

  // Add inventory form
  document.getElementById('add-inventory-form')?.addEventListener('submit', handleAddInventory);

  // Add user form
  document.getElementById('add-user-form')?.addEventListener('submit', handleAddUser);

  // Sidebar navigation
  document.querySelectorAll('.nav-item[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(link.dataset.page);
    });
  });

  // Logout
  document.getElementById('btn-logout')?.addEventListener('click', logout);

  // Close modals on outside click
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  // Notifications outside click
  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('notif-dropdown');
    if (dropdown && !dropdown.classList.contains('hidden')) {
      const bell = dropdown.previousElementSibling;
      if (!dropdown.contains(e.target) && !bell?.contains(e.target)) dropdown.classList.add('hidden');
    }
  });

  // Try restore session
  const savedUser = localStorage.getItem('hc_user');
  tryAutoConnectSupabase();

  if (savedUser) {
    try {
      const user = JSON.parse(savedUser);
      loadChartJS(() => loginSuccess(user));
    } catch {
      showPage('login');
    }
  } else {
    showPage('login');
    loadChartJS(() => {});
  }

  // Init Lucide icons
  lucide.createIcons();
});
