// WAIS Admin Table Database Editor - Reads & Updates database/*.txt directly

var CATEGORY_FILES = {
  'Laptop': 'database/laptop.txt',
  'Components': 'database/components.txt',
  'Accessories': 'database/accessories.txt',
  'Gaming Consoles': 'database/gaming_consoles.txt',
  'Users': 'database/users.txt',
  'FAQs': 'database/faqs.txt'
};

var FAQ_TOPICS = ['Warranties', 'Shipping', 'Store Policies'];
var currentTable = 'Laptop';
var rows = [];

function makeEl(tag, className, text) {
  var el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function showStatus(text) {
  var box = document.getElementById('adminStatus');
  box.hidden = false;
  box.textContent = text;
}

// Parse product .txt file into table rows
function parseProductRows(text) {
  var lines = text.split('\r').join('').split('\n');
  var list = [];
  var current = null;
  var mode = '';

  function saveCurrent() {
    if (current === null) return;
    list.push(current);
    current = null;
    mode = '';
  }

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (line === '' || line[0] === '#') continue;
    var lower = line.toLowerCase();

    if (lower.indexOf('categories:') === 0 || lower.indexOf('category:') === 0) {
      saveCurrent();
      continue;
    }

    if (current !== null) {
      if (lower.indexOf('image:') === 0) {
        current.image = line.slice(line.indexOf(':') + 1).trim();
        mode = '';
        continue;
      }
      if (lower.indexOf('alt:') === 0) {
        current.alt = line.slice(line.indexOf(':') + 1).trim();
        mode = '';
        continue;
      }
      if (lower.indexOf('date:') === 0) {
        current.date = line.slice(line.indexOf(':') + 1).trim();
        mode = '';
        continue;
      }
      if (lower.indexOf('description:') === 0) {
        current.description = line.slice(line.indexOf(':') + 1).trim();
        mode = '';
        continue;
      }
      if (lower.indexOf('pros:') === 0) {
        mode = 'pros';
        continue;
      }
      if (lower.indexOf('cons:') === 0) {
        mode = 'cons';
        continue;
      }
      if ((mode === 'pros' || mode === 'cons') && line.indexOf('- ') === 0) {
        if (mode === 'pros') current.pros.push(line.slice(2).trim());
        if (mode === 'cons') current.cons.push(line.slice(2).trim());
        continue;
      }
    }

    if (line.indexOf('|') !== -1) {
      var parts = line.split('|');
      var name = parts[0].trim();
      var price = Number(parts[1].split('₱').join('').split(',').join('').trim());
      if (name !== '' && !isNaN(price)) {
        saveCurrent();
        current = {
          name: name,
          price: price,
          image: '',
          alt: '',
          date: '',
          description: '',
          pros: [],
          cons: []
        };
      }
    }
  }
  saveCurrent();
  return list;
}

async function loadTable() {
  var res = await fetch('/api/admin/database/' + encodeURIComponent(currentTable), {
    cache: 'no-store'
  });
  if (!res.ok) {
    showStatus('Could not load ' + CATEGORY_FILES[currentTable] + '.');
    return;
  }
  var data = await res.json();

  if (currentTable === 'Users') {
    rows = data.users || [];
  } else if (currentTable === 'FAQs') {
    rows = data.faqs || [];
  } else {
    rows = parseProductRows(data.content || '');
  }

  drawTable();
}

function drawTable() {
  var head = document.getElementById('tableHead');
  var body = document.getElementById('tableBody');
  var prodForm = document.getElementById('addProductForm');
  var userForm = document.getElementById('addUserForm');
  var faqForm = document.getElementById('addFaqForm');

  head.textContent = '';
  body.textContent = '';

  if (currentTable === 'Users') {
    prodForm.hidden = true;
    userForm.hidden = false;
    if (faqForm) faqForm.hidden = true;

    var hr = document.createElement('tr');
    hr.appendChild(makeEl('th', '', 'User ID'));
    hr.appendChild(makeEl('th', '', 'Username / Email'));
    hr.appendChild(makeEl('th', '', 'Name'));
    hr.appendChild(makeEl('th', '', 'Role'));
    hr.appendChild(makeEl('th', '', 'Action'));
    head.appendChild(hr);

    for (var i = 0; i < rows.length; i++) {
      var u = rows[i];
      var tr = document.createElement('tr');
      tr.appendChild(makeEl('td', '', u.id || '—'));
      tr.appendChild(makeEl('td', '', u.email));
      tr.appendChild(makeEl('td', '', u.name));

      var roleTd = document.createElement('td');
      var roleSel = makeEl('select', 'cell-input');
      roleSel.setAttribute('data-idx', i);
      roleSel.appendChild(makeEl('option', '', 'customer'));
      roleSel.appendChild(makeEl('option', '', 'admin'));
      roleSel.value = u.role;
      roleSel.onchange = function () {
        rows[Number(this.getAttribute('data-idx'))].role = this.value;
      };
      roleTd.appendChild(roleSel);
      tr.appendChild(roleTd);

      var actTd = document.createElement('td');
      var delBtn = makeEl('button', 'btn', 'Delete');
      delBtn.type = 'button';
      delBtn.setAttribute('data-idx', i);
      delBtn.onclick = function () {
        rows.splice(Number(this.getAttribute('data-idx')), 1);
        drawTable();
      };
      actTd.appendChild(delBtn);
      tr.appendChild(actTd);
      body.appendChild(tr);
    }
    return;
  }

  if (currentTable === 'FAQs') {
    prodForm.hidden = true;
    userForm.hidden = true;
    if (faqForm) faqForm.hidden = false;

    var fhr = document.createElement('tr');
    fhr.appendChild(makeEl('th', '', 'FAQ ID'));
    fhr.appendChild(makeEl('th', '', 'Topic'));
    fhr.appendChild(makeEl('th', '', 'Question'));
    fhr.appendChild(makeEl('th', '', 'Answer'));
    fhr.appendChild(makeEl('th', '', 'Updated'));
    fhr.appendChild(makeEl('th', '', 'Action'));
    head.appendChild(fhr);

    for (var fi = 0; fi < rows.length; fi++) {
      var faq = rows[fi];
      var ftr = document.createElement('tr');
      ftr.appendChild(makeEl('td', '', faq.id || 'New'));

      var topicTd = document.createElement('td');
      var topicSel = makeEl('select', 'cell-input');
      topicSel.setAttribute('data-idx', fi);
      for (var t = 0; t < FAQ_TOPICS.length; t++) {
        topicSel.appendChild(makeEl('option', '', FAQ_TOPICS[t]));
      }
      topicSel.value = FAQ_TOPICS.indexOf(faq.topic) !== -1 ? faq.topic : 'Store Policies';
      topicSel.onchange = function () {
        rows[Number(this.getAttribute('data-idx'))].topic = this.value;
      };
      topicTd.appendChild(topicSel);
      ftr.appendChild(topicTd);

      ftr.appendChild(makeCellInput(fi, 'question', 'text', faq.question || ''));

      var ansTd = document.createElement('td');
      var ansArea = makeEl('textarea', 'cell-input cell-textarea');
      ansArea.rows = 2;
      ansArea.value = faq.answer || '';
      ansArea.setAttribute('data-idx', fi);
      ansArea.oninput = function () {
        rows[Number(this.getAttribute('data-idx'))].answer = this.value;
      };
      ansTd.appendChild(ansArea);
      ftr.appendChild(ansTd);

      ftr.appendChild(makeEl('td', '', faq.date || '—'));

      var faqActTd = document.createElement('td');
      var faqDelBtn = makeEl('button', 'btn', 'Delete');
      faqDelBtn.type = 'button';
      faqDelBtn.setAttribute('data-idx', fi);
      faqDelBtn.onclick = function () {
        rows.splice(Number(this.getAttribute('data-idx')), 1);
        drawTable();
      };
      faqActTd.appendChild(faqDelBtn);
      ftr.appendChild(faqActTd);

      body.appendChild(ftr);
    }
    return;
  }

  prodForm.hidden = false;
  userForm.hidden = true;
  if (faqForm) faqForm.hidden = true;

  var hr = document.createElement('tr');
  hr.appendChild(makeEl('th', '', 'Name'));
  hr.appendChild(makeEl('th', '', 'Price (₱)'));
  hr.appendChild(makeEl('th', '', 'Image (src)'));
  hr.appendChild(makeEl('th', '', 'Alt Text'));
  hr.appendChild(makeEl('th', '', 'Date'));
  hr.appendChild(makeEl('th', '', 'Description'));
  hr.appendChild(makeEl('th', '', 'Pros (use ;)'));
  hr.appendChild(makeEl('th', '', 'Cons (use ;)'));
  hr.appendChild(makeEl('th', '', 'Action'));
  head.appendChild(hr);

  for (var i = 0; i < rows.length; i++) {
    var item = rows[i];
    var tr = document.createElement('tr');

    tr.appendChild(makeCellInput(i, 'name', 'text', item.name));
    tr.appendChild(makeCellInput(i, 'price', 'number', item.price));
    tr.appendChild(makeCellInput(i, 'image', 'text', item.image));
    tr.appendChild(makeCellInput(i, 'alt', 'text', item.alt));
    tr.appendChild(makeCellInput(i, 'date', 'date', item.date));
    tr.appendChild(makeCellInput(i, 'description', 'text', item.description));
    tr.appendChild(makeCellInput(i, 'pros', 'text', item.pros.join('; ')));
    tr.appendChild(makeCellInput(i, 'cons', 'text', item.cons.join('; ')));

    var delTd = document.createElement('td');
    var delBtn = makeEl('button', 'btn', 'Delete');
    delBtn.type = 'button';
    delBtn.setAttribute('data-idx', i);
    delBtn.onclick = function () {
      rows.splice(Number(this.getAttribute('data-idx')), 1);
      drawTable();
    };
    delTd.appendChild(delBtn);
    tr.appendChild(delTd);

    body.appendChild(tr);
  }
}

function makeCellInput(rowIndex, field, type, value) {
  var td = document.createElement('td');
  var input = makeEl('input', 'cell-input');
  input.type = type;
  input.value = value;
  input.setAttribute('data-idx', rowIndex);
  input.setAttribute('data-field', field);
  input.oninput = function () {
    var idx = Number(this.getAttribute('data-idx'));
    var key = this.getAttribute('data-field');
    if (key === 'price') {
      rows[idx].price = Number(this.value) || 0;
    } else if (key === 'pros' || key === 'cons') {
      var parts = this.value.split(';');
      var clean = [];
      for (var p = 0; p < parts.length; p++) {
        var s = parts[p].trim();
        if (s !== '') clean.push(s);
      }
      rows[idx][key] = clean;
    } else {
      rows[idx][key] = this.value;
    }
  };
  td.appendChild(input);
  return td;
}

async function checkAdminAuth() {
  var locked = document.getElementById('adminLocked');
  var panel = document.getElementById('adminPanel');
  var who = document.getElementById('adminWho');

  try {
    var res = await fetch('/api/session', { cache: 'no-store' });
    var data = res.ok ? await res.json() : { user: null };
    var user = data.user;

    if (!user) {
      locked.hidden = false;
      panel.hidden = true;
      who.textContent = 'Not signed in';
      return false;
    }

    who.textContent = 'Signed in as ' + user.name + (user.id ? ' · ' + user.id : '') + ' (' + user.role + ')';

    if (user.role !== 'admin') {
      locked.hidden = false;
      panel.hidden = true;
      window.location.replace('index.html');
      return false;
    }

    locked.hidden = true;
    panel.hidden = false;
    return true;
  } catch (err) {
    locked.hidden = false;
    panel.hidden = true;
    return false;
  }
}

document.getElementById('dbSelect').onchange = function () {
  currentTable = this.value;
  document.getElementById('adminStatus').hidden = true;
  loadTable();
};

document.getElementById('addProductForm').onsubmit = function (e) {
  e.preventDefault();
  var name = document.getElementById('newName').value.trim();
  var price = Number(document.getElementById('newPrice').value);
  var image = document.getElementById('newImage').value.trim();
  var alt = document.getElementById('newAlt').value.trim();
  var date = document.getElementById('newDate').value;
  var desc = document.getElementById('newDesc').value.trim();
  var prosRaw = document.getElementById('newPros').value.split(';');
  var consRaw = document.getElementById('newCons').value.split(';');

  var pros = [];
  for (var i = 0; i < prosRaw.length; i++) {
    if (prosRaw[i].trim() !== '') pros.push(prosRaw[i].trim());
  }
  var cons = [];
  for (var j = 0; j < consRaw.length; j++) {
    if (consRaw[j].trim() !== '') cons.push(consRaw[j].trim());
  }

  rows.push({
    name: name,
    price: price,
    image: image,
    alt: alt || 'Image not yet added',
    date: date,
    description: desc,
    pros: pros,
    cons: cons
  });

  document.getElementById('newName').value = '';
  document.getElementById('newPrice').value = '';
  document.getElementById('newImage').value = '';
  document.getElementById('newAlt').value = '';
  document.getElementById('newDesc').value = '';
  document.getElementById('newPros').value = '';
  document.getElementById('newCons').value = '';
  drawTable();
  showStatus('Row added! Click "Save Changes" to write directly into ' + CATEGORY_FILES[currentTable] + '.');
};

document.getElementById('addUserForm').onsubmit = async function (e) {
  e.preventDefault();
  var email = document.getElementById('newUserEmail').value.trim().toLowerCase();
  var name = document.getElementById('newUserName').value.trim();
  var role = document.getElementById('newUserRole').value;
  var password = document.getElementById('newUserPass').value;

  var res = await fetch('/api/admin/users', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'WAIS'
    },
    body: JSON.stringify({ email: email, name: name, role: role, password: password })
  });
  var data = await res.json();
  if (!res.ok) {
    showStatus(data.error || 'Could not add user.');
    return;
  }

  document.getElementById('newUserEmail').value = '';
  document.getElementById('newUserName').value = '';
  document.getElementById('newUserPass').value = '';
  await loadTable();
  showStatus('User ' + (data.id ? data.id + ' ' : '') + 'saved directly to database/users.txt!');
};

document.getElementById('addFaqForm').onsubmit = async function (e) {
  e.preventDefault();
  var topic = document.getElementById('newFaqTopic').value;
  var question = document.getElementById('newFaqQuestion').value.trim();
  var answer = document.getElementById('newFaqAnswer').value.trim();
  if (!question || !answer) {
    showStatus('Please enter both a question and an answer.');
    return;
  }

  var today = new Date().toISOString().slice(0, 10);
  var nextRows = rows.slice();
  nextRows.push({
    id: '',
    topic: topic,
    question: question,
    answer: answer,
    date: today
  });

  var res = await fetch('/api/admin/database/FAQs', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'WAIS'
    },
    body: JSON.stringify({ faqs: nextRows })
  });
  var data = await res.json();
  if (!res.ok) {
    showStatus(data.error || 'Could not save FAQ to database/faqs.txt.');
    return;
  }

  document.getElementById('newFaqQuestion').value = '';
  document.getElementById('newFaqAnswer').value = '';
  rows = data.faqs || nextRows;
  drawTable();
  showStatus('FAQ added and saved to database/faqs.txt!');
};

document.getElementById('saveBrowserBtn').onclick = async function () {
  var payload = currentTable === 'Users'
    ? { users: rows }
    : (currentTable === 'FAQs' ? { faqs: rows } : { rows: rows });
  var res = await fetch('/api/admin/database/' + encodeURIComponent(currentTable), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'WAIS'
    },
    body: JSON.stringify(payload)
  });
  var data = await res.json().catch(function () { return {}; });
  if (!res.ok) {
    showStatus(data.error || ('Could not save changes to ' + CATEGORY_FILES[currentTable] + '.'));
    return;
  }
  if (currentTable === 'FAQs' && Array.isArray(data.faqs)) {
    rows = data.faqs;
    drawTable();
  }
  showStatus('Saved directly to ' + CATEGORY_FILES[currentTable] + '!');
};

document.getElementById('downloadTxtBtn').onclick = function () {
  window.location.href = '/api/admin/download/' + encodeURIComponent(currentTable);
};

document.getElementById('resetTableBtn').onclick = async function () {
  await loadTable();
  showStatus('Reloaded ' + currentTable + ' from ' + CATEGORY_FILES[currentTable] + '.');
};

document.getElementById('adminLogoutBtn').onclick = async function () {
  await fetch('/api/logout', {
    method: 'POST',
    headers: { 'X-Requested-With': 'WAIS' }
  });
  window.location.href = 'login.html';
};

document.getElementById('newDate').valueAsDate = new Date();

var requestedTable = new URLSearchParams(window.location.search).get('table');
if (requestedTable && CATEGORY_FILES[requestedTable]) {
  currentTable = requestedTable;
  document.getElementById('dbSelect').value = requestedTable;
}

checkAdminAuth().then(function (ok) {
  if (ok) loadTable();
});
