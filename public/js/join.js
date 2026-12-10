const API_BASE = '';

async function checkStatus() {
  try {
    const res = await fetch(`${API_BASE}/game-status`);
    const data = await res.json();

    const banner = document.getElementById('launch-banner');
    const form = document.getElementById('join-form');
    const statusText = document.getElementById('status-text');

    if (data.launched) {
      banner.style.display = 'block';
      form.style.display = 'none';
      statusText.textContent = 'The game has been launched. New registrations are closed.';
    } else {
      statusText.textContent = 'Enter your details to join the game.';
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('join-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const realName = document.getElementById('realName').value.trim();
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, realName, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Registration failed.');
      return;
    }

    alert('Registered successfully! Please log in.');
    window.location.href = 'login.html';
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
