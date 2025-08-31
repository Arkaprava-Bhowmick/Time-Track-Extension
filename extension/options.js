// options page - stores classification in chrome.storage and also POSTs to backend
const BACKEND_CLASSIFY = 'http://localhost:3000/api/classify';

function refreshList() {
  chrome.storage.local.get(['classify'], (res) => {
    const list = document.getElementById('list');
    list.innerHTML = '';
    const classify = res.classify || {};
    Object.keys(classify).forEach(domain => {
      const li = document.createElement('li');
      li.textContent = `${domain} — ${classify[domain] ? 'Productive' : 'Unproductive'}`;
      list.appendChild(li);
    });
  });
}

document.getElementById('add').addEventListener('click', () => {
  const d = document.getElementById('domain').value.trim().replace('www.','');
  if (!d) return alert('Enter domain');
  const p = document.getElementById('isProductive').value === '1';
  chrome.storage.local.get(['classify'], (res) => {
    const classify = res.classify || {};
    classify[d] = p;
    chrome.storage.local.set({classify}, () => {
      refreshList();
    });
    // also send to backend
    fetch(BACKEND_CLASSIFY, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({domain:d, productive: p})
    }).catch(err => console.warn('backend classify failed', err));
  });
});

document.addEventListener('DOMContentLoaded', refreshList);
