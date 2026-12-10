const API_BASE = '';

async function checkStatus() {
  try {
    const res = await fetch(`${API_BASE}/game-status`);
    const data = await res.json();

    const banner = document.getElementById('launch-banner');
    const statusText = document.getElementById('status-text');

    if (data.launched) {
      banner.style.display = 'block';
      statusText.textContent = 'The game has been launched. Log in to find your child.';
    } else {
      statusText.textContent = 'Log in to your account.';
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Login failed.');
      return;
    }

    localStorage.setItem('token', data.token);
    window.location.href = 'dashboard.html';
  } catch (err) {
    alert('Could not connect to the server.');
  }
});

const toggle = document.querySelector('.toggle-password');
const passwordInput = document.getElementById('password');
toggle.addEventListener('click', () => {
  const isPassword = passwordInput.type === 'password';
  passwordInput.type = isPassword ? 'text' : 'password';
  toggle.classList.toggle('active', isPassword);
});

checkStatus();
