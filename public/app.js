const state = {
  activeTab: 'home',
  searchQuery: '',
  students: [],
  pendingDeleteId: null,
};

const els = {
  navLinks: document.querySelectorAll('.nav-link'),
  brandLink: document.getElementById('brandLink'),
  homeSection: document.getElementById('homeSection'),
  viewSection: document.getElementById('viewSection'),
  addSection: document.getElementById('addSection'),
  toast: document.getElementById('toast'),
  searchForm: document.getElementById('searchForm'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  searchSummary: document.getElementById('searchSummary'),
  addNewBtn: document.getElementById('addNewBtn'),
  studentTableBody: document.getElementById('studentTableBody'),
  fullStudentTableBody: document.getElementById('fullStudentTableBody'),
  statTotal: document.getElementById('statTotal'),
  statDepts: document.getElementById('statDepts'),
  dbStatusBadge: document.getElementById('dbStatusBadge'),
  inlineAddForm: document.getElementById('inlineAddForm'),
  inlineCancelBtn: document.getElementById('inlineCancelBtn'),
  studentModal: document.getElementById('studentModal'),
  modalTitle: document.getElementById('modalTitle'),
  modalStudentForm: document.getElementById('modalStudentForm'),
  modalStudentId: document.getElementById('modalStudentId'),
  modalName: document.getElementById('modalName'),
  modalRegisterNo: document.getElementById('modalRegisterNo'),
  modalDepartment: document.getElementById('modalDepartment'),
  modalYear: document.getElementById('modalYear'),
  modalEmail: document.getElementById('modalEmail'),
  modalPhone: document.getElementById('modalPhone'),
  modalSubmitBtn: document.getElementById('modalSubmitBtn'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  detailsModal: document.getElementById('detailsModal'),
  detailsList: document.getElementById('detailsList'),
  closeDetailsBtn: document.getElementById('closeDetailsBtn'),
  closeDetailsFooterBtn: document.getElementById('closeDetailsFooterBtn'),
  deleteModal: document.getElementById('deleteModal'),
  deleteMessage: document.getElementById('deleteMessage'),
  closeDeleteBtn: document.getElementById('closeDeleteBtn'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
};

let toastTimer = null;

function showToast(message, type = 'success') {
  els.toast.textContent = message;
  els.toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3500);
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createActionButtons(student) {
  return `
    <div class="action-group">
      <button type="button" class="btn btn-light btn-sm" data-action="edit" data-id="${student.student_id}">Edit</button>
      <button type="button" class="btn btn-light btn-sm" data-action="delete" data-id="${student.student_id}">Delete</button>
    </div>
  `;
}

function renderTables() {
  const students = state.students;

  if (students.length === 0) {
    const emptyMsg = state.searchQuery
      ? `No students matched "${escapeHtml(state.searchQuery)}".`
      : 'No student records found. Click "+ Add New" to add one.';
    els.studentTableBody.innerHTML = `<tr><td colspan="5" class="empty-cell">${emptyMsg}</td></tr>`;
    els.fullStudentTableBody.innerHTML = `<tr><td colspan="8" class="empty-cell">${emptyMsg}</td></tr>`;
  } else {
    els.studentTableBody.innerHTML = students
      .map(
        (s) => `
        <tr>
          <td>${s.student_id}</td>
          <td><button type="button" class="name-link" data-action="view" data-id="${s.student_id}">${escapeHtml(s.name)}</button></td>
          <td>${escapeHtml(s.register_no)}</td>
          <td>${escapeHtml(s.department)}</td>
          <td>${createActionButtons(s)}</td>
        </tr>
      `
      )
      .join('');

    els.fullStudentTableBody.innerHTML = students
      .map(
        (s) => `
        <tr>
          <td>${s.student_id}</td>
          <td><button type="button" class="name-link" data-action="view" data-id="${s.student_id}">${escapeHtml(s.name)}</button></td>
          <td>${escapeHtml(s.register_no)}</td>
          <td>${escapeHtml(s.department)}</td>
          <td>${s.year}</td>
          <td>${escapeHtml(s.email)}</td>
          <td>${escapeHtml(s.phone)}</td>
          <td>${createActionButtons(s)}</td>
        </tr>
      `
      )
      .join('');
  }

  const uniqueDepts = new Set(students.map((s) => s.department.trim().toLowerCase()));
  els.statTotal.textContent = String(students.length);
  els.statDepts.textContent = String(uniqueDepts.size);

  if (state.searchQuery) {
    els.clearSearchBtn.classList.remove('hidden');
    els.searchSummary.textContent = `Showing ${students.length} result(s) for "${state.searchQuery}"`;
    els.searchSummary.classList.remove('hidden');
  } else {
    els.clearSearchBtn.classList.add('hidden');
    els.searchSummary.classList.add('hidden');
  }
}

async function loadStudents(query = state.searchQuery) {
  state.searchQuery = query.trim();
  const qs = state.searchQuery ? `?q=${encodeURIComponent(state.searchQuery)}` : '';
  const data = await apiRequest(`/api/students${qs}`);
  state.students = data.students;
  renderTables();
}

async function loadHealth() {
  try {
    const data = await apiRequest('/api/health');
    els.dbStatusBadge.textContent = `Connected: ${data.databaseLabel}`;
  } catch {
    els.dbStatusBadge.textContent = 'Database connection unavailable';
  }
}

function setActiveTab(tab) {
  state.activeTab = tab;
  els.navLinks.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  els.homeSection.classList.toggle('hidden', tab !== 'home' && tab !== 'search');
  els.viewSection.classList.toggle('hidden', tab !== 'view');
  els.addSection.classList.toggle('hidden', tab !== 'add');

  if (tab === 'search') {
    els.searchInput.focus();
  }
}

function openStudentModal(student = null) {
  if (student) {
    els.modalTitle.textContent = `Edit Student #${student.student_id}`;
    els.modalSubmitBtn.textContent = 'Update Student';
    els.modalStudentId.value = String(student.student_id);
    els.modalName.value = student.name;
    els.modalRegisterNo.value = student.register_no;
    els.modalDepartment.value = student.department;
    els.modalYear.value = String(student.year);
    els.modalEmail.value = student.email;
    els.modalPhone.value = student.phone;
  } else {
    els.modalTitle.textContent = 'Add New Student';
    els.modalSubmitBtn.textContent = 'Save Student';
    els.modalStudentId.value = '';
    els.modalStudentForm.reset();
  }
  els.studentModal.classList.remove('hidden');
  els.modalName.focus();
}

function closeStudentModal() {
  els.studentModal.classList.add('hidden');
  els.modalStudentForm.reset();
}

function openDetailsModal(student) {
  els.detailsList.innerHTML = `
    <dt>Student ID</dt><dd>${student.student_id}</dd>
    <dt>Name</dt><dd>${escapeHtml(student.name)}</dd>
    <dt>Register No.</dt><dd>${escapeHtml(student.register_no)}</dd>
    <dt>Department</dt><dd>${escapeHtml(student.department)}</dd>
    <dt>Year</dt><dd>${student.year}</dd>
    <dt>Email</dt><dd>${escapeHtml(student.email)}</dd>
    <dt>Phone</dt><dd>${escapeHtml(student.phone)}</dd>
  `;
  els.detailsModal.classList.remove('hidden');
}

function openDeleteModal(student) {
  state.pendingDeleteId = student.student_id;
  els.deleteMessage.textContent = `Are you sure you want to delete "${student.name}" (${student.register_no})?`;
  els.deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  els.deleteModal.classList.add('hidden');
}

function extractFormPayload(form) {
  const formData = new FormData(form);
  return {
    name: String(formData.get('name') || '').trim(),
    register_no: String(formData.get('register_no') || '').trim(),
    department: String(formData.get('department') || '').trim(),
    year: Number(formData.get('year')),
    email: String(formData.get('email') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
  };
}

function handleTableClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;

  const id = Number(target.dataset.id);
  const student = state.students.find((item) => item.student_id === id);
  if (!student) return;

  const action = target.dataset.action;
  if (action === 'edit') {
    openStudentModal(student);
  } else if (action === 'delete') {
    openDeleteModal(student);
  } else if (action === 'view') {
    openDetailsModal(student);
  }
}

// Event bindings
els.navLinks.forEach((btn) => {
  btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
});

els.brandLink.addEventListener('click', (e) => {
  e.preventDefault();
  setActiveTab('home');
});

els.searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await loadStudents(els.searchInput.value);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.clearSearchBtn.addEventListener('click', async () => {
  els.searchInput.value = '';
  try {
    await loadStudents('');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.addNewBtn.addEventListener('click', () => openStudentModal(null));
els.inlineCancelBtn.addEventListener('click', () => setActiveTab('home'));
els.closeModalBtn.addEventListener('click', closeStudentModal);
els.cancelModalBtn.addEventListener('click', closeStudentModal);
els.closeDetailsBtn.addEventListener('click', () => els.detailsModal.classList.add('hidden'));
els.closeDetailsFooterBtn.addEventListener('click', () => els.detailsModal.classList.add('hidden'));
els.closeDeleteBtn.addEventListener('click', closeDeleteModal);
els.cancelDeleteBtn.addEventListener('click', closeDeleteModal);

els.studentTableBody.addEventListener('click', handleTableClick);
els.fullStudentTableBody.addEventListener('click', handleTableClick);

els.modalStudentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = els.modalStudentId.value;
  const payload = extractFormPayload(els.modalStudentForm);

  try {
    if (id) {
      await apiRequest(`/api/students/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('Student record updated successfully.');
    } else {
      await apiRequest('/api/students', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('New student added successfully.');
    }
    closeStudentModal();
    await loadStudents();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.inlineAddForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = extractFormPayload(els.inlineAddForm);

  try {
    await apiRequest('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    els.inlineAddForm.reset();
    showToast('New student added successfully.');
    await loadStudents('');
    els.searchInput.value = '';
    setActiveTab('home');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

els.confirmDeleteBtn.addEventListener('click', async () => {
  if (!state.pendingDeleteId) return;
  try {
    await apiRequest(`/api/students/${state.pendingDeleteId}`, {
      method: 'DELETE',
    });
    closeDeleteModal();
    showToast('Student record deleted.');
    await loadStudents();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// Initial bootstrap
Promise.all([loadHealth(), loadStudents('')]).catch((err) => {
  showToast(err.message, 'error');
});
