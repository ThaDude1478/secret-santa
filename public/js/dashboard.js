const API_BASE = '';

const token = localStorage.getItem('token');

if (!token) {
  window.location.href = 'login.html';
}

async function loadDashboard() {
  try {
    const statusRes = await fetch(`${API_BASE}/game-status`);
    const status = await statusRes.json();

    const waiting = document.getElementById('waiting');
    const result = document.getElementById('result');
    const childName = document.getElementById('child-name');
    const statusText = document.getElementById('status-text');

    if (!status.launched) {
      waiting.style.display = 'block';
      result.style.display = 'none';
      statusText.textContent = 'The game has not launched yet.';
      return;
    }

    const childRes = await fetch(`${API_BASE}/my-child`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (childRes.status === 404) {
      waiting.style.display = 'block';
      result.style.display = 'none';
      statusText.textContent = 'No assignment found for your account.';
      return;
    }

    const childData = await childRes.json();
    waiting.style.display = 'none';
    result.style.display = 'block';
    childName.textContent = childData.childName;
    statusText.textContent = 'Game is live.';
  } catch (err) {
    console.error(err);
    alert('Could not connect to the server.');
  }
}

loadDashboard();
