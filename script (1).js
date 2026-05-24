// Indian Institutions Data Structure
const indianInstitutionsData = {
  "Karnataka": {
    "Bangalore": ["Indian Institute of Science (IISc)", "Christ University", "PES University", "RV College of Engineering", "BMS College of Engineering"],
    "Manipal": ["Manipal Academy of Higher Education", "Manipal Institute of Technology", "Kasturba Medical College"],
    "Mysore": ["University of Mysore", "JSS Science and Technology University"]
  },
  "Maharashtra": {
    "Mumbai": ["Indian Institute of Technology Bombay (IITB)", "University of Mumbai", "St. Xavier's College", "NMIMS", "VJTI", "DY Patil University"],
    "Pune": ["Savitribai Phule Pune University", "Fergusson College", "Symbiosis International University", "College of Engineering Pune (COEP)", "MIT World Peace University", "DY Patil International University"]
  },
  "Delhi": {
    "New Delhi": ["Indian Institute of Technology Delhi (IITD)", "University of Delhi", "Jawaharlal Nehru University", "Jamia Millia Islamia", "Delhi Technological University (DTU)", "AIIMS"]
  },
  "Tamil Nadu": {
    "Chennai": ["Indian Institute of Technology Madras (IITM)", "Anna University", "Loyola College", "SRM Institute of Science and Technology", "VIT Chennai"],
    "Vellore": ["Vellore Institute of Technology (VIT)"],
    "Coimbatore": ["Amrita Vishwa Vidyapeetham", "PSG College of Technology"]
  },
  "Haryana": {
    "Sonipat": ["OP Jindal Global University", "Ashoka University"],
    "Gurgaon": ["Amity University Gurgaon", "The NorthCap University"]
  },
  "Uttar Pradesh": {
    "Kanpur": ["Indian Institute of Technology Kanpur (IITK)"],
    "Noida": ["Amity University Noida", "Jaypee Institute of Information Technology"]
  },
  "Uttarakhand": {
    "Roorkee": ["Indian Institute of Technology Roorkee (IITR)"]
  },
  "Telangana": {
    "Hyderabad": ["Indian Institute of Technology Hyderabad (IITH)", "Osmania University", "University of Hyderabad", "IIIT Hyderabad", "BITS Pilani Hyderabad Campus"]
  },
  "West Bengal": {
    "Kolkata": ["Jadavpur University", "University of Calcutta", "Presidency University", "St. Xavier's College"],
    "Kharagpur": ["Indian Institute of Technology Kharagpur (IITKGP)"]
  },
  "Rajasthan": {
    "Pilani": ["BITS Pilani"],
    "Jaipur": ["Malaviya National Institute of Technology (MNIT)", "Manipal University Jaipur"]
  },
  "Gujarat": {
    "Ahmedabad": ["Indian Institute of Management Ahmedabad (IIMA)", "Gujarat University", "Nirma University"],
    "Gandhinagar": ["Indian Institute of Technology Gandhinagar (IITGN)"]
  }
};

// Data Models & State
let users = JSON.parse(localStorage.getItem('sb_users')) || [];
let complaints = JSON.parse(localStorage.getItem('sb_complaints')) || [];
let notices = JSON.parse(localStorage.getItem('sb_notices')) || [];
let inventory = JSON.parse(localStorage.getItem('sb_inventory')) || [
  { id: 'INV-1', name: 'LED Bulb 9W', category: 'Electrical', stock: 45, status: 'Good' },
  { id: 'INV-2', name: 'Shower Head', category: 'Plumbing', stock: 12, status: 'Low' },
  { id: 'INV-3', name: 'Door Hinge', category: 'Carpentry', stock: 5, status: 'Critical' },
  { id: 'INV-4', name: 'CAT6 Cable (m)', category: 'Internet', stock: 200, status: 'Good' }
];
let notifications = JSON.parse(localStorage.getItem('sb_notifications')) || [];
let outpasses = JSON.parse(localStorage.getItem('sb_outpasses')) || [];
let cleanings = JSON.parse(localStorage.getItem('sb_cleanings')) || [];
let visitors = JSON.parse(localStorage.getItem('sb_visitors')) || [];
let currentUser = JSON.parse(localStorage.getItem('sb_currentUser')) || null;

let supabaseClient = null;
let dbConfig = JSON.parse(localStorage.getItem('sb_db_config')) || null;

let activeRoleTab = 'student';
let activeRegRoleTab = 'student';
let currentTabFilter = 'All';

// Chart instances to destroy/recreate
let donutChartInstance = null;
let barChartInstance = null;

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
  if (localStorage.getItem('theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  setupEventListeners();
  populateStates();
  populateRegStates();
  await initSupabase();
  if (currentUser) {
    loginUser(currentUser, false);
  } else {
    showPage('login');
  }
  if (window.lucide) window.lucide.createIcons();
});

function setupEventListeners() {
  // Navigation
  document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = e.target.closest('.nav-item').dataset.page;
      navigate(page);
    });
  });

  // Login Role Tabs
  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      activeRoleTab = e.target.dataset.role;
      if (activeRoleTab === 'admin') {
        document.querySelectorAll('.student-only, .tech-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.admin-only').forEach(el => el.classList.remove('hidden'));
        const loginId = document.getElementById('login-id'); if(loginId) loginId.removeAttribute('required');
        const techId = document.getElementById('login-tech-id'); if(techId) techId.removeAttribute('required');
        const empId = document.getElementById('login-emp-id'); if(empId) empId.setAttribute('required', 'true');
      } else if (activeRoleTab === 'technician') {
        document.querySelectorAll('.student-only, .admin-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.tech-only').forEach(el => el.classList.remove('hidden'));
        const loginId = document.getElementById('login-id'); if(loginId) loginId.removeAttribute('required');
        const empId = document.getElementById('login-emp-id'); if(empId) empId.removeAttribute('required');
        const techId = document.getElementById('login-tech-id'); if(techId) techId.setAttribute('required', 'true');
      } else {
        document.querySelectorAll('.admin-only, .tech-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.student-only').forEach(el => el.classList.remove('hidden'));
        const empId = document.getElementById('login-emp-id'); if(empId) empId.removeAttribute('required');
        const techId = document.getElementById('login-tech-id'); if(techId) techId.removeAttribute('required');
        const loginId = document.getElementById('login-id'); if(loginId) loginId.setAttribute('required', 'true');
      }
    });
  });

  // Register Role Tabs
  document.querySelectorAll('.reg-role-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.reg-role-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      activeRegRoleTab = e.target.dataset.role;
      if (activeRegRoleTab === 'admin') {
        document.querySelectorAll('.reg-student-only, .reg-tech-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.reg-admin-only').forEach(el => el.classList.remove('hidden'));
        const loginId = document.getElementById('reg-id'); if(loginId) loginId.removeAttribute('required');
        const techId = document.getElementById('reg-tech-id'); if(techId) techId.removeAttribute('required');
        const empId = document.getElementById('reg-emp-id'); if(empId) empId.setAttribute('required', 'true');
        document.getElementById('reg-block').removeAttribute('required');
        document.getElementById('reg-room').removeAttribute('required');
      } else if (activeRegRoleTab === 'technician') {
        document.querySelectorAll('.reg-student-only, .reg-admin-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.reg-tech-only').forEach(el => el.classList.remove('hidden'));
        const loginId = document.getElementById('reg-id'); if(loginId) loginId.removeAttribute('required');
        const empId = document.getElementById('reg-emp-id'); if(empId) empId.removeAttribute('required');
        const techId = document.getElementById('reg-tech-id'); if(techId) techId.setAttribute('required', 'true');
        document.getElementById('reg-block').removeAttribute('required');
        document.getElementById('reg-room').removeAttribute('required');
      } else {
        document.querySelectorAll('.reg-admin-only, .reg-tech-only').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.reg-student-only').forEach(el => el.classList.remove('hidden'));
        const empId = document.getElementById('reg-emp-id'); if(empId) empId.removeAttribute('required');
        const techId = document.getElementById('reg-tech-id'); if(techId) techId.removeAttribute('required');
        const loginId = document.getElementById('reg-id'); if(loginId) loginId.setAttribute('required', 'true');
        document.getElementById('reg-block').setAttribute('required', 'true');
        document.getElementById('reg-room').setAttribute('required', 'true');
      }
    });
  });

  // Login Form Submit
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleLogin();
    });
  }

  // Register Form Submit
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await handleRegister();
    });
  }

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    localStorage.removeItem('sb_currentUser');
    currentUser = null;
    showPage('login');
    showToast('Logged out successfully', 'success');
  });

  // Raise Form Submit
  const raiseForm = document.getElementById('raise-form');
  if(raiseForm) {
    raiseForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await submitTicket();
    });
  }

  // Tracker Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      const target = e.target.closest('.tab-btn');
      target.classList.add('active');
      currentTabFilter = target.dataset.filter;
      renderTracker();
    });
  });
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const targetPage = document.getElementById(`page-${pageId}`);
  if(targetPage) targetPage.classList.add('active');

  const appLayout = document.getElementById('app-layout');

  if (pageId === 'login' || pageId === 'register') {
    appLayout.classList.add('hidden');
    document.documentElement.removeAttribute('data-theme'); // Force Light Mode for login/register
  } else {
    appLayout.classList.remove('hidden');
    if (localStorage.getItem('theme') === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark'); // Restore user preference
    }
    
    // Update nav active states
    document.querySelectorAll('.nav-item').forEach(link => {
      link.classList.remove('active');
      if (link.dataset.page === pageId) link.classList.add('active');
    });

    // Handle Role Nav Items
    document.querySelectorAll('.admin-only-nav, .tech-only-nav, .student-only-nav').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.admin-only-section, .tech-only-section, .student-only-section').forEach(el => el.classList.add('hidden'));

    if (currentUser && currentUser.role === 'admin') {
      document.querySelectorAll('.admin-only-nav, .admin-only-section').forEach(el => el.classList.remove('hidden'));
    } else if (currentUser && currentUser.role === 'technician') {
      document.querySelectorAll('.tech-only-nav, .tech-only-section').forEach(el => el.classList.remove('hidden'));
    } else {
      document.querySelectorAll('.student-only-nav, .student-only-section').forEach(el => el.classList.remove('hidden'));
    }

    checkNotices();
  }
}

function navigate(pageId) {
  if ((pageId === 'admin' || pageId === 'inventory' || pageId === 'admin-outpass') && currentUser.role !== 'admin') return;
  if (pageId === 'technician' && currentUser.role !== 'technician') return;
  if ((pageId === 'raise' || pageId === 'tracker' || pageId === 'dashboard' || pageId === 'outpass' || pageId === 'mess' || pageId === 'cleaning' || pageId === 'visitors') && currentUser.role === 'admin') return;
  
  showPage(pageId);
  
  if (pageId === 'dashboard') renderDashboard();
  if (pageId === 'raise') initRaiseForm();
  if (pageId === 'tracker') renderTracker();
  if (pageId === 'admin') renderAdmin();
  if (pageId === 'mess') renderMessMenu();
  if (pageId === 'cleaning') renderCleaning();
  if (pageId === 'inventory') renderInventory();
  if (pageId === 'technician') renderTechnician();
  if (pageId === 'outpass') renderOutpass();
  if (pageId === 'admin-outpass') renderAdminOutpass();
  if (pageId === 'visitors') renderVisitors();
  
  if (window.lucide) window.lucide.createIcons();
}

window.populateStates = function() {
  const stateSelect = document.getElementById('login-state');
  if(!stateSelect) return;
  stateSelect.innerHTML = '<option value="" disabled selected>Select State...</option>';
  Object.keys(indianInstitutionsData).sort().forEach(state => {
    stateSelect.innerHTML += `<option value="${state}">${state}</option>`;
  });
}

window.populateCities = function() {
  const state = document.getElementById('login-state').value;
  const citySelect = document.getElementById('login-city');
  const instSelect = document.getElementById('login-institution');
  
  instSelect.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  instSelect.disabled = true;
  
  if(!state) return;
  
  citySelect.innerHTML = '<option value="" disabled selected>Select City...</option>';
  Object.keys(indianInstitutionsData[state]).sort().forEach(city => {
    citySelect.innerHTML += `<option value="${city}">${city}</option>`;
  });
  citySelect.disabled = false;
}

window.populateInstitutions = function() {
  const state = document.getElementById('login-state').value;
  const city = document.getElementById('login-city').value;
  const instSelect = document.getElementById('login-institution');
  
  if(!state || !city) return;
  
  instSelect.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  indianInstitutionsData[state][city].sort().forEach(inst => {
    instSelect.innerHTML += `<option value="${inst}">${inst}</option>`;
  });
  instSelect.innerHTML += `<option value="Other">Other...</option>`;
  instSelect.disabled = false;
  handleInstitutionChange();
}

window.handleInstitutionChange = function() {
  const instSelect = document.getElementById('login-institution');
  const otherInput = document.getElementById('login-institution-other');
  if(!instSelect || !otherInput) return;
  
  if(instSelect.value === 'Other') {
    otherInput.classList.remove('hidden');
    otherInput.setAttribute('required', 'true');
  } else {
    otherInput.classList.add('hidden');
    otherInput.removeAttribute('required');
    otherInput.value = '';
  }
}

window.populateRegStates = function() {
  const stateSelect = document.getElementById('reg-state');
  if(!stateSelect) return;
  stateSelect.innerHTML = '<option value="" disabled selected>Select State...</option>';
  Object.keys(indianInstitutionsData).sort().forEach(state => {
    stateSelect.innerHTML += `<option value="${state}">${state}</option>`;
  });
}

window.populateRegCities = function() {
  const state = document.getElementById('reg-state').value;
  const citySelect = document.getElementById('reg-city');
  const instSelect = document.getElementById('reg-institution');
  
  instSelect.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  instSelect.disabled = true;
  
  if(!state) return;
  
  citySelect.innerHTML = '<option value="" disabled selected>Select City...</option>';
  Object.keys(indianInstitutionsData[state]).sort().forEach(city => {
    citySelect.innerHTML += `<option value="${city}">${city}</option>`;
  });
  citySelect.disabled = false;
}

window.populateRegInstitutions = function() {
  const state = document.getElementById('reg-state').value;
  const city = document.getElementById('reg-city').value;
  const instSelect = document.getElementById('reg-institution');
  
  if(!state || !city) return;
  
  instSelect.innerHTML = '<option value="" disabled selected>Select Institution...</option>';
  indianInstitutionsData[state][city].sort().forEach(inst => {
    instSelect.innerHTML += `<option value="${inst}">${inst}</option>`;
  });
  instSelect.innerHTML += `<option value="Other">Other...</option>`;
  instSelect.disabled = false;
  handleRegInstitutionChange();
}

window.handleRegInstitutionChange = function() {
  const instSelect = document.getElementById('reg-institution');
  const otherInput = document.getElementById('reg-institution-other');
  if(!instSelect || !otherInput) return;
  
  if(instSelect.value === 'Other') {
    otherInput.classList.remove('hidden');
    otherInput.setAttribute('required', 'true');
  } else {
    otherInput.classList.add('hidden');
    otherInput.removeAttribute('required');
    otherInput.value = '';
  }
}

window.previewRegPhoto = function(event) {
  const file = event.target.files[0];
  const preview = document.getElementById('reg-photo-preview');
  if (file && preview) {
    preview.innerHTML = `<i data-lucide="check-circle" class="w-4 h-4"></i> ${file.name}`;
    preview.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
  }
}

async function handleRegister() {
  let institution = document.getElementById('reg-institution').value;
  if (institution === 'Other') {
    institution = document.getElementById('reg-institution-other').value;
  }
  const name = document.getElementById('reg-name').value;
  const password = document.getElementById('reg-password').value;
  const email = document.getElementById('reg-email').value;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showToast('Please enter a valid email address.', 'error');
    return;
  }

  if (password.length < 8) {
    showToast('Password must be at least 8 characters/digits long.', 'error');
    return;
  }
  
  let loginId;
  let idFormatValid = false;
  let expectedFormat = '';

  if (activeRegRoleTab === 'student') {
    loginId = document.getElementById('reg-id').value;
    expectedFormat = 'STUXXXX (e.g., STU0001)';
    if (/^STU\d{4,}$/.test(loginId)) idFormatValid = true;
  } else if (activeRegRoleTab === 'admin') {
    loginId = document.getElementById('reg-emp-id').value;
    expectedFormat = 'ADMXXXX (e.g., ADM0001)';
    if (/^ADM\d{4,}$/.test(loginId)) idFormatValid = true;
  } else {
    loginId = document.getElementById('reg-tech-id').value;
    expectedFormat = 'STAXXXX (e.g., STA0001)';
    if (/^STA\d{4,}$/.test(loginId)) idFormatValid = true;
  }

  if (!idFormatValid) {
    showToast(`Invalid ID format. Expected ${expectedFormat}`, 'error');
    return;
  }

  if(users.find(u => u.loginId === loginId)) {
    showToast('ID already exists. Please use a unique ID.', 'error');
    return;
  }
  
  if(users.find(u => u.email === email)) {
    showToast('Email already registered.', 'error');
    return;
  }

  const room = activeRegRoleTab === 'student' ? document.getElementById('reg-room').value : '';
  const block = activeRegRoleTab === 'student' ? document.getElementById('reg-block').value : '';

  const user = {
    id: 'USR-' + Date.now(),
    loginId: loginId,
    name: name,
    email: email,
    password: password,
    institution: institution,
    role: activeRegRoleTab,
    room: room,
    block: block
  };
  
  await dbInsert('users', user);
  
  currentUser = user;
  localStorage.setItem('sb_currentUser', JSON.stringify(currentUser));
  
  document.getElementById('register-form').reset();
  const preview = document.getElementById('reg-photo-preview');
  if(preview) preview.classList.add('hidden');
  
  loginUser(currentUser, true);
}



function handleLogin() {
  let institution = document.getElementById('login-institution').value;
  if (institution === 'Other') {
    institution = document.getElementById('login-institution-other').value;
  }
  const password = document.getElementById('login-password').value;
  
  let idField;
  if (activeRoleTab === 'student') idField = document.getElementById('login-id').value;
  else if (activeRoleTab === 'admin') idField = document.getElementById('login-emp-id').value;
  else idField = document.getElementById('login-tech-id').value;
  
  if(!idField) return;

  let user = users.find(u => u.loginId === idField);
  
  if (!user) {
    showToast('User not found. Please register first.', 'error');
    return;
  }
  
  if (user.password && user.password !== password) {
    showToast('Incorrect password.', 'error');
    return;
  }
  
  currentUser = user;
  localStorage.setItem('sb_currentUser', JSON.stringify(currentUser));
  loginUser(currentUser, true);
}

function loginUser(user, showNotice) {
  const navName = document.getElementById('nav-user-name');
  if(navName) navName.textContent = user.name;
  
  const navAv = document.getElementById('nav-avatar');
  if(navAv) navAv.textContent = user.name.charAt(0).toUpperCase();

  const navInst = document.getElementById('nav-institution');
  if(navInst) navInst.textContent = user.institution;

  if (showNotice) showToast(`Signed in as ${user.name}`, 'success');
  
  if (user.role === 'admin') {
    navigate('admin');
  } else if (user.role === 'technician') {
    navigate('technician');
  } else {
    navigate('dashboard');
  }
}

// Toast System
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if(!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = type === 'success' ? '<i data-lucide="check-circle" class="w-4 h-4 text-green"></i>' : (type === 'error' ? '<i data-lucide="alert-triangle" class="w-4 h-4 text-red-600"></i>' : '<i data-lucide="info" class="w-4 h-4 text-blue"></i>');
  toast.innerHTML = `<span class="flex items-center justify-center">${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();
  
  setTimeout(() => {
    toast.style.animation = 'slideUp 0.3s forwards reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function checkNotices() {
  const banner = document.getElementById('announcement-banner');
  const bannerText = document.getElementById('banner-text');
  if(!banner || !bannerText) return;
  
  if (notices.length > 0) {
    bannerText.textContent = `Warden Announcement: ${notices[notices.length-1].text}`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

/* --- Student Dashboard --- */
function renderDashboard() {
  if(!currentUser) return;
  
  const dName = document.getElementById('dash-name');
  if(dName) dName.textContent = currentUser.name.split(' ')[0];
  
  const dRoom = document.getElementById('dash-room-info');
  if(dRoom && currentUser.role === 'student') dRoom.textContent = `Room ${currentUser.room} â€¢ ${currentUser.block}`;

  const dDate = document.getElementById('dash-date');
  if(dDate) {
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    dDate.textContent = new Date().toLocaleDateString('en-US', options);
  }

  const userComplaints = complaints.filter(c => c.userId === currentUser.id);
  
  const total = userComplaints.length;
  const pending = userComplaints.filter(c => c.status === 'Pending').length;
  const progress = userComplaints.filter(c => c.status === 'In Progress').length;
  const resolved = userComplaints.filter(c => c.status === 'Resolved').length;

  const elTotal = document.getElementById('metric-total'); if(elTotal) elTotal.textContent = total;
  const elPend = document.getElementById('metric-pending'); if(elPend) elPend.textContent = pending;
  const elProg = document.getElementById('metric-progress'); if(elProg) elProg.textContent = progress;
  const elRes = document.getElementById('metric-resolved'); if(elRes) elRes.textContent = resolved;

  renderDonutChart(userComplaints);
  renderTimeline(userComplaints);
}

function renderTimeline(userComplaints) {
  const tl = document.getElementById('dash-timeline');
  if(!tl) return;
  tl.innerHTML = '';
  
  const recent = [...userComplaints].sort((a,b) => b.timestamp - a.timestamp).slice(0, 5);
  
  if(recent.length === 0) {
    tl.innerHTML = '<div class="text-sm text-muted">No recent activity.</div>';
    return;
  }

  recent.forEach(c => {
    let statusText = c.status === 'Pending' ? 'raised a ticket' : c.status === 'In Progress' ? 'ticket marked in progress' : 'ticket resolved';
    let icon = c.status === 'Pending' ? '<i data-lucide="file-text" class="w-4 h-4"></i>' : c.status === 'In Progress' ? '<i data-lucide="settings" class="w-4 h-4"></i>' : '<i data-lucide="check-circle" class="w-4 h-4 text-green"></i>';
    
    tl.innerHTML += `
      <div class="timeline-item">
        <div class="time-icon">${icon}</div>
        <div class="timeline-content">
          <div class="title">${c.id} - ${c.category}</div>
          <div class="desc">You ${statusText}.</div>
          <div class="time">${new Date(c.timestamp).toLocaleString()}</div>
        </div>
      </div>
    `;
  });
  if (window.lucide) window.lucide.createIcons();
}

function renderDonutChart(userComplaints) {
  const canvas = document.getElementById('donut-chart');
  const empty = document.getElementById('donut-empty');
  if(!canvas || !empty) return;

  if (donutChartInstance) donutChartInstance.destroy();

  if(userComplaints.length === 0) {
    empty.style.display = 'block';
    canvas.style.display = 'none';
    return;
  } else {
    empty.style.display = 'none';
    canvas.style.display = 'block';
  }

  const ctx = canvas.getContext('2d');
  const categories = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Internet', 'Other'];
  const counts = categories.map(cat => userComplaints.filter(c => c.category === cat).length);
  const colors = ['#F59E0B', '#3B82F6', '#8B5CF6', '#10B981', '#06B6D4', '#9CA3AF'];

  // Native Canvas Donut
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const total = counts.reduce((a,b) => a+b, 0);
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 10;
  
  let startAngle = -Math.PI / 2;
  
  counts.forEach((count, i) => {
    if(count === 0) return;
    const sliceAngle = (count / total) * 2 * Math.PI;
    
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[i];
    ctx.fill();
    
    startAngle += sliceAngle;
  });

  // Inner circle for donut
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.6, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  
  // Total Text
  ctx.fillStyle = '#1A1A2E';
  ctx.font = 'bold 20px Nunito';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(total, cx, cy);
}

/* --- Raise Complaint --- */
function initRaiseForm() {
  const room = document.getElementById('raise-room');
  const block = document.getElementById('raise-block');
  if(room) room.value = currentUser.room || '';
  if(block) block.value = currentUser.block || '';
  updatePreview();
}

window.updatePreview = function() {
  const cat = document.getElementById('raise-category');
  const sub = document.getElementById('raise-sub');
  const desc = document.getElementById('raise-desc');
  
  let urg = 'Low';
  const urgEls = document.getElementsByName('urgency');
  for(let i=0; i<urgEls.length; i++) {
    if(urgEls[i].checked) urg = urgEls[i].value;
  }

  const pCat = document.getElementById('prev-category');
  const pSub = document.getElementById('prev-sub');
  const pLoc = document.getElementById('prev-location');
  const pUrg = document.getElementById('prev-urgency');
  const pDesc = document.getElementById('prev-desc');

  if(pCat) pCat.textContent = cat && cat.value ? cat.value : 'Select Category';
  if(pSub) pSub.textContent = sub && sub.value ? sub.value : 'Sub-category';
  if(pLoc) pLoc.textContent = `Room ${currentUser.room}, ${currentUser.block}`;
  
  if(pUrg) {
    pUrg.textContent = urg;
    pUrg.className = 'font-semibold ' + (urg==='Low'?'text-green':(urg==='Medium'?'text-yellow':'text-red-600'));
  }
  
  if(pDesc) pDesc.textContent = desc && desc.value ? desc.value : '...';
}

function generateTicketID() {
  const count = complaints.length + 1;
  const padded = count.toString().padStart(4, '0');
  return `TKT-${new Date().getFullYear()}-${padded}`;
}

window.submitTicket = async function() {
  const cat = document.getElementById('raise-category').value;
  const sub = document.getElementById('raise-sub').value;
  const desc = document.getElementById('raise-desc').value;
  const timePref = document.getElementById('raise-time').value;
  
  let urg = 'Low';
  const urgEls = document.getElementsByName('urgency');
  for(let i=0; i<urgEls.length; i++) {
    if(urgEls[i].checked) urg = urgEls[i].value;
  }

  const newTicket = {
    id: generateTicketID(),
    userId: currentUser.id,
    userName: currentUser.name,
    room: currentUser.room,
    category: cat,
    subCategory: sub,
    urgency: urg,
    description: desc,
    timePref: timePref,
    status: 'Pending',
    timestamp: Date.now(),
    assignedTo: 'Unassigned',
    comment: ''
  };

  await dbInsert('complaints', newTicket);
  
  // Show Modal
  const modal = document.getElementById('success-modal');
  const tId = document.getElementById('modal-ticket-id');
  const tEta = document.getElementById('modal-eta');
  
  if(tId) tId.textContent = newTicket.id;
  if(tEta) tEta.textContent = urg === 'High' ? '2-4 hours' : '24-48 hours';
  
  if(modal) modal.classList.remove('hidden');
  
  document.getElementById('raise-form').reset();
  updatePreview();
}

window.closeSuccessModal = function() {
  const modal = document.getElementById('success-modal');
  if(modal) modal.classList.add('hidden');
  navigate('tracker');
}

/* --- Tracker --- */
function renderTracker() {
  const tbody = document.getElementById('tracker-tbody');
  const empty = document.getElementById('tracker-empty');
  if(!tbody || !empty) return;

  const search = document.getElementById('track-search').value.toLowerCase();
  const catFilter = document.getElementById('track-category').value;
  const urgFilter = document.getElementById('track-urgency').value;

  let list = complaints.filter(c => c.userId === currentUser.id);

  // Update Badges before filtering by currentTabFilter
  const counts = { All: list.length, Pending: 0, "In Progress": 0, Resolved: 0, Closed: 0 };
  list.forEach(c => {
    if(counts[c.status] !== undefined) counts[c.status]++;
  });
  
  document.getElementById('badge-all').textContent = counts.All;
  document.getElementById('badge-pending').textContent = counts.Pending;
  document.getElementById('badge-progress').textContent = counts["In Progress"];
  document.getElementById('badge-resolved').textContent = counts.Resolved;
  document.getElementById('badge-closed').textContent = counts.Closed;

  // Apply tab filter
  if(currentTabFilter !== 'All') {
    list = list.filter(c => c.status === currentTabFilter);
  }

  // Apply bar filters
  if(catFilter !== 'All') list = list.filter(c => c.category === catFilter);
  if(urgFilter !== 'All') list = list.filter(c => c.urgency === urgFilter);
  if(search) {
    list = list.filter(c => c.id.toLowerCase().includes(search) || c.description.toLowerCase().includes(search));
  }

  tbody.innerHTML = '';
  
  if(list.length === 0) {
    empty.classList.remove('hidden');
    tbody.parentElement.classList.add('hidden');
  } else {
    empty.classList.add('hidden');
    tbody.parentElement.classList.remove('hidden');

    list.sort((a,b) => b.timestamp - a.timestamp).forEach(c => {
      
      const badgeCls = c.status === 'Pending' ? 'badge-pending' : c.status === 'In Progress' ? 'badge-progress' : c.status === 'Resolved' ? 'badge-resolved' : 'badge-closed';
      const urgBadge = c.urgency === 'High' ? 'badge-high' : c.urgency === 'Medium' ? 'badge-pending' : 'badge-resolved';

      const tr = document.createElement('tr');
      tr.onclick = () => toggleRow(c.id);
      
      tr.innerHTML = `
        <td class="font-bold text-indigo">${c.id}</td>
        <td>${c.category}</td>
        <td class="text-muted" style="max-width:150px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.description}</td>
        <td>${c.room}</td>
        <td><span class="badge ${urgBadge}">${c.urgency}</span></td>
        <td>${new Date(c.timestamp).toLocaleDateString()}</td>
        <td><span class="badge ${badgeCls}">${c.status}</span></td>
        <td><span class="icon text-muted"><i data-lucide="chevron-down" class="w-4 h-4"></i></span></td>
      `;

      const trExp = document.createElement('tr');
      trExp.id = `exp-${c.id}`;
      trExp.className = 'row-expanded';
      trExp.innerHTML = `
        <td colspan="8">
          <div class="expanded-content">
            <div class="flex-between mb-4">
              <h4 class="font-bold font-nunito text-lg">${c.subCategory || c.category}</h4>
              <div class="text-sm">Assigned To: <span class="font-semibold">${c.assignedTo}</span></div>
            </div>
            <p class="text-sm bg-gray-50 p-3 rounded mb-4">${c.description}</p>
            <div class="text-sm mb-4">
              <span class="text-secondary">Warden Comment: </span>
              <span class="font-semibold italic">${c.comment || 'No comments yet.'}</span>
            </div>
            ${c.status === 'Resolved' && !c.rating ? `
            <div class="mt-4 pt-4 border-t">
              <div class="text-sm font-bold mb-2">Rate your resolution experience:</div>
              <div class="flex gap-2">
                ${[1,2,3,4,5].map(n => `<button class="btn btn-outline btn-sm px-2" onclick="submitRating('${c.id}', ${n})">â­ ${n}</button>`).join('')}
              </div>
            </div>
            ` : c.rating ? `
            <div class="mt-4 pt-4 border-t">
              <span class="text-sm font-bold">Your Rating: </span> <span class="text-yellow">${'â­'.repeat(c.rating)}</span>
            </div>
            ` : ''}
          </div>
        </td>
      `;

      tbody.appendChild(tr);
      tbody.appendChild(trExp);
    });
    if (window.lucide) window.lucide.createIcons();
  }
}

window.toggleRow = function(id) {
  const el = document.getElementById(`exp-${id}`);
  if(el) {
    el.classList.toggle('active');
  }
}

/* --- Admin Panel --- */
function renderAdmin() {
  if(currentUser.role !== 'admin') return;

  const totalOpen = complaints.filter(c => c.status === 'Pending' || c.status === 'In Progress').length;
  const resolvedToday = complaints.filter(c => c.status === 'Resolved' && new Date(c.timestamp).toDateString() === new Date().toDateString()).length;

  const oTotal = document.getElementById('admin-total-open'); if(oTotal) oTotal.textContent = totalOpen;
  const rToday = document.getElementById('admin-resolved-today'); if(rToday) rToday.textContent = resolvedToday;

  const tbody = document.getElementById('admin-tbody');
  const empty = document.getElementById('admin-empty');
  if(!tbody || !empty) return;

  const search = document.getElementById('admin-search').value.toLowerCase();
  
  let list = [...complaints];
  if(search) {
    list = list.filter(c => c.id.toLowerCase().includes(search) || c.userName.toLowerCase().includes(search));
  }

  tbody.innerHTML = '';
  if(list.length === 0) {
    empty.classList.remove('hidden');
    tbody.parentElement.classList.add('hidden');
  } else {
    empty.classList.add('hidden');
    tbody.parentElement.classList.remove('hidden');

    list.sort((a,b) => b.timestamp - a.timestamp).forEach(c => {
      const isEscalated = c.urgency === 'High' && c.status === 'Pending'; // Mock SLA condition
      const urgBadge = c.urgency === 'High' ? 'badge-high' : c.urgency === 'Medium' ? 'badge-pending' : 'badge-resolved';

      const tr = document.createElement('tr');
      if (isEscalated) tr.style.backgroundColor = '#FEF2F2';
      
      tr.innerHTML = `
        <td class="font-bold">${c.id} ${isEscalated ? '<span class="text-xs text-red-600 block mt-1"><i data-lucide="alert-circle" class="w-3 h-3 inline"></i> SLA Breach</span>' : ''}</td>
        <td>
          <div class="font-semibold">${c.userName}</div>
          <div class="text-xs text-muted">Room ${c.room}</div>
        </td>
        <td>${c.category}</td>
        <td><span class="badge ${urgBadge}">${c.urgency}</span></td>
        <td>
          <select class="border rounded" onchange="updateAdminTicket('${c.id}', 'status', this.value)">
            <option value="Pending" ${c.status==='Pending'?'selected':''}>Pending</option>
            <option value="In Progress" ${c.status==='In Progress'?'selected':''}>In Progress</option>
            <option value="Resolved" ${c.status==='Resolved'?'selected':''}>Resolved</option>
            <option value="Closed" ${c.status==='Closed'?'selected':''}>Closed</option>
          </select>
        </td>
        <td>
          <input type="text" class="border rounded" value="${c.assignedTo}" placeholder="Name..." onblur="updateAdminTicket('${c.id}', 'assignedTo', this.value)">
        </td>
        <td>
          <input type="text" class="border rounded" value="${c.comment || ''}" placeholder="Add comment..." onblur="updateAdminTicket('${c.id}', 'comment', this.value)">
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  renderAdminRoster();
  renderAdminBarChart();
}

window.updateAdminTicket = async function(id, field, value) {
  const idx = complaints.findIndex(c => c.id === id);
  if(idx > -1) {
    await dbUpdate('complaints', id, { [field]: value });
    showToast(`Updated ticket ${id}`, 'success');
  }
}

function renderAdminRoster() {
  const tbStud = document.getElementById('roster-students');
  const tbStaff = document.getElementById('roster-staff');
  const tbAdmin = document.getElementById('roster-admins');
  
  if(tbStud) tbStud.innerHTML = '';
  if(tbStaff) tbStaff.innerHTML = '';
  if(tbAdmin) tbAdmin.innerHTML = '';
  
  users.forEach(s => {
    const sComps = complaints.filter(c => c.userId === s.id);
    const tr = document.createElement('tr');
    
    if (s.role === 'student') {
      tr.innerHTML = `
        <td class="font-semibold">${s.room || '-'}</td>
        <td class="font-bold">${s.name}</td>
        <td class="text-muted">${s.loginId}</td>
        <td><span class="badge badge-progress">${sComps.length}</span></td>
      `;
      if(tbStud) tbStud.appendChild(tr);
    } 
    else if (s.role === 'technician') {
      const resolvedCount = sComps.filter(c => c.status === 'Resolved').length;
      tr.innerHTML = `
        <td class="font-semibold">${s.loginId}</td>
        <td class="font-bold">${s.name}</td>
        <td><span class="badge badge-resolved">${resolvedCount} Resolved</span></td>
      `;
      if(tbStaff) tbStaff.appendChild(tr);
    }
    else if (s.role === 'admin') {
      tr.innerHTML = `
        <td class="font-semibold">${s.loginId}</td>
        <td class="font-bold">${s.name}</td>
        <td><span class="badge badge-resolved">Active</span></td>
      `;
      if(tbAdmin) tbAdmin.appendChild(tr);
    }
  });
}

function renderAdminBarChart() {
  const canvas = document.getElementById('admin-bar-chart');
  if(!canvas) return;

  const ctx = canvas.getContext('2d');
  // clear previous
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Set physical pixel dimensions based on CSS size
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;

  const categories = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Internet', 'Other'];
  const counts = categories.map(cat => complaints.filter(c => c.category === cat).length);
  const max = Math.max(...counts, 5);
  
  const padding = 30;
  const chartWidth = canvas.width - padding * 2;
  const chartHeight = canvas.height - padding * 2;
  const barWidth = Math.min(40, (chartWidth / categories.length) - 10);
  
  ctx.fillStyle = '#6B7280';
  ctx.font = '12px DM Sans';
  ctx.textAlign = 'center';

  counts.forEach((count, i) => {
    const x = padding + i * (chartWidth / categories.length) + ((chartWidth / categories.length) / 2);
    const barHeight = (count / max) * chartHeight;
    const y = canvas.height - padding - barHeight;
    
    // Draw bar
    ctx.fillStyle = '#3B3BCA';
    ctx.beginPath();
    ctx.roundRect(x - barWidth/2, y, barWidth, barHeight, [4, 4, 0, 0]);
    ctx.fill();
    
    // Draw labels
    ctx.fillStyle = '#6B7280';
    ctx.fillText(categories[i].substring(0,3), x, canvas.height - 10);
    if(count > 0) {
      ctx.fillText(count, x, y - 5);
    }
  });
}

window.postNotice = async function() {
  const text = document.getElementById('notice-text').value;
  if (!text.trim()) return;
  const newNotice = { text, date: Date.now() };
  
  if (supabaseClient) {
    try {
      await supabaseClient.from('notices').delete().neq('id', 0);
    } catch(e) {}
  }
  
  notices = [newNotice];
  localStorage.setItem('sb_notices', JSON.stringify(notices));
  
  if (supabaseClient) {
    try {
      await supabaseClient.from('notices').insert([{ text: newNotice.text, date: newNotice.date }]);
    } catch (err) {
      console.error('Failed to post notice in cloud:', err);
    }
  }
  document.getElementById('notice-text').value = '';
  showToast('Notice published', 'success');
}

window.clearNotice = async function() {
  if (supabaseClient) {
    try {
      await supabaseClient.from('notices').delete().neq('id', 0);
    } catch (err) {
      console.error('Failed to clear notices in cloud:', err);
    }
  }
  notices = [];
  localStorage.setItem('sb_notices', JSON.stringify(notices));
  document.getElementById('notice-text').value = '';
  showToast('Notice cleared', 'info');
}

window.exportStudentCSV = function() {
  const list = complaints.filter(c => c.userId === currentUser.id);
  exportCSV(list, 'my_complaints.csv');
}

window.exportAdminCSV = function() {
  exportCSV(complaints, 'all_complaints_log.csv');
}

function exportCSV(data, filename) {
  if(data.length === 0) {
    showToast('No data to export', 'error');
    return;
  }
  const headers = ['Ticket ID', 'Category', 'Room', 'Urgency', 'Status', 'Assigned To', 'Date Raised'];
  const rows = data.map(c => [
    c.id, c.category, c.room, c.urgency, c.status, c.assignedTo, new Date(c.timestamp).toLocaleDateString()
  ]);
  
  const csvContent = "data:text/csv;charset=utf-8," 
    + headers.join(',') + "\n" 
    + rows.map(e => e.map(item => `"${item}"`).join(",")).join("\n");
    
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// --- New Features Logic ---

/* QR Scanner */
// QR scanning features removed

/* Notifications Dropdown */
window.toggleNotifications = function() {
  const dropdown = document.getElementById('notif-dropdown');
  if(dropdown) dropdown.classList.toggle('hidden');
  
  // clear badge
  const badge = document.getElementById('notif-badge');
  if(badge) badge.classList.add('hidden');
}

/* Inventory Management */
window.renderInventory = function() {
  const tbody = document.getElementById('inventory-tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  inventory.forEach(item => {
    let badgeCls = item.status === 'Good' ? 'badge-resolved' : (item.status === 'Low' ? 'badge-pending' : 'badge-high');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="font-bold">${item.name}</td>
      <td>${item.category}</td>
      <td>${item.stock}</td>
      <td><span class="badge ${badgeCls}">${item.status}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="showToast('Restocked ${item.name}','success')">Restock</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  if (window.lucide) window.lucide.createIcons();
}

window.addInventoryItem = function() {
  document.getElementById('add-inventory-modal').classList.remove('hidden');
}

window.closeAddInventoryModal = function() {
  document.getElementById('add-inventory-modal').classList.add('hidden');
  document.getElementById('add-inventory-form').reset();
}

document.addEventListener('DOMContentLoaded', () => {
  const invForm = document.getElementById('add-inventory-form');
  if (invForm) {
    invForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('add-inv-name').value;
      const category = document.getElementById('add-inv-category').value;
      const stock = parseInt(document.getElementById('add-inv-stock').value, 10);
      const status = document.getElementById('add-inv-status').value;

      const newItem = {
        id: 'INV-' + Date.now(),
        name: name,
        category: category,
        stock: stock,
        status: status
      };

      await dbInsert('inventory', newItem);
      
      closeAddInventoryModal();
      showToast(`Successfully added ${name} to inventory`, 'success');
      if (typeof renderInventory === 'function') renderInventory();
    });
  }
});

/* Technician Portal */
window.renderTechnician = function() {
  const container = document.getElementById('tech-tasks-container');
  if(!container) return;
  container.innerHTML = '';
  
  // Find tasks assigned to this tech (or just show some unassigned/in-progress for demo)
  let techTasks = complaints.filter(c => c.status === 'In Progress' || c.status === 'Pending');
  
  document.getElementById('tech-assigned').textContent = techTasks.length;
  document.getElementById('tech-resolved').textContent = complaints.filter(c => c.status === 'Resolved' && new Date(c.timestamp).toDateString() === new Date().toDateString()).length;
  
  if (techTasks.length === 0) {
    container.innerHTML = '<div class="text-muted text-sm p-4 text-center">No tasks assigned to you right now.</div>';
    return;
  }
  
  techTasks.forEach(c => {
    let urgBadge = c.urgency === 'High' ? 'badge-high' : c.urgency === 'Medium' ? 'badge-pending' : 'badge-resolved';
    container.innerHTML += `
      <div class="border rounded-lg p-4">
        <div class="flex-between mb-2">
          <h4 class="font-bold font-nunito text-lg">${c.id} - ${c.category}</h4>
          <span class="badge ${urgBadge}">${c.urgency}</span>
        </div>
        <p class="text-sm text-secondary mb-2">Location: Room ${c.room}, ${c.userName}</p>
        <p class="text-sm bg-gray-50 p-2 rounded mb-3">${c.description}</p>
        <div class="flex gap-2">
          <button class="btn btn-primary btn-sm flex items-center gap-1" onclick="markTechResolved('${c.id}')"><i data-lucide="check" class="w-4 h-4"></i> Mark Resolved</button>
          <button class="btn btn-outline btn-sm flex items-center gap-1"><i data-lucide="camera" class="w-4 h-4"></i> Add Proof</button>
        </div>
      </div>
    `;
  });
  if (window.lucide) window.lucide.createIcons();
}

window.markTechResolved = async function(id) {
  const idx = complaints.findIndex(c => c.id === id);
  if(idx > -1) {
    await dbUpdate('complaints', id, { status: 'Resolved' });
    showToast('Task marked as Resolved!', 'success');
    renderTechnician();
    
    // deduct inventory mock
    if (complaints[idx].category === 'Electrical') {
      const item = inventory[0];
      await dbUpdate('inventory', item.id, { stock: item.stock - 1 });
    }
  }
}

window.submitRating = async function(id, rating) {
  const idx = complaints.findIndex(c => c.id === id);
  if(idx > -1) {
    await dbUpdate('complaints', id, { rating: rating });
    showToast('Thank you for your feedback!', 'success');
    renderTracker();
  }
}

/* Dark Mode Toggle */
window.toggleTheme = function() {
  const root = document.documentElement;
  const currentTheme = root.getAttribute('data-theme');
  const icon = document.getElementById('theme-icon');
  
  if (currentTheme === 'dark') {
    root.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
    if(icon) icon.setAttribute('data-lucide', 'moon');
  } else {
    root.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
    if(icon) icon.setAttribute('data-lucide', 'sun');
  }
  if (window.lucide) window.lucide.createIcons();
}

/* Out-Pass Logic */
document.addEventListener('DOMContentLoaded', () => {
  const outpassForm = document.getElementById('outpass-form');
  if(outpassForm) {
    outpassForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const start = document.getElementById('outpass-start').value;
      const end = document.getElementById('outpass-end').value;
      const reason = document.getElementById('outpass-reason').value;
      
      const pass = {
        id: 'OP-' + Date.now().toString().slice(-4),
        userId: currentUser.id,
        userName: currentUser.name,
        start, end, reason,
        status: 'Pending',
        timestamp: Date.now()
      };
      
      await dbInsert('outpasses', pass);
      outpassForm.reset();
      document.getElementById('outpass-form-card').classList.add('hidden');
      showToast('Out-pass requested successfully', 'success');
      renderOutpass();
    });
  }
});

window.renderOutpass = function() {
  const tbody = document.getElementById('outpass-tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  const myPasses = outpasses.filter(p => p.userId === currentUser.id).sort((a,b) => b.timestamp - a.timestamp);
  myPasses.forEach(p => {
    let badgeCls = p.status === 'Approved' ? 'badge-resolved' : (p.status === 'Rejected' ? 'badge-high' : 'badge-pending');
    tbody.innerHTML += `
      <tr>
        <td class="font-bold">${p.id}</td>
        <td>${p.start} to ${p.end}</td>
        <td>${p.reason}</td>
        <td><span class="badge ${badgeCls}">${p.status}</span></td>
      </tr>
    `;
  });
}

/* Add User from Dashboard Logic */
let addActiveRole = 'student';

window.openAddUserModal = function() {
  document.getElementById('add-user-modal').classList.remove('hidden');
}

window.closeAddUserModal = function() {
  document.getElementById('add-user-modal').classList.add('hidden');
  document.getElementById('add-user-form').reset();
}

window.setAddUserRole = function(role) {
  addActiveRole = role;
  document.querySelectorAll('.add-role-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.add-role-btn[data-role="${role}"]`).classList.add('active');
  
  if (role === 'admin') {
    document.querySelectorAll('.add-student-only, .add-tech-only').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.add-admin-only').forEach(el => el.classList.remove('hidden'));
    document.getElementById('add-id-student').removeAttribute('required');
    document.getElementById('add-id-tech').removeAttribute('required');
    document.getElementById('add-id-admin').setAttribute('required', 'true');
    document.getElementById('add-block').removeAttribute('required');
    document.getElementById('add-room').removeAttribute('required');
  } else if (role === 'technician') {
    document.querySelectorAll('.add-student-only, .add-admin-only').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.add-tech-only').forEach(el => el.classList.remove('hidden'));
    document.getElementById('add-id-student').removeAttribute('required');
    document.getElementById('add-id-admin').removeAttribute('required');
    document.getElementById('add-id-tech').setAttribute('required', 'true');
    document.getElementById('add-block').removeAttribute('required');
    document.getElementById('add-room').removeAttribute('required');
  } else {
    document.querySelectorAll('.add-admin-only, .add-tech-only').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.add-student-only').forEach(el => el.classList.remove('hidden'));
    document.getElementById('add-id-admin').removeAttribute('required');
    document.getElementById('add-id-tech').removeAttribute('required');
    document.getElementById('add-id-student').setAttribute('required', 'true');
    document.getElementById('add-block').setAttribute('required', 'true');
    document.getElementById('add-room').setAttribute('required', 'true');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const addForm = document.getElementById('add-user-form');
  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('add-name').value;
      
      let loginId;
      if (addActiveRole === 'student') loginId = document.getElementById('add-id-student').value;
      else if (addActiveRole === 'admin') loginId = document.getElementById('add-id-admin').value;
      else loginId = document.getElementById('add-id-tech').value;

      const room = addActiveRole === 'student' ? document.getElementById('add-room').value : '';
      const block = addActiveRole === 'student' ? document.getElementById('add-block').value : '';
      
      if(users.find(u => u.loginId === loginId)) {
        showToast('ID already exists in system', 'error');
        return;
      }

      const newUser = {
        id: 'USR-' + Date.now(),
        loginId: loginId,
        name: name,
        institution: currentUser.institution, // assign to same institution as admin
        role: addActiveRole,
        room: room,
        block: block
      };
      
      await dbInsert('users', newUser);
      
      closeAddUserModal();
      showToast(`Successfully registered ${name} as ${addActiveRole}`, 'success');
      if(typeof renderAdminRoster === 'function') renderAdminRoster();
    });
  }
});
window.renderAdminOutpass = function() {
  const tbody = document.getElementById('admin-outpass-tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  
  outpasses.sort((a,b) => b.timestamp - a.timestamp).forEach(p => {
    let badgeCls = p.status === 'Approved' ? 'badge-resolved' : (p.status === 'Rejected' ? 'badge-high' : 'badge-pending');
    tbody.innerHTML += `
      <tr>
        <td class="font-semibold">${p.userName}</td>
        <td>${p.start} to ${p.end}</td>
        <td>${p.reason}</td>
        <td><span class="badge ${badgeCls}">${p.status}</span></td>
        <td>
          ${p.status === 'Pending' ? `
            <div class="flex gap-2">
              <button class="btn btn-primary btn-sm px-2 flex items-center justify-center" onclick="updateOutpassStatus('${p.id}', 'Approved')" style="padding:4px"><i data-lucide="check" class="w-4 h-4"></i></button>
              <button class="btn btn-outline btn-sm px-2 text-red-600 border-red-200 hover:bg-red-50 flex items-center justify-center" onclick="updateOutpassStatus('${p.id}', 'Rejected')" style="padding:4px"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
          ` : '-'}
        </td>
      </tr>
    `;
  });
  if (window.lucide) window.lucide.createIcons();
}

window.updateOutpassStatus = async function(id, status) {
  const idx = outpasses.findIndex(p => p.id === id);
  if(idx > -1) {
    await dbUpdate('outpasses', id, { status: status });
    showToast('Out-pass ' + status, status === 'Approved' ? 'success' : 'error');
    renderAdminOutpass();
  }
}

// ====== EXPORT CSV LOGIC ======
window.exportData = function(type) {
  let data = type === 'complaints' ? complaints : users;
  if(data.length === 0) {
    showToast('No data to export', 'error');
    return;
  }
  
  const headers = Object.keys(data[0]);
  const csvRows = [];
  csvRows.push(headers.join(','));
  
  for(const row of data) {
    const values = headers.map(header => {
      const escaped = (''+row[header]).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  }
  
  const csvData = csvRows.join('\n');
  const blob = new Blob([csvData], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('hidden', '');
  a.setAttribute('href', url);
  a.setAttribute('download', `${type}_export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast(`Exported ${type} successfully`, 'success');
}

// ====== MESS MENU LOGIC ======
const weeklyMessMenu = {
  0: [ // Sunday
    { meal: 'Breakfast', items: 'Aloo Paratha, Curd, Pickle, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Veg Biryani, Raita, Papad, Salad', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Paneer Butter Masala, Roti, Jeera Rice, Dal Fry, Sweet', time: '07:30 PM - 09:30 PM' }
  ],
  1: [ // Monday
    { meal: 'Breakfast', items: 'Poha, Jalebi, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Rajma Chawal, Roti, Aloo Gobi', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Mix Veg, Dal Tadka, Roti, Rice', time: '07:30 PM - 09:30 PM' }
  ],
  2: [ // Tuesday
    { meal: 'Breakfast', items: 'Idli, Sambar, Chutney, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Kadhi Pakora, Rice, Roti, Bhindi Masala', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Chicken Curry / Soya Chaap, Roti, Rice', time: '07:30 PM - 09:30 PM' }
  ],
  3: [ // Wednesday
    { meal: 'Breakfast', items: 'Upma, Sev, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Chole Bhature, Rice, Salad', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Dal Makhani, Roti, Rice, Ice Cream', time: '07:30 PM - 09:30 PM' }
  ],
  4: [ // Thursday
    { meal: 'Breakfast', items: 'Masala Dosa, Sambar, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Dal Fry, Rice, Roti, Jeera Aloo', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Egg Curry / Matar Paneer, Roti, Rice', time: '07:30 PM - 09:30 PM' }
  ],
  5: [ // Friday
    { meal: 'Breakfast', items: 'Puri Sabzi, Jalebi, Tea/Coffee', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Khichdi, Kadhi, Papad, Pickle', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Mutter Mushroom, Roti, Rice', time: '07:30 PM - 09:30 PM' }
  ],
  6: [ // Saturday
    { meal: 'Breakfast', items: 'Chole Kulche, Lassi', time: '07:30 AM - 09:30 AM' },
    { meal: 'Lunch', items: 'Veg Pulao, Dal, Roti', time: '12:30 PM - 02:30 PM' },
    { meal: 'Dinner', items: 'Special Thali (Paneer/Chicken, Dal, Roti, Rice, Sweet)', time: '07:30 PM - 09:30 PM' }
  ]
};

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

window.renderMessMenu = function() {
  const container = document.getElementById('mess-menu-container');
  if(!container) return;
  
  const todayDate = new Date();
  const dayIndex = todayDate.getDay();
  const todayMenu = weeklyMessMenu[dayIndex];
  
  container.innerHTML = `<h3 class="font-nunito font-bold text-xl mb-4 text-primary">Menu for ${daysOfWeek[dayIndex]}</h3>`;
  
  todayMenu.forEach(menu => {
    container.innerHTML += `
      <div class="card p-4 flex-between">
        <div>
          <h4 class="font-bold text-lg text-primary">${menu.meal}</h4>
          <p class="text-sm text-secondary mb-2">${menu.time}</p>
          <p class="font-medium">${menu.items}</p>
        </div>
        <div class="flex flex-col gap-2">
          <button class="btn btn-outline btn-sm hover:bg-green-50 hover:text-green-600" onclick="showToast('Feedback submitted!', 'success')"><i data-lucide="thumbs-up" class="w-4 h-4"></i></button>
          <button class="btn btn-outline btn-sm hover:bg-red-50 hover:text-red-600" onclick="showToast('Feedback submitted!', 'success')"><i data-lucide="thumbs-down" class="w-4 h-4"></i></button>
        </div>
      </div>
    `;
  });
  if (window.lucide) window.lucide.createIcons();
}

// ====== CLEANING SCHEDULER LOGIC ======
document.addEventListener('DOMContentLoaded', () => {
  const cForm = document.getElementById('cleaning-form');
  if(cForm) {
    cForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newCleaning = {
        id: 'CLN-' + Date.now(),
        userId: currentUser.id,
        userName: currentUser.name,
        room: currentUser.room,
        date: document.getElementById('clean-date').value,
        time: document.getElementById('clean-time').value,
        notes: document.getElementById('clean-notes').value,
        status: 'Scheduled',
        timestamp: Date.now()
      };
      await dbInsert('cleanings', newCleaning);
      document.getElementById('cleaning-form-card').classList.add('hidden');
      cForm.reset();
      showToast('Cleaning slot booked successfully', 'success');
      renderCleaning();
    });
  }
});

window.renderCleaning = function() {
  const tbody = document.getElementById('cleaning-tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  const myCleanings = cleanings.filter(c => c.userId === currentUser.id).sort((a,b) => b.timestamp - a.timestamp);
  
  myCleanings.forEach(c => {
    let badgeCls = c.status === 'Completed' ? 'badge-resolved' : 'badge-pending';
    tbody.innerHTML += `
      <tr>
        <td class="font-bold">${c.id}</td>
        <td>${c.date} ${c.time}</td>
        <td>${c.notes || '-'}</td>
        <td><span class="badge ${badgeCls}">${c.status}</span></td>
      </tr>
    `;
  });
}

// ====== MARKETPLACE LOGIC ======
// ====== SUPABASE GENERIC WRAPPERS ======
async function dbInsert(table, item) {
  if (supabaseClient) {
    try {
      const { error } = await supabaseClient.from(table).insert([item]);
      if (error) throw error;
    } catch (err) {
      console.error(`Failed to insert into ${table} in cloud:`, err);
      showToast(`Cloud write failed, saved locally.`, 'info');
    }
  }
  // Update local storage state
  if (table === 'users') {
    users.push(item);
    localStorage.setItem('sb_users', JSON.stringify(users));
  } else if (table === 'complaints') {
    complaints.push(item);
    localStorage.setItem('sb_complaints', JSON.stringify(complaints));
  } else if (table === 'outpasses') {
    outpasses.push(item);
    localStorage.setItem('sb_outpasses', JSON.stringify(outpasses));
  } else if (table === 'cleanings') {
    cleanings.push(item);
    localStorage.setItem('sb_cleanings', JSON.stringify(cleanings));
  } else if (table === 'visitors') {
    visitors.push(item);
    localStorage.setItem('sb_visitors', JSON.stringify(visitors));
  } else if (table === 'inventory') {
    inventory.push(item);
    localStorage.setItem('sb_inventory', JSON.stringify(inventory));
  } else if (table === 'notices') {
    notices.push(item);
    localStorage.setItem('sb_notices', JSON.stringify(notices));
  }
}

async function dbUpdate(table, id, updates, idField = 'id') {
  if (supabaseClient) {
    try {
      const { error } = await supabaseClient.from(table).update(updates).eq(idField, id);
      if (error) throw error;
    } catch (err) {
      console.error(`Failed to update ${table} in cloud:`, err);
    }
  }
  // Update local state
  let list = [];
  if (table === 'users') list = users;
  else if (table === 'complaints') list = complaints;
  else if (table === 'outpasses') list = outpasses;
  else if (table === 'cleanings') list = cleanings;
  else if (table === 'visitors') list = visitors;
  else if (table === 'inventory') list = inventory;
  
  const idx = list.findIndex(item => item[idField] === id);
  if (idx > -1) {
    list[idx] = { ...list[idx], ...updates };
    localStorage.setItem(`sb_${table}`, JSON.stringify(list));
  }
}

async function initSupabase() {
  const badge = document.getElementById('db-status-badge');
  if (!dbConfig) {
    if (badge) {
      badge.textContent = 'Local';
      badge.className = 'text-xs px-2 py-0.5 rounded bg-gray-200 text-secondary';
    }
    return;
  }
  
  try {
    const { createClient } = window.supabase;
    supabaseClient = createClient(dbConfig.url, dbConfig.key);
    
    // Test connection by fetching notices count
    const { error } = await supabaseClient.from('notices').select('count', { count: 'exact', head: true });
    if (error) throw error;
    
    if (badge) {
      badge.textContent = 'Cloud';
      badge.className = 'text-xs px-2 py-0.5 rounded bg-green-100 text-green-800';
    }
    console.log('Supabase connected successfully');
    
    // Load data from cloud
    await loadAllDataFromCloud();
  } catch (err) {
    console.error('Supabase connection error:', err);
    if (badge) {
      badge.textContent = 'Err';
      badge.className = 'text-xs px-2 py-0.5 rounded bg-red-100 text-red-800';
    }
  }
}

async function loadAllDataFromCloud() {
  if (!supabaseClient) return;
  try {
    const fetchTable = async (table) => {
      const { data, error } = await supabaseClient.from(table).select('*');
      if (error) throw error;
      return data;
    };
    
    users = await fetchTable('users') || users;
    complaints = await fetchTable('complaints') || complaints;
    outpasses = await fetchTable('outpasses') || outpasses;
    cleanings = await fetchTable('cleanings') || cleanings;
    visitors = await fetchTable('visitors') || visitors;
    inventory = await fetchTable('inventory') || inventory;
    
    const { data: cloudNotices, error: noticeErr } = await supabaseClient.from('notices').select('*').order('date', { ascending: true });
    if (!noticeErr && cloudNotices) notices = cloudNotices;
    
    // Save to local storage cache
    localStorage.setItem('sb_users', JSON.stringify(users));
    localStorage.setItem('sb_complaints', JSON.stringify(complaints));
    localStorage.setItem('sb_outpasses', JSON.stringify(outpasses));
    localStorage.setItem('sb_cleanings', JSON.stringify(cleanings));
    localStorage.setItem('sb_visitors', JSON.stringify(visitors));
    localStorage.setItem('sb_inventory', JSON.stringify(inventory));
    localStorage.setItem('sb_notices', JSON.stringify(notices));
    
    // Refresh current user and view
    if (currentUser) {
      const updatedUser = users.find(u => u.loginId === currentUser.loginId);
      if (updatedUser) {
        currentUser = updatedUser;
        localStorage.setItem('sb_currentUser', JSON.stringify(currentUser));
      }
      
      const activeNav = document.querySelector('.nav-item.active');
      if (activeNav) {
        navigate(activeNav.dataset.page);
      }
    }
  } catch (err) {
    console.error('Failed to sync cloud data:', err);
  }
}

async function dbSyncLocalToCloud() {
  if (!supabaseClient) return;
  showToast('Syncing local data to Supabase...', 'info');
  try {
    const syncTable = async (table, localData) => {
      if (!localData || localData.length === 0) return;
      // Fetch existing IDs to avoid unique constraints violation
      const { data: existing } = await supabaseClient.from(table).select('id');
      const existingIds = new Set(existing ? existing.map(e => e.id) : []);
      
      const toInsert = localData.filter(item => !existingIds.has(item.id));
      if (toInsert.length > 0) {
        const { error } = await supabaseClient.from(table).insert(toInsert);
        if (error) throw error;
      }
    };
    
    await syncTable('users', users);
    await syncTable('complaints', complaints);
    await syncTable('outpasses', outpasses);
    await syncTable('cleanings', cleanings);
    await syncTable('visitors', visitors);
    await syncTable('inventory', inventory);
    
    if (notices.length > 0) {
      const { data: cloudNotices } = await supabaseClient.from('notices').select('text');
      const existingNotices = new Set(cloudNotices ? cloudNotices.map(n => n.text) : []);
      const toInsertNotices = notices.filter(item => !existingNotices.has(item.text)).map(n => ({ text: n.text, date: n.date }));
      if (toInsertNotices.length > 0) {
        await supabaseClient.from('notices').insert(toInsertNotices);
      }
    }
    
    showToast('Data synced successfully!', 'success');
  } catch (err) {
    console.error('Data sync failed:', err);
    showToast('Data sync completed with warnings.', 'info');
  }
}

// ====== SUPABASE CONFIG MODAL FUNCTIONS ======
window.openDbConfigModal = function() {
  const modal = document.getElementById('db-config-modal');
  if (modal) {
    modal.classList.remove('hidden');
    if (dbConfig) {
      document.getElementById('db-url').value = dbConfig.url || '';
      document.getElementById('db-key').value = dbConfig.key || '';
    }
  }
};

window.closeDbConfigModal = function() {
  const modal = document.getElementById('db-config-modal');
  if (modal) modal.classList.add('hidden');
};

window.saveDbConfig = async function(event) {
  event.preventDefault();
  const url = document.getElementById('db-url').value.trim();
  const key = document.getElementById('db-key').value.trim();
  
  dbConfig = { url, key };
  localStorage.setItem('sb_db_config', JSON.stringify(dbConfig));
  
  closeDbConfigModal();
  showToast('Connecting to Supabase...', 'info');
  
  await initSupabase();
  if (supabaseClient) {
    await dbSyncLocalToCloud();
    await loadAllDataFromCloud();
  } else {
    showToast('Failed to connect. Falling back to Local Storage.', 'error');
  }
};

// ====== VISITOR MANAGEMENT SYSTEM ======
window.openVisitorModal = function() {
  const modal = document.getElementById('add-visitor-modal');
  if (modal) modal.classList.remove('hidden');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateInput = document.getElementById('visitor-date');
  if (dateInput) dateInput.value = tomorrow.toISOString().split('T')[0];
};

window.closeVisitorModal = function() {
  const modal = document.getElementById('add-visitor-modal');
  if (modal) modal.classList.add('hidden');
  const form = document.getElementById('add-visitor-form');
  if (form) form.reset();
};

window.submitVisitorForm = async function(event) {
  event.preventDefault();
  const name = document.getElementById('visitor-name').value.trim();
  const relation = document.getElementById('visitor-relation').value;
  const date = document.getElementById('visitor-date').value;
  
  if (!name) return;
  
  const newVisitor = {
    id: 'VIS-' + Date.now(),
    userId: currentUser.id,
    name: name,
    relationship: relation,
    date: date,
    status: 'Active',
    timestamp: Date.now()
  };
  
  await dbInsert('visitors', newVisitor);
  closeVisitorModal();
  showToast('Visitor registered successfully! Gate Pass generated.', 'success');
  renderVisitors();
};

window.renderVisitors = function() {
  const listContainer = document.getElementById('visitor-list');
  if (!listContainer) return;
  listContainer.innerHTML = '';
  
  const myVisitors = visitors.filter(v => v.userId === currentUser.id).sort((a,b) => b.timestamp - a.timestamp);
  
  if (myVisitors.length === 0) {
    listContainer.innerHTML = `
      <div class="card p-8 text-center text-secondary" style="grid-column: 1 / -1;">
        <div class="mb-4 text-muted flex justify-center"><i data-lucide="users" style="width:48px; height:48px;"></i></div>
        <h3 class="font-nunito font-bold text-lg mb-2">No visitors registered</h3>
        <p class="text-secondary text-sm">Pre-register your guests by clicking "Add Visitor" above.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }
  
  myVisitors.forEach(v => {
    listContainer.innerHTML += `
      <div class="card bg-white p-6 flex items-center gap-6">
        <div class="bg-gray-100 flex items-center justify-center p-4 border rounded-lg" style="width: 100px; height: 100px; flex-shrink: 0;">
          <i data-lucide="qr-code" class="w-16 h-16 text-indigo"></i>
        </div>
        <div>
          <h3 class="font-bold text-lg">${v.name}</h3>
          <p class="text-secondary mb-2">Relation: ${v.relationship}</p>
          <p class="text-sm font-medium">Valid for: ${new Date(v.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
          <span class="badge badge-resolved mt-2" style="display: inline-block;">Active Gate Pass</span>
        </div>
      </div>
    `;
  });
  if (window.lucide) window.lucide.createIcons();
};
