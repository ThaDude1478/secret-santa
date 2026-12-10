const API_BASE = '';

const token = localStorage.getItem('token');

if (!token) {
  window.location.href = 'login.html';
}

async function loadAdmin() {
  try {
    const statusRes = await fetch(`${API_BASE}/game-status`);
    const status = await statusRes.json();

    const usersRes = await fetch(`${API_BASE}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (usersRes.status === 403) {
      alert('Admin access required.');
      window.location.href = 'dashboard.html';
      return;
    }

    const usersData = await usersRes.json();

    document.getElementById('user-count').textContent = `Players joined: ${usersData.users.length}`;

    const launchBtn = document.getElementById('launch-btn');
    const launchHint = document.getElementById('launch-hint');
    const userList = document.getElementById('user-list');
    const preLaunch = document.getElementById('pre-launch');
    const postLaunch = document.getElementById('post-launch');

    launchBtn.disabled = usersData.users.length < 2;

    document.getElementById('reset-btn').addEventListener('click', async () => {
      if (!confirm('Are you sure you want to reset the game? All assignments will be cleared.')) return;

      const res = await fetch(`${API_BASE}/admin/reset`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Reset failed.');
        return;
      }

      alert(data.message);
      location.reload();
    });

    if (status.launched) {
      preLaunch.style.display = 'none';
      postLaunch.style.display = 'block';
      return;
    }

    userList.innerHTML = '';
    usersData.users.forEach((u) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span><strong>${u.username}</strong> — ${u.real_name}${u.is_admin ? ' (admin)' : ''}</span>
        <button class="delete-btn" data-id="${u.id}">Delete</button>
      `;
      userList.appendChild(li);
    });

    launchBtn.addEventListener('click', async () => {
      const res = await fetch(`${API_BASE}/admin/launch`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Launch failed.');
        return;
      }
      alert(data.message);
      location.reload();
    });

    document.getElementById('reset-btn').addEventListener('click', async () => {
      if (!confirm('Are you sure you want to reset the game? All assignments will be cleared.')) return;
    
      const res = await fetch(`${API_BASE}/admin/reset`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Reset failed.');
        return;
      }
    
      alert(data.message);
      location.reload();
    });
    
    userList.addEventListener('click', async (e) => {
      if (!e.target.classList.contains('delete-btn')) return;
      const id = e.target.dataset.id;

      if (!confirm('Are you sure you want to delete this user?')) return;

      const res = await fetch(`${API_BASE}/admin/users/${id}/delete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Delete failed.');
        return;
      }
      alert(data.message);
      location.reload();
    });
  } catch (err) {
    console.error(err);
    alert('Could not connect to the server.');
  }
}

loadAdmin();
