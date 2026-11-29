// WAIS Login & Registration - Simple Beginner JavaScript

function showCurrentSession(user) {
  var box = document.getElementById('sessionBox');
  var logoutBtn = document.getElementById('logoutBtn');
  var goAdminBtn = document.getElementById('goAdminBtn');
  var goShopBtn = document.getElementById('goShopBtn');
  var goAccountBtn = document.getElementById('goAccountBtn');
  var socialWrap = document.getElementById('socialAuthWrap');

  if (!user) {
    box.hidden = true;
    logoutBtn.hidden = true;
    goAdminBtn.hidden = true;
    goShopBtn.hidden = true;
    if (goAccountBtn) goAccountBtn.hidden = true;
    if (socialWrap) socialWrap.hidden = false;
    return;
  }

  box.hidden = false;
  box.textContent = 'Signed in as ' + user.name + (user.id ? ' · ' + user.id : '') + ' (' + user.role + ')';
  logoutBtn.hidden = false;
  goShopBtn.hidden = false;
  if (goAccountBtn) goAccountBtn.hidden = false;
  goAdminBtn.hidden = user.role !== 'admin';
  if (socialWrap) socialWrap.hidden = true;
}

async function loadSession() {
  try {
    var res = await fetch('/api/session', { cache: 'no-store' });
    if (res.ok) {
      var data = await res.json();
      showCurrentSession(data.user);
      return data.user;
    }
  } catch (err) {
    console.log('Could not check session');
  }
  showCurrentSession(null);
  return null;
}

function showMessage(text, isError) {
  var msg = document.getElementById('authMessage');
  msg.textContent = text;
  msg.className = isError ? 'auth-msg err' : 'auth-msg ok';
}

function openLoginTab() {
  document.getElementById('loginForm').hidden = false;
  document.getElementById('registerForm').hidden = true;
  document.getElementById('showLoginTab').classList.add('green');
  document.getElementById('showRegisterTab').classList.remove('green');
  showMessage('', false);
}

function openRegisterTab() {
  document.getElementById('loginForm').hidden = true;
  document.getElementById('registerForm').hidden = false;
  document.getElementById('showRegisterTab').classList.add('green');
  document.getElementById('showLoginTab').classList.remove('green');
  showMessage('', false);
}

document.getElementById('showLoginTab').onclick = openLoginTab;
document.getElementById('showRegisterTab').onclick = openRegisterTab;

// Handle Login -> verifies against database/users.txt on the server
document.getElementById('loginForm').onsubmit = async function (e) {
  e.preventDefault();
  var email = document.getElementById('loginEmail').value.trim().toLowerCase();
  var password = document.getElementById('loginPass').value;

  try {
    var res = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'WAIS'
      },
      body: JSON.stringify({ email: email, password: password })
    });
    var data = await res.json();

    if (!res.ok) {
      showMessage(data.error || 'Wrong username/email or password.', true);
      return;
    }

    document.getElementById('loginPass').value = '';
    showCurrentSession(data.user);

    if (data.user.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'index.html';
    }
  } catch (err) {
    showMessage('Cannot reach server. Make sure the server is running.', true);
  }
};

// Handle Registration -> writes directly into database/users.txt on disk
document.getElementById('registerForm').onsubmit = async function (e) {
  e.preventDefault();
  var name = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim().toLowerCase();
  var password = document.getElementById('regPass').value;

  try {
    var res = await fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'WAIS'
      },
      body: JSON.stringify({ name: name, email: email, password: password })
    });
    var data = await res.json();

    if (!res.ok) {
      showMessage(data.error || 'Could not create account.', true);
      return;
    }

    document.getElementById('regPass').value = '';
    window.location.href = 'index.html';
  } catch (err) {
    showMessage('Cannot reach server. Make sure the server is running.', true);
  }
};

// Handle Google & Facebook OAuth popup login
async function startOAuthLogin(provider) {
  showMessage('', false);
  try {
    var res = await fetch('/api/auth/' + provider + '/url', { cache: 'no-store' });
    var data = await res.json();
    if (!res.ok || !data.url) {
      showMessage(data.error || 'Could not start ' + provider + ' login.', true);
      return;
    }
    var popup = window.open(data.url, 'wais_oauth_popup', 'width=560,height=680');
    if (!popup) {
      showMessage('Please allow popups for this site to sign in.', true);
    }
  } catch (err) {
    showMessage('Cannot reach server. Make sure the server is running.', true);
  }
}

window.addEventListener('message', async function (event) {
  var origin = event.origin || '';
  if (origin !== window.location.origin && !origin.endsWith('.run.app') && origin.indexOf('localhost') === -1) {
    return;
  }
  if (event.data && event.data.type === 'OAUTH_AUTH_SUCCESS') {
    var user = await loadSession();
    if (user && user.role === 'admin') {
      window.location.href = 'admin.html';
    } else if (user) {
      window.location.href = 'index.html';
    }
  } else if (event.data && event.data.type === 'OAUTH_AUTH_ERROR') {
    showMessage(event.data.error || 'Social sign-in failed.', true);
  }
});

var googleBtn = document.getElementById('googleLoginBtn');
if (googleBtn) {
  googleBtn.onclick = function () {
    startOAuthLogin('google');
  };
}

var facebookBtn = document.getElementById('facebookLoginBtn');
if (facebookBtn) {
  facebookBtn.onclick = function () {
    startOAuthLogin('facebook');
  };
}

document.getElementById('logoutBtn').onclick = async function () {
  await fetch('/api/logout', {
    method: 'POST',
    headers: { 'X-Requested-With': 'WAIS' }
  });
  showCurrentSession(null);
  showMessage('Signed out.', false);
};

var passToggles = document.querySelectorAll('.pass-toggle');
for (var t = 0; t < passToggles.length; t++) {
  passToggles[t].onclick = function () {
    var input = document.getElementById(this.getAttribute('data-target'));
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      this.textContent = 'Hide';
    } else {
      input.type = 'password';
      this.textContent = 'Show';
    }
  };
}

if (window.location.search.indexOf('tab=register') !== -1) {
  openRegisterTab();
}

loadSession();

if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var bgRaf = 0;
  window.addEventListener('pointermove', function (e) {
    if (bgRaf) return;
    bgRaf = window.requestAnimationFrame(function () {
      bgRaf = 0;
      var x = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * 24;
      var y = ((e.clientY / Math.max(window.innerHeight, 1)) - 0.5) * 24;
      document.documentElement.style.setProperty('--bg-px', x.toFixed(1) + 'px');
      document.documentElement.style.setProperty('--bg-py', y.toFixed(1) + 'px');
    });
  }, { passive: true });
}
