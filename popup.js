document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get('siteData', (result) => {
    const data = result.siteData || {};
    const container = document.getElementById('data');
    container.innerHTML = '';
    for (const [site, time] of Object.entries(data)) {
      const minutes = (time / 60).toFixed(2);
      container.innerHTML += `<p><strong>${site}</strong>: ${minutes} minutes</p>`;
    }
  });
});
