// Show accumulated (unsynced) data and provide link to dashboard
document.addEventListener('DOMContentLoaded', () => {
  const summary = document.getElementById('summary');
  const list = document.getElementById('list');
  const openDashboard = document.getElementById('openDashboard');

  function secondsToStr(s) {
    s = Math.round(s);
    const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
    return (h? h+'h ':'') + (m? m+'m ':'') + sec+'s';
  }

  function refresh() {
    chrome.storage.local.get(['accum'], (res) => {
      const accum = res.accum || {};
      list.innerHTML = '';
      let total = 0;
      Object.keys(accum).sort((a,b)=>accum[b]-accum[a]).forEach(domain => {
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `<div>${domain}</div><div>${secondsToStr(accum[domain])}</div>`;
        list.appendChild(row);
        total += accum[domain];
      });
      summary.textContent = 'Unsynced: ' + secondsToStr(total);
    });
  }

  refresh();
  setInterval(refresh, 2000);

  openDashboard.addEventListener('click', () => {
    // open backend dashboard (if running) else extension options
    const backendUrl = 'http://localhost:3000/dashboard';
    chrome.tabs.create({url: backendUrl});
  });
});
