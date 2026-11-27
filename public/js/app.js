const alertBox = document.getElementById('alertBox');
const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const userBadge = document.getElementById('userBadge');
const logoutBtn = document.getElementById('logoutBtn');

function showAlert(message, type = 'success') {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
  setTimeout(() => alertBox.classList.add('d-none'), 4000);
}

// 1. Theme Persistence via LocalStorage
const themeToggle = document.getElementById('themeToggle');
if (localStorage.getItem('chessTheme') === 'dark') {
  document.body.classList.add('dark-mode');
}
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('chessTheme', isDark ? 'dark' : 'light');
});

// 2. Fetch Lichess Daily Puzzle REST API
async function loadDailyPuzzle() {
  const container = document.getElementById('puzzleContainer');
  try {
    const res = await fetch('https://lichess.org/api/puzzle/daily');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const rating = data.puzzle?.rating || 'N/A';
    const themes = (data.puzzle?.themes || []).slice(0, 4).join(', ') || 'tactics';
    const puzzleId = data.puzzle?.id || '';

    container.innerHTML = '';
    const p1 = document.createElement('p');
    p1.className = 'mb-1';
    p1.textContent = `Puzzle Rating: ${rating}`;

    const p2 = document.createElement('p');
    p2.className = 'mb-2 small';
    p2.textContent = `Themes: ${themes}`;

    const link = document.createElement('a');
    link.href = `https://lichess.org/training/${encodeURIComponent(puzzleId)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'btn btn-outline-primary btn-sm';
    link.textContent = 'Solve on Lichess ↗';

    container.append(p1, p2, link);
  } catch (err) {
    container.textContent = 'Daily puzzle unavailable offline. Check internet connection.';
  }
}

// 3. Check Active Session
async function checkSession() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      setLoggedInUI(data.user);
      await loadMatches();
    } else {
      setLoggedOutUI();
    }
  } catch {
    setLoggedOutUI();
  }
}

function setLoggedInUI(user) {
  userBadge.textContent = `Signed in: ${user.full_name}`;
  authSection.classList.add('d-none');
  dashboardSection.classList.remove('d-none');
  logoutBtn.classList.remove('d-none');
}

function setLoggedOutUI() {
  userBadge.textContent = 'Guest';
  authSection.classList.remove('d-none');
  dashboardSection.classList.add('d-none');
  logoutBtn.classList.add('d-none');
}

// 4. Register & Login Handlers
document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    full_name: document.getElementById('regName').value.trim(),
    email: document.getElementById('regEmail').value.trim(),
    password: document.getElementById('regPassword').value
  };

  if (payload.password.length < 8) {
    return showAlert('Password must be at least 8 characters.', 'danger');
  }

  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showAlert(data.error || 'Registration failed', 'danger');

  showAlert('Account created and logged in!');
  e.target.reset();
  setLoggedInUI(data.user);
  await loadMatches();
  await loadLeaderboard();
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    email: document.getElementById('loginEmail').value.trim(),
    password: document.getElementById('loginPassword').value
  };

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showAlert(data.error || 'Login failed', 'danger');

  showAlert('Welcome back!');
  e.target.reset();
  setLoggedInUI(data.user);
  await loadMatches();
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  setLoggedOutUI();
  showAlert('Logged out.', 'info');
});

// 5. Match CRUD + Client-Side RegEx Validation
document.getElementById('matchForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('editMatchId').value;
  const payload = {
    opponent_name: document.getElementById('opponentName').value.trim(),
    result: document.getElementById('matchResult').value,
    opening_name: document.getElementById('openingName').value.trim(),
    eco_code: document.getElementById('ecoCode').value.trim().toUpperCase(),
    move_count: Number(document.getElementById('moveCount').value),
    match_date: document.getElementById('matchDate').value
  };

  // Client-side RegEx check matching server validation
  if (!/^[A-E][0-9]{2}$/.test(payload.eco_code)) {
    return showAlert('Invalid ECO code! Use A00–E99 (e.g., C50 or B90).', 'danger');
  }
  if (!payload.opponent_name || !payload.opening_name || !payload.match_date) {
    return showAlert('Please fill out all match fields.', 'danger');
  }

  const url = editId ? `/api/matches/${editId}` : '/api/matches';
  const method = editId ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showAlert(data.error || 'Could not save match.', 'danger');

  showAlert(editId ? 'Match updated!' : 'Match logged!');
  resetMatchForm();
  await loadMatches();
  await loadLeaderboard();
});

function resetMatchForm() {
  document.getElementById('matchForm').reset();
  document.getElementById('editMatchId').value = '';
  document.getElementById('formHeading').textContent = '➕ Log New Club Match';
  document.getElementById('saveMatchBtn').textContent = 'Save Match';
  document.getElementById('cancelEditBtn').classList.add('d-none');
}

document.getElementById('cancelEditBtn').addEventListener('click', resetMatchForm);

async function loadMatches() {
  const tbody = document.getElementById('matchesTableBody');
  const res = await fetch('/api/matches');
  if (!res.ok) return;
  const { matches } = await res.json();

  tbody.innerHTML = '';
  if (matches.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'text-center text-muted';
    td.textContent = 'No matches logged yet.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  matches.forEach((m) => {
    const tr = document.createElement('tr');
    const formattedDate = String(m.match_date).slice(0, 10);

    [formattedDate, m.opponent_name, m.result, m.opening_name, m.eco_code, m.move_count].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    });

    const actionTd = document.createElement('td');
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-sm btn-outline-warning me-1';
    editBtn.textContent = 'Edit';
    editBtn.onclick = () => startEditMatch({ ...m, match_date: formattedDate });

    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-sm btn-outline-danger';
    delBtn.textContent = 'Delete';
    delBtn.onclick = () => deleteMatch(m.id);

    actionTd.append(editBtn, delBtn);
    tr.appendChild(actionTd);
    tbody.appendChild(tr);
  });
}

function startEditMatch(match) {
  document.getElementById('editMatchId').value = match.id;
  document.getElementById('opponentName').value = match.opponent_name;
  document.getElementById('matchResult').value = match.result;
  document.getElementById('openingName').value = match.opening_name;
  document.getElementById('ecoCode').value = match.eco_code;
  document.getElementById('moveCount').value = match.move_count;
  document.getElementById('matchDate').value = match.match_date;

  document.getElementById('formHeading').textContent = `✏️ Edit Match #${match.id}`;
  document.getElementById('saveMatchBtn').textContent = 'Update Match';
  document.getElementById('cancelEditBtn').classList.remove('d-none');
}

async function deleteMatch(id) {
  if (!confirm('Delete this match record permanently?')) return;
  const res = await fetch(`/api/matches/${id}`, { method: 'DELETE' });
  if (res.ok) {
    showAlert('Match deleted.', 'info');
    await loadMatches();
    await loadLeaderboard();
  }
}

// 6. Load Club Leaderboard
async function loadLeaderboard() {
  const tbody = document.getElementById('leaderboardBody');
  const res = await fetch('/api/leaderboard');
  if (!res.ok) return;
  const { leaderboard } = await res.json();

  tbody.innerHTML = '';
  leaderboard.forEach((player, idx) => {
    const tr = document.createElement('tr');
    const cells = [
      idx + 1,
      player.full_name,
      player.rating,
      player.matches_played,
      `${player.wins} / ${player.draws} / ${player.losses}`,
      Number(player.points).toFixed(1)
    ];
    cells.forEach((val) => {
      const td = document.createElement('td');
      td.textContent = val;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

// Initialize Page
loadDailyPuzzle();
checkSession();
loadLeaderboard();