// Change this if your backend runs on a different host or port
const API_BASE = 'http://localhost:5000/api';

// Helper: get token from localStorage
function getToken() {
  return localStorage.getItem('ems_token');
}

// Helper: apply auth header
function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ===================== LOGIN PAGE LOGIC ===================== //
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    const messageEl = document.getElementById('loginMessage');

    messageEl.textContent = 'Logging in...';

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        messageEl.textContent = data.message || 'Login failed';
        messageEl.classList.add('error');
        return;
      }

      // Save token and go to dashboard
      localStorage.setItem('ems_token', data.token);
      window.location.href = 'dashboard.html';
    } catch (err) {
      console.error(err);
      messageEl.textContent = 'Network error. Please try again.';
      messageEl.classList.add('error');
    }
  });
}

// ===================== DASHBOARD PAGE LOGIC ===================== //
const employeeForm = document.getElementById('employeeForm');
const employeeTableBody = document.querySelector('#employeeTable tbody');
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('ems_token');
    window.location.href = 'login.html';
  });
}

async function fetchEmployees() {
  if (!employeeTableBody) return;

  try {
    const res = await fetch(`${API_BASE}/employees`, {
      headers: authHeaders(),
    });

    if (res.status === 401) {
      // Not logged in
      window.location.href = 'login.html';
      return;
    }

    const data = await res.json();
    renderEmployees(data);
  } catch (err) {
    console.error('Fetch employees error', err);
  }
}

function renderEmployees(employees) {
  if (!employeeTableBody) return;
  employeeTableBody.innerHTML = '';

  employees.forEach((emp) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${emp.name}</td>
      <td>${emp.email}</td>
      <td>${emp.position}</td>
      <td>${emp.department}</td>
      <td>${emp.salary}</td>
      <td>${emp.dateOfJoining ? new Date(emp.dateOfJoining).toLocaleDateString() : ''}</td>
      <td>
        <button class="btn small" data-id="${emp._id}" data-action="edit">Edit</button>
        <button class="btn small danger" data-id="${emp._id}" data-action="delete">Delete</button>
      </td>
    `;
    employeeTableBody.appendChild(tr);
  });
}

// Handle edit/delete button clicks
if (employeeTableBody) {
  employeeTableBody.addEventListener('click', async (e) => {
    const target = e.target;
    const action = target.getAttribute('data-action');
    const id = target.getAttribute('data-id');
    if (!action || !id) return;

    if (action === 'edit') {
      // Load employee details into form
      try {
        const res = await fetch(`${API_BASE}/employees/${id}`, {
          headers: authHeaders(),
        });
        const emp = await res.json();
        populateForm(emp);
      } catch (err) {
        console.error('Load employee error', err);
      }
    } else if (action === 'delete') {
      if (!confirm('Are you sure you want to delete this employee?')) return;
      try {
        await fetch(`${API_BASE}/employees/${id}`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        fetchEmployees();
      } catch (err) {
        console.error('Delete employee error', err);
      }
    }
  });
}

function populateForm(emp) {
  document.getElementById('employeeId').value = emp._id;
  document.getElementById('empName').value = emp.name;
  document.getElementById('empEmail').value = emp.email;
  document.getElementById('empPosition').value = emp.position;
  document.getElementById('empDepartment').value = emp.department;
  document.getElementById('empSalary').value = emp.salary;
  if (emp.dateOfJoining) {
    const d = new Date(emp.dateOfJoining);
    const iso = d.toISOString().slice(0, 10);
    document.getElementById('empDoj').value = iso;
  }
}

// Handle create/update submit
if (employeeForm) {
  const resetBtn = document.getElementById('resetBtn');
  const formMessage = document.getElementById('formMessage');

  employeeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('employeeId').value;

    const payload = {
      name: document.getElementById('empName').value.trim(),
      email: document.getElementById('empEmail').value.trim(),
      position: document.getElementById('empPosition').value.trim(),
      department: document.getElementById('empDepartment').value.trim(),
      salary: parseFloat(document.getElementById('empSalary').value),
      dateOfJoining: document.getElementById('empDoj').value,
    };

    formMessage.textContent = 'Saving...';

    try {
      const method = id ? 'PUT' : 'POST';
      const url = id
        ? `${API_BASE}/employees/${id}`
        : `${API_BASE}/employees`;

      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        formMessage.textContent =
          data.message || (data.errors && data.errors[0]?.msg) || 'Error saving employee';
        formMessage.classList.add('error');
        return;
      }

      formMessage.textContent = 'Saved successfully';
      formMessage.classList.remove('error');
      employeeForm.reset();
      document.getElementById('employeeId').value = '';
      fetchEmployees();
    } catch (err) {
      console.error('Save employee error', err);
      formMessage.textContent = 'Network error. Please try again.';
      formMessage.classList.add('error');
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      employeeForm.reset();
      document.getElementById('employeeId').value = '';
      formMessage.textContent = '';
    });
  }

  // Initial load: check token and fetch employees
  if (!getToken()) {
    window.location.href = 'login.html';
  } else {
    fetchEmployees();
  }
}

