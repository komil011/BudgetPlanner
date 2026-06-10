/* ============================================================
   Budget Planner – app.js
   Full CRUD | LocalStorage | Charts | Dark Mode | Export/Import
   ============================================================ */

'use strict';

/* ============================================================
   STATE & STORAGE
   ============================================================ */
const DB = {
  incomes: [],
  expenses: [],
  goals: []
};

const KEYS = { incomes: 'bp_incomes', expenses: 'bp_expenses', goals: 'bp_goals', theme: 'bp_theme' };

const CATEGORY_COLORS = {
  "Oziq-ovqat": '#10b981',
  "Transport": '#6366f1',
  "Ta'lim": '#f59e0b',
  "Kommunal": '#3b82f6',
  "Sog'liq": '#ef4444',
  "Ko'ngilochar": '#8b5cf6',
  "Boshqa": '#94a3b8'
};

const CATEGORY_ICONS = {
  "Oziq-ovqat": 'fa-cart-shopping',
  "Transport": 'fa-car',
  "Ta'lim": 'fa-book-open',
  "Kommunal": 'fa-bolt',
  "Sog'liq": 'fa-heart-pulse',
  "Ko'ngilochar": 'fa-masks-theater',
  "Boshqa": 'fa-box'
};

/* ---- Load from LocalStorage ---- */
function loadDB() {
  DB.incomes = JSON.parse(localStorage.getItem(KEYS.incomes)) || [];
  DB.expenses = JSON.parse(localStorage.getItem(KEYS.expenses)) || [];
  DB.goals = JSON.parse(localStorage.getItem(KEYS.goals)) || [];
}

/* ---- Save to LocalStorage ---- */
function saveDB() {
  localStorage.setItem(KEYS.incomes, JSON.stringify(DB.incomes));
  localStorage.setItem(KEYS.expenses, JSON.stringify(DB.expenses));
  localStorage.setItem(KEYS.goals, JSON.stringify(DB.goals));
}

/* ---- Generate unique ID ---- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* ---- Format currency ---- */
function fmt(n) {
  return Number(n).toLocaleString('uz-UZ') + " so'm";
}

/* ---- Format date to Uzbek ---- */
function fmtDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ---- Today's date as YYYY-MM-DD ---- */
function today() {
  return new Date().toISOString().split('T')[0];
}

/* ---- Get month-year label ---- */
function monthLabel(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('uz-UZ', { month: 'short', year: 'numeric' });
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
const toastContainer = document.getElementById('toastContainer');

function showToast(msg, type = 'success', duration = 3500) {
  const icons = { success: 'fa-check', error: 'fa-xmark', info: 'fa-info', warning: 'fa-triangle-exclamation' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon"><i class="fas ${icons[type] || 'fa-info'}"></i></div>
    <span class="toast-msg">${msg}</span>
    <button class="toast-close"><i class="fas fa-xmark"></i></button>
  `;
  toastContainer.appendChild(toast);

  const close = () => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 320);
  };
  toast.querySelector('.toast-close').addEventListener('click', close);
  setTimeout(close, duration);
}

/* ============================================================
   MODAL HELPERS
   ============================================================ */
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ============================================================
   LOADING SCREEN
   ============================================================ */
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loadingScreen').classList.add('hidden');
  }, 1600);
});

/* ============================================================
   THEME
   ============================================================ */
const themeCheckbox = document.getElementById('themeCheckbox');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');

function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  themeCheckbox.checked = dark;
  themeIcon.className = dark ? 'fas fa-sun' : 'fas fa-moon';
  themeLabel.textContent = dark ? 'Kunduzgi rejim' : 'Tungi rejim';
  localStorage.setItem(KEYS.theme, dark ? 'dark' : 'light');
  // Update chart colors
  refreshAllCharts();
}

themeCheckbox.addEventListener('change', () => applyTheme(themeCheckbox.checked));

// Load saved theme
(function () {
  const saved = localStorage.getItem(KEYS.theme);
  if (saved === 'dark') applyTheme(true);
})();

/* ============================================================
   SIDEBAR & NAVIGATION
   ============================================================ */
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
const menuBtn = document.getElementById('menuBtn');
const sidebarClose = document.getElementById('sidebarClose');

function openSidebar() { sidebar.classList.add('open'); overlay.classList.add('active'); }
function closeSidebar() { sidebar.classList.remove('open'); overlay.classList.remove('active'); }

menuBtn.addEventListener('click', openSidebar);
sidebarClose.addEventListener('click', closeSidebar);
overlay.addEventListener('click', closeSidebar);

/* ---- Page switching ---- */
const pageTitles = {
  dashboard: { title: 'Dashboard', sub: 'Oilaviy byudjet umumiy ko\'rinishi' },
  income: { title: 'Daromadlar', sub: 'Daromadlaringizni boshqaring' },
  expenses: { title: 'Xarajatlar', sub: 'Xarajatlaringizni kuzating' },
  analytics: { title: 'Tahlil', sub: 'Moliyaviy statistika va grafiklar' },
  goals: { title: 'Tejash Maqsadlari', sub: 'Maqsadlaringizga erishish yo\'lida' }
};

function navigateTo(page) {
  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Update pages
  document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');

  // Update topbar
  const info = pageTitles[page];
  document.getElementById('pageTitle').textContent = info.title;
  document.getElementById('pageSubtitle').textContent = info.sub;

  // Refresh page content
  if (page === 'dashboard') refreshDashboard();
  if (page === 'income') renderIncomes();
  if (page === 'expenses') renderExpenses();
  if (page === 'analytics') refreshAnalytics();
  if (page === 'goals') renderGoals();

  closeSidebar();
}

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', e => { e.preventDefault(); navigateTo(el.dataset.page); });
});

/* ============================================================
   SEARCH
   ============================================================ */
let searchQuery = '';
document.getElementById('searchInput').addEventListener('input', function () {
  searchQuery = this.value.trim().toLowerCase();
  const activePage = document.querySelector('.nav-item.active')?.dataset.page;
  if (activePage === 'income') renderIncomes();
  if (activePage === 'expenses') renderExpenses();
  if (activePage === 'goals') renderGoals();
});

function highlight(text, query) {
  if (!query) return text;
  const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return String(text).replace(re, '<mark class="highlight">$1</mark>');
}

/* ============================================================
   FILTER HELPERS
   ============================================================ */
function filterByDate(dateStr, filter) {
  if (filter === 'all') return true;
  const d = new Date(dateStr);
  const now = new Date();
  if (filter === 'today') {
    return d.toDateString() === now.toDateString();
  }
  if (filter === 'week') {
    const start = new Date(now); start.setDate(now.getDate() - now.getDay());
    const end = new Date(start); end.setDate(start.getDate() + 6);
    return d >= start && d <= end;
  }
  if (filter === 'month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  return true;
}

/* ============================================================
   INCOME CRUD
   ============================================================ */
const incomeForm = document.getElementById('incomeForm');
const incomeName = document.getElementById('incomeName');
const incomeAmount = document.getElementById('incomeAmount');
const incomeDate = document.getElementById('incomeDate');
const incomeNote = document.getElementById('incomeNote');
const incomeEditId = document.getElementById('incomeEditId');
const incomeSubmitBtn = document.getElementById('incomeSubmitBtn');
const incomeCancelBtn = document.getElementById('incomeCancelBtn');
const incomePanelTitle = document.getElementById('incomePanelTitle');

// Set default date
incomeDate.value = today();

function resetIncomeForm() {
  incomeForm.reset();
  incomeDate.value = today();
  incomeEditId.value = '';
  incomePanelTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Daromad Qo\'shish';
  incomeSubmitBtn.innerHTML = '<i class="fas fa-plus"></i> Qo\'shish';
  incomeCancelBtn.style.display = 'none';
}

incomeForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = incomeEditId.value;
  const obj = {
    id: id || uid(),
    name: incomeName.value.trim(),
    amount: parseFloat(incomeAmount.value),
    date: incomeDate.value,
    note: incomeNote.value.trim()
  };

  if (id) {
    const idx = DB.incomes.findIndex(x => x.id === id);
    DB.incomes[idx] = obj;
    showToast('Daromad muvaffaqiyatli yangilandi!', 'success');
  } else {
    DB.incomes.unshift(obj);
    showToast('Yangi daromad qo\'shildi!', 'success');
  }

  saveDB();
  resetIncomeForm();
  renderIncomes();
  refreshDashboard();
});

function editIncome(id) {
  const item = DB.incomes.find(x => x.id === id);
  if (!item) return;
  incomeEditId.value = item.id;
  incomeName.value = item.name;
  incomeAmount.value = item.amount;
  incomeDate.value = item.date;
  incomeNote.value = item.note || '';
  incomePanelTitle.innerHTML = '<i class="fas fa-pencil"></i> Daromadni Tahrirlash';
  incomeSubmitBtn.innerHTML = '<i class="fas fa-check"></i> Saqlash';
  incomeCancelBtn.style.display = 'inline-flex';
  incomeName.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

incomeCancelBtn.addEventListener('click', resetIncomeForm);

/* -- delete income -- */
let pendingDelete = { type: null, id: null };

function deleteItem(type, id) {
  pendingDelete = { type, id };
  openModal('deleteModal');
}

document.getElementById('deleteCancelBtn').addEventListener('click', () => { closeModal('deleteModal'); pendingDelete = {}; });
document.getElementById('deleteConfirmBtn').addEventListener('click', () => {
  const { type, id } = pendingDelete;
  if (type === 'income') {
    DB.incomes = DB.incomes.filter(x => x.id !== id);
    showToast('Daromad o\'chirildi.', 'info');
    saveDB(); renderIncomes(); refreshDashboard();
  }
  if (type === 'expense') {
    DB.expenses = DB.expenses.filter(x => x.id !== id);
    showToast('Xarajat o\'chirildi.', 'info');
    saveDB(); renderExpenses(); refreshDashboard();
  }
  if (type === 'goal') {
    DB.goals = DB.goals.filter(x => x.id !== id);
    showToast('Maqsad o\'chirildi.', 'info');
    saveDB(); renderGoals(); refreshDashboard();
  }
  closeModal('deleteModal');
  pendingDelete = {};
});

/* ---- Render incomes ---- */
function renderIncomes() {
  const filter = document.getElementById('incomeFilter').value;
  let list = DB.incomes
    .filter(x => filterByDate(x.date, filter))
    .filter(x => !searchQuery || x.name.toLowerCase().includes(searchQuery) || (x.note || '').toLowerCase().includes(searchQuery));

  const container = document.getElementById('incomeList');
  document.getElementById('incomeBadge').textContent = list.length;

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-arrow-trend-up"></i><p>Hali daromadlar qo'shilmagan</p></div>`;
    return;
  }

  container.innerHTML = list.map(item => `
    <div class="transaction-item">
      <div class="tx-icon income"><i class="fas fa-arrow-up"></i></div>
      <div class="tx-info">
        <div class="tx-name">${highlight(item.name, searchQuery)}</div>
        <div class="tx-meta">${item.note ? highlight(item.note, searchQuery) : '&nbsp;'}</div>
      </div>
      <div class="tx-right">
        <div class="tx-amount income">+${fmt(item.amount)}</div>
        <div class="tx-date">${fmtDate(item.date)}</div>
      </div>
      <div class="tx-actions">
        <button class="action-btn" onclick="editIncome('${item.id}')" title="Tahrirlash"><i class="fas fa-pen"></i></button>
        <button class="action-btn delete" onclick="deleteItem('income','${item.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

document.getElementById('incomeFilter').addEventListener('change', renderIncomes);

/* ============================================================
   EXPENSE CRUD
   ============================================================ */
const expenseForm = document.getElementById('expenseForm');
const expenseName = document.getElementById('expenseName');
const expenseAmount = document.getElementById('expenseAmount');
const expenseCategory = document.getElementById('expenseCategory');
const expenseDate = document.getElementById('expenseDate');
const expenseNote = document.getElementById('expenseNote');
const expenseEditId = document.getElementById('expenseEditId');
const expenseSubmitBtn = document.getElementById('expenseSubmitBtn');
const expenseCancelBtn = document.getElementById('expenseCancelBtn');
const expensePanelTitle = document.getElementById('expensePanelTitle');

expenseDate.value = today();

function resetExpenseForm() {
  expenseForm.reset();
  expenseDate.value = today();
  expenseEditId.value = '';
  expensePanelTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Xarajat Qo\'shish';
  expenseSubmitBtn.innerHTML = '<i class="fas fa-plus"></i> Qo\'shish';
  expenseCancelBtn.style.display = 'none';
}

expenseForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = expenseEditId.value;
  const obj = {
    id: id || uid(),
    name: expenseName.value.trim(),
    amount: parseFloat(expenseAmount.value),
    category: expenseCategory.value,
    date: expenseDate.value,
    note: expenseNote.value.trim()
  };

  if (id) {
    const idx = DB.expenses.findIndex(x => x.id === id);
    DB.expenses[idx] = obj;
    showToast('Xarajat muvaffaqiyatli yangilandi!', 'success');
  } else {
    DB.expenses.unshift(obj);
    showToast('Yangi xarajat qo\'shildi!', 'success');
  }

  saveDB();
  resetExpenseForm();
  renderExpenses();
  refreshDashboard();
});

function editExpense(id) {
  const item = DB.expenses.find(x => x.id === id);
  if (!item) return;
  expenseEditId.value = item.id;
  expenseName.value = item.name;
  expenseAmount.value = item.amount;
  expenseCategory.value = item.category;
  expenseDate.value = item.date;
  expenseNote.value = item.note || '';
  expensePanelTitle.innerHTML = '<i class="fas fa-pencil"></i> Xarajatni Tahrirlash';
  expenseSubmitBtn.innerHTML = '<i class="fas fa-check"></i> Saqlash';
  expenseCancelBtn.style.display = 'inline-flex';
  expenseName.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

expenseCancelBtn.addEventListener('click', resetExpenseForm);

/* ---- Render expenses ---- */
function renderExpenses() {
  const catFilter = document.getElementById('expenseCatFilter').value;
  const dateFilter = document.getElementById('expenseDateFilter').value;

  let list = DB.expenses
    .filter(x => catFilter === 'all' || x.category === catFilter)
    .filter(x => filterByDate(x.date, dateFilter))
    .filter(x => !searchQuery || x.name.toLowerCase().includes(searchQuery) || x.category.toLowerCase().includes(searchQuery) || (x.note || '').toLowerCase().includes(searchQuery));

  const container = document.getElementById('expenseList');
  document.getElementById('expenseBadge').textContent = list.length;

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-arrow-trend-down"></i><p>Hali xarajatlar qo'shilmagan</p></div>`;
    return;
  }

  container.innerHTML = list.map(item => {
    const icon = CATEGORY_ICONS[item.category] || 'fa-tag';
    const color = CATEGORY_COLORS[item.category] || '#94a3b8';
    return `
      <div class="transaction-item">
        <div class="tx-icon expense"><i class="fas ${icon}"></i></div>
        <div class="tx-info">
          <div class="tx-name">${highlight(item.name, searchQuery)}</div>
          <div class="tx-meta">
            <span class="cat-badge" style="color:${color};border-color:${color}20;background:${color}15">
              <i class="fas ${icon}"></i> ${highlight(item.category, searchQuery)}
            </span>
            ${item.note ? ' · ' + highlight(item.note, searchQuery) : ''}
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amount expense">-${fmt(item.amount)}</div>
          <div class="tx-date">${fmtDate(item.date)}</div>
        </div>
        <div class="tx-actions">
          <button class="action-btn" onclick="editExpense('${item.id}')" title="Tahrirlash"><i class="fas fa-pen"></i></button>
          <button class="action-btn delete" onclick="deleteItem('expense','${item.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    `;
  }).join('');
}

document.getElementById('expenseCatFilter').addEventListener('change', renderExpenses);
document.getElementById('expenseDateFilter').addEventListener('change', renderExpenses);

/* ============================================================
   GOALS CRUD
   ============================================================ */
const goalForm = document.getElementById('goalForm');
const goalName = document.getElementById('goalName');
const goalTarget = document.getElementById('goalTarget');
const goalCurrent = document.getElementById('goalCurrent');
const goalDeadline = document.getElementById('goalDeadline');
const goalNote = document.getElementById('goalNote');
const goalEditId = document.getElementById('goalEditId');
const goalSubmitBtn = document.getElementById('goalSubmitBtn');
const goalCancelBtn = document.getElementById('goalCancelBtn');
const goalPanelTitle = document.getElementById('goalPanelTitle');

function resetGoalForm() {
  goalForm.reset();
  goalCurrent.value = '0';
  goalEditId.value = '';
  goalPanelTitle.innerHTML = '<i class="fas fa-bullseye"></i> Yangi Maqsad';
  goalSubmitBtn.innerHTML = '<i class="fas fa-plus"></i> Maqsad Qo\'shish';
  goalCancelBtn.style.display = 'none';
}

goalForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = goalEditId.value;
  const obj = {
    id: id || uid(),
    name: goalName.value.trim(),
    target: parseFloat(goalTarget.value),
    current: parseFloat(goalCurrent.value) || 0,
    deadline: goalDeadline.value,
    note: goalNote.value.trim()
  };

  if (id) {
    const idx = DB.goals.findIndex(x => x.id === id);
    DB.goals[idx] = obj;
    showToast('Maqsad yangilandi!', 'success');
  } else {
    DB.goals.unshift(obj);
    showToast('Yangi maqsad qo\'shildi!', 'success');
  }

  saveDB();
  resetGoalForm();
  renderGoals();
  refreshDashboard();
});

function editGoal(id) {
  const item = DB.goals.find(x => x.id === id);
  if (!item) return;
  goalEditId.value = item.id;
  goalName.value = item.name;
  goalTarget.value = item.target;
  goalCurrent.value = item.current;
  goalDeadline.value = item.deadline || '';
  goalNote.value = item.note || '';
  goalPanelTitle.innerHTML = '<i class="fas fa-pencil"></i> Maqsadni Tahrirlash';
  goalSubmitBtn.innerHTML = '<i class="fas fa-check"></i> Saqlash';
  goalCancelBtn.style.display = 'inline-flex';
  goalName.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

goalCancelBtn.addEventListener('click', resetGoalForm);

/* ---- Add savings modal ---- */
let pendingSavingsGoalId = null;

function openAddSavings(id) {
  pendingSavingsGoalId = id;
  const goal = DB.goals.find(x => x.id === id);
  if (!goal) return;
  document.getElementById('addSavingsTitle').textContent = goal.name + ' – Mablag\' Qo\'shish';
  document.getElementById('addSavingsAmount').value = '';
  openModal('addSavingsModal');
}

document.getElementById('addSavingsCancelBtn').addEventListener('click', () => closeModal('addSavingsModal'));
document.getElementById('addSavingsConfirmBtn').addEventListener('click', () => {
  const amount = parseFloat(document.getElementById('addSavingsAmount').value);
  if (!amount || amount <= 0) { showToast('Iltimos, to\'g\'ri summa kiriting!', 'error'); return; }
  const idx = DB.goals.findIndex(x => x.id === pendingSavingsGoalId);
  if (idx < 0) return;
  DB.goals[idx].current += amount;
  if (DB.goals[idx].current >= DB.goals[idx].target) {
    showToast('🎉 Maqsadga erishdingiz!', 'success', 5000);
  } else {
    showToast(`+${fmt(amount)} qo'shildi!`, 'success');
  }
  saveDB();
  renderGoals();
  refreshDashboard();
  closeModal('addSavingsModal');
});

/* ---- Render goals ---- */
function renderGoals() {
  const filter = document.getElementById('goalFilter').value;
  let list = DB.goals
    .filter(x => {
      if (filter === 'completed') return x.current >= x.target;
      if (filter === 'active') return x.current < x.target;
      return true;
    })
    .filter(x => !searchQuery || x.name.toLowerCase().includes(searchQuery));

  const container = document.getElementById('goalList');
  document.getElementById('goalBadge').textContent = list.length;

  if (!list.length) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-bullseye"></i><p>Hali maqsadlar qo'shilmagan</p></div>`;
    return;
  }

  container.innerHTML = list.map(item => {
    const pct = Math.min(100, Math.round((item.current / item.target) * 100));
    const done = item.current >= item.target;
    const overdue = item.deadline && new Date(item.deadline) < new Date() && !done;
    const status = done ? 'completed' : overdue ? 'overdue' : 'active';
    const statusTx = done ? '✅ Bajarildi' : overdue ? '⏰ Muddati o\'tdi' : '⏳ Davom etmoqda';
    const remaining = Math.max(0, item.target - item.current);

    return `
      <div class="goal-card ${done ? 'completed' : ''}">
        <div class="goal-header">
          <div>
            <div class="goal-name">${highlight(item.name, searchQuery)}</div>
            ${item.deadline ? `<div class="goal-deadline"><i class="fas fa-calendar"></i> Muddat: ${fmtDate(item.deadline)}</div>` : ''}
            ${item.note ? `<div class="goal-deadline">${item.note}</div>` : ''}
          </div>
          <span class="goal-status ${status}">${statusTx}</span>
        </div>
        <div class="goal-amounts">
          <span>Yig'ilgan: <strong class="text-income">${fmt(item.current)}</strong></span>
          <span>Qoldi: <strong class="text-expense">${fmt(remaining)}</strong></span>
        </div>
        <div class="goal-progress-wrap">
          <div class="goal-progress-fill ${done ? 'done' : ''}" style="width:${pct}%"></div>
        </div>
        <div class="goal-footer">
          <div class="goal-pct">${pct}% (${fmt(item.target)} maqsad)</div>
          <div class="goal-actions">
            ${!done ? `<button class="action-btn savings" onclick="openAddSavings('${item.id}')" title="Mablag' qo'shish"><i class="fas fa-plus"></i></button>` : ''}
            <button class="action-btn" onclick="editGoal('${item.id}')" title="Tahrirlash"><i class="fas fa-pen"></i></button>
            <button class="action-btn delete" onclick="deleteItem('goal','${item.id}')" title="O'chirish"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

document.getElementById('goalFilter').addEventListener('change', renderGoals);

/* ============================================================
   DASHBOARD
   ============================================================ */
function getTotals() {
  const totalIncome = DB.incomes.reduce((s, x) => s + x.amount, 0);
  const totalExpense = DB.expenses.reduce((s, x) => s + x.amount, 0);
  const totalSavings = DB.goals.reduce((s, x) => s + x.current, 0);
  const balance = totalIncome - totalExpense;
  return { totalIncome, totalExpense, totalSavings, balance };
}

function refreshDashboard() {
  const { totalIncome, totalExpense, totalSavings, balance } = getTotals();

  document.getElementById('totalIncome').textContent = fmt(totalIncome);
  document.getElementById('totalExpense').textContent = fmt(totalExpense);
  document.getElementById('totalBalance').textContent = fmt(balance);
  document.getElementById('totalSavings').textContent = fmt(totalSavings);

  document.getElementById('incomeCount').textContent = DB.incomes.length + ' ta operatsiya';
  document.getElementById('expenseCount').textContent = DB.expenses.length + ' ta operatsiya';

  // Color balance
  const balEl = document.getElementById('totalBalance');
  balEl.style.color = balance >= 0 ? 'var(--income)' : 'var(--expense)';

  renderRecent();
  renderMonthlyChart();
  renderDonutChart();
}

/* ---- Recent transactions ---- */
function renderRecent() {
  const all = [
    ...DB.incomes.map(x => ({ ...x, type: 'income' })),
    ...DB.expenses.map(x => ({ ...x, type: 'expense' }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

  const container = document.getElementById('recentList');
  document.getElementById('recentCount').textContent = all.length;

  if (!all.length) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-inbox"></i><p>Hali operatsiyalar mavjud emas</p></div>`;
    return;
  }

  container.innerHTML = all.map(item => {
    const isIncome = item.type === 'income';
    const icon = isIncome ? 'fa-arrow-up' : (CATEGORY_ICONS[item.category] || 'fa-arrow-down');
    return `
      <div class="transaction-item">
        <div class="tx-icon ${item.type}"><i class="fas ${icon}"></i></div>
        <div class="tx-info">
          <div class="tx-name">${item.name}</div>
          <div class="tx-meta">${isIncome ? 'Daromad' : item.category || 'Xarajat'}</div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${item.type}">${isIncome ? '+' : '-'}${fmt(item.amount)}</div>
          <div class="tx-date">${fmtDate(item.date)}</div>
        </div>
      </div>
    `;
  }).join('');
}

/* ============================================================
   CHARTS
   ============================================================ */
let chartMonthly, chartDonut, chartCompare, chartCatPie, chartExpTrend;

/* ---- Get color for chart (handles dark mode) ---- */
function chartColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    grid: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    text: dark ? '#94a3b8' : '#64748b',
    tooltip: dark ? '#1a2235' : '#ffffff'
  };
}

/* ---- Monthly line chart ---- */
function renderMonthlyChart() {
  const months = getLastNMonths(parseInt(document.getElementById('monthlyChartFilter').value) || 6);
  const incData = months.map(m => DB.incomes.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0));
  const expData = months.map(m => DB.expenses.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0));
  const cc = chartColors();
  const cfg = {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        { label: 'Daromad', data: incData, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.08)', tension: 0.4, fill: true, pointBackgroundColor: '#10b981', pointRadius: 4 },
        { label: 'Xarajat', data: expData, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.08)', tension: 0.4, fill: true, pointBackgroundColor: '#ef4444', pointRadius: 4 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: cc.text, font: { family: 'Inter', size: 12 } } }, tooltip: { backgroundColor: cc.tooltip, titleColor: '#6366f1', bodyColor: cc.text, borderColor: 'rgba(99,102,241,0.2)', borderWidth: 1, callbacks: { label: ctx => ' ' + fmt(ctx.raw) } } },
      scales: {
        x: { ticks: { color: cc.text }, grid: { color: cc.grid } },
        y: { ticks: { color: cc.text, callback: v => (v / 1000000).toFixed(1) + 'M' }, grid: { color: cc.grid }, beginAtZero: true }
      }
    }
  };

  if (chartMonthly) { chartMonthly.destroy(); }
  chartMonthly = new Chart(document.getElementById('monthlyChart'), cfg);
}

/* ---- Donut chart ---- */
function renderDonutChart() {
  const cats = Object.keys(CATEGORY_COLORS);
  const data = cats.map(c => DB.expenses.filter(x => x.category === c).reduce((s, x) => s + x.amount, 0));
  const nonZero = cats.filter((_, i) => data[i] > 0);
  const vals = data.filter(v => v > 0);
  const colors = nonZero.map(c => CATEGORY_COLORS[c]);
  const cc = chartColors();

  if (chartDonut) { chartDonut.destroy(); }
  chartDonut = new Chart(document.getElementById('donutChart'), {
    type: 'doughnut',
    data: {
      labels: nonZero.length ? nonZero : ['Ma\'lumot yo\'q'],
      datasets: [{ data: vals.length ? vals : [1], backgroundColor: colors.length ? colors : ['#e2e8f0'], borderWidth: 0, hoverOffset: 8 }]
    },
    options: {
      responsive: true, cutout: '65%',
      plugins: {
        legend: { position: 'right', labels: { color: cc.text, font: { family: 'Inter', size: 12 }, padding: 12, usePointStyle: true } },
        tooltip: { backgroundColor: cc.tooltip, titleColor: cc.text, bodyColor: cc.text, borderColor: 'rgba(99,102,241,0.2)', borderWidth: 1, callbacks: { label: ctx => ' ' + fmt(ctx.raw) } }
      }
    }
  });
}

/* ---- Compare bar chart ---- */
function renderCompareChart() {
  const months = getLastNMonths(parseInt(document.getElementById('compareFilter').value) || 6);
  const incData = months.map(m => DB.incomes.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0));
  const expData = months.map(m => DB.expenses.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0));
  const cc = chartColors();

  if (chartCompare) { chartCompare.destroy(); }
  chartCompare = new Chart(document.getElementById('compareChart'), {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Daromad', data: incData, backgroundColor: 'rgba(16,185,129,0.8)', borderRadius: 6 },
        { label: 'Xarajat', data: expData, backgroundColor: 'rgba(239,68,68,0.8)', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: cc.text, font: { family: 'Inter', size: 12 } } }, tooltip: { backgroundColor: cc.tooltip, titleColor: '#6366f1', bodyColor: cc.text, borderColor: 'rgba(99,102,241,0.2)', borderWidth: 1, callbacks: { label: ctx => ' ' + fmt(ctx.raw) } } },
      scales: {
        x: { ticks: { color: cc.text }, grid: { color: cc.grid } },
        y: { ticks: { color: cc.text, callback: v => (v / 1000000).toFixed(1) + 'M' }, grid: { color: cc.grid }, beginAtZero: true }
      }
    }
  });
}

/* ---- Category pie chart ---- */
function renderCategoryPieChart() {
  const cats = Object.keys(CATEGORY_COLORS);
  const data = cats.map(c => DB.expenses.filter(x => x.category === c).reduce((s, x) => s + x.amount, 0));
  const nonZero = cats.filter((_, i) => data[i] > 0);
  const vals = data.filter(v => v > 0);
  const colors = nonZero.map(c => CATEGORY_COLORS[c]);
  const cc = chartColors();

  if (chartCatPie) { chartCatPie.destroy(); }
  chartCatPie = new Chart(document.getElementById('categoryPieChart'), {
    type: 'pie',
    data: {
      labels: nonZero.length ? nonZero : ['Ma\'lumot yo\'q'],
      datasets: [{ data: vals.length ? vals : [1], backgroundColor: colors.length ? colors : ['#e2e8f0'], borderWidth: 2, hoverOffset: 12 }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: cc.text, font: { family: 'Inter', size: 12 }, padding: 10, usePointStyle: true } },
        tooltip: { backgroundColor: cc.tooltip, titleColor: cc.text, bodyColor: cc.text, borderColor: 'rgba(99,102,241,0.2)', borderWidth: 1, callbacks: { label: ctx => ' ' + fmt(ctx.raw) } }
      }
    }
  });
}

/* ---- Expense trend line ---- */
function renderExpenseTrendChart() {
  const months = getLastNMonths(6);
  const data = months.map(m => DB.expenses.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0));
  const cc = chartColors();

  if (chartExpTrend) { chartExpTrend.destroy(); }
  chartExpTrend = new Chart(document.getElementById('expenseTrendChart'), {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Xarajat', data,
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239,68,68,0.08)',
        tension: 0.4, fill: true,
        pointBackgroundColor: '#ef4444', pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: cc.tooltip, titleColor: '#ef4444', bodyColor: cc.text, borderColor: 'rgba(239,68,68,0.2)', borderWidth: 1, callbacks: { label: ctx => ' ' + fmt(ctx.raw) } }
      },
      scales: {
        x: { ticks: { color: cc.text }, grid: { color: cc.grid } },
        y: { ticks: { color: cc.text, callback: v => (v / 1000000).toFixed(1) + 'M' }, grid: { color: cc.grid }, beginAtZero: true }
      }
    }
  });
}

/* ---- Get last N months ---- */
function getLastNMonths(n) {
  const months = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('uz-UZ', { month: 'short', year: 'numeric' }));
  }
  return months;
}

/* ---- Refresh all charts ---- */
function refreshAllCharts() {
  const activePage = document.querySelector('.nav-item.active')?.dataset.page;
  if (activePage === 'dashboard') {
    renderMonthlyChart();
    renderDonutChart();
  }
  if (activePage === 'analytics') {
    renderCompareChart();
    renderCategoryPieChart();
    renderExpenseTrendChart();
  }
}

document.getElementById('monthlyChartFilter').addEventListener('change', renderMonthlyChart);
document.getElementById('compareFilter').addEventListener('change', renderCompareChart);

/* ============================================================
   ANALYTICS
   ============================================================ */
function refreshAnalytics() {
  renderCompareChart();
  renderCategoryPieChart();
  renderExpenseTrendChart();
  renderCategoryProgress();
  renderMonthlyStatsTable();
}

/* ---- Category progress indicators ---- */
function renderCategoryProgress() {
  const now = new Date();
  const monthExpenses = DB.expenses.filter(x => {
    const d = new Date(x.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const totalExp = monthExpenses.reduce((s, x) => s + x.amount, 0);
  const cats = Object.keys(CATEGORY_COLORS);
  const container = document.getElementById('categoryProgress');

  if (!totalExp) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-chart-bar"></i><p>Bu oyda xarajatlar yo'q</p></div>`;
    return;
  }

  container.innerHTML = cats.map(cat => {
    const sum = monthExpenses.filter(x => x.category === cat).reduce((s, x) => s + x.amount, 0);
    if (!sum) return '';
    const pct = Math.round((sum / totalExp) * 100);
    const color = CATEGORY_COLORS[cat];
    return `
      <div class="progress-item">
        <div class="progress-label">
          <span><i class="fas ${CATEGORY_ICONS[cat] || 'fa-tag'}" style="color:${color}"></i> ${cat}</span>
          <span><strong>${pct}%</strong> · ${fmt(sum)}</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
      </div>
    `;
  }).filter(Boolean).join('');
}

/* ---- Monthly stats table ---- */
function renderMonthlyStatsTable() {
  const months = getLastNMonths(12).reverse();
  const rows = months.map(m => {
    const inc = DB.incomes.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0);
    const exp = DB.expenses.filter(x => monthLabel(x.date) === m).reduce((s, x) => s + x.amount, 0);
    const bal = inc - exp;
    return { m, inc, exp, bal };
  }).filter(r => r.inc || r.exp);

  const container = document.getElementById('monthlyStatsTable');
  if (!rows.length) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-calendar"></i><p>Ma'lumotlar yo'q</p></div>`;
    return;
  }

  container.innerHTML = `
    <table class="stats-table">
      <thead>
        <tr>
          <th>Oy</th>
          <th>Daromad</th>
          <th>Xarajat</th>
          <th>Balans</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td><strong>${r.m}</strong></td>
            <td class="text-income">+${fmt(r.inc)}</td>
            <td class="text-expense">-${fmt(r.exp)}</td>
            <td style="color:${r.bal >= 0 ? 'var(--income)' : 'var(--expense)'}">
              <strong>${r.bal >= 0 ? '+' : ''}${fmt(r.bal)}</strong>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

/* ============================================================
   EXPORT / IMPORT
   ============================================================ */
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = JSON.stringify({ incomes: DB.incomes, expenses: DB.expenses, goals: DB.goals, exportedAt: new Date().toISOString() }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'budget-planner-' + today() + '.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Ma\'lumotlar JSON formatida eksport qilindi!', 'success');
});

document.getElementById('importBtnTop').addEventListener('click', () => {
  document.getElementById('importFileInput').click();
});

document.getElementById('importFileInput').addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.incomes) DB.incomes = data.incomes;
      if (data.expenses) DB.expenses = data.expenses;
      if (data.goals) DB.goals = data.goals;
      saveDB();
      refreshDashboard();
      showToast('Ma\'lumotlar muvaffaqiyatli import qilindi!', 'success');
    } catch {
      showToast('Noto\'g\'ri JSON fayl!', 'error');
    }
  };
  reader.readAsText(file);
  this.value = '';
});

/* ============================================================
   CLEAR ALL DATA
   ============================================================ */
document.getElementById('clearAllBtn').addEventListener('click', () => openModal('clearModal'));
document.getElementById('clearCancelBtn').addEventListener('click', () => closeModal('clearModal'));
document.getElementById('clearConfirmBtn').addEventListener('click', () => {
  DB.incomes = [];
  DB.expenses = [];
  DB.goals = [];
  saveDB();
  closeModal('clearModal');
  refreshDashboard();
  const activePage = document.querySelector('.nav-item.active')?.dataset.page;
  if (activePage === 'income') renderIncomes();
  if (activePage === 'expenses') renderExpenses();
  if (activePage === 'analytics') refreshAnalytics();
  if (activePage === 'goals') renderGoals();
  showToast('Barcha ma\'lumotlar tozalandi.', 'warning');
});

/* ============================================================
   INIT
   ============================================================ */
(function init() {
  loadDB();
  navigateTo('dashboard');
})();