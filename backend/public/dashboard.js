// fetch report and draw charts
async function fetchReport(days=7) {
  const res = await fetch('/api/report?days=' + days);
  return res.json();
}

function secToHms(s) {
  s = Math.round(s);
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
  return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${sec.toString().padStart(2,'0')}`;
}

let barChart, pieChart;

async function render(days=7) {
  const data = await fetchReport(days);
  if (!data.ok) return;
  const rep = data.report;
  document.getElementById('daysLabel').textContent = rep.days;
  document.getElementById('summaryCard').textContent = 'Total: ' + secToHms(rep.total_seconds);
  document.getElementById('prodCard').textContent = 'Productive: ' + secToHms(rep.productive_seconds);
  document.getElementById('unprodCard').textContent = 'Unproductive: ' + secToHms(rep.unproductive_seconds);

  const per = rep.per_domain;
  const labels = per.map(r => r.domain);
  const values = per.map(r => r.total_seconds);

  const ctxBar = document.getElementById('barChart').getContext('2d');
  if (barChart) barChart.destroy();
  barChart = new Chart(ctxBar, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Seconds', data: values }] },
    options: { responsive: true, maintainAspectRatio: false }
  });

  const productiveTotal = rep.productive_seconds;
  const unproductiveTotal = rep.unproductive_seconds;
  const ctxPie = document.getElementById('pieChart').getContext('2d');
  if (pieChart) pieChart.destroy();
  pieChart = new Chart(ctxPie, {
    type: 'pie',
    data: { labels: ['Productive','Unproductive'], datasets: [{ data: [productiveTotal, unproductiveTotal] }] },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // table
  const tbody = document.querySelector('#domainTable tbody');
  tbody.innerHTML = '';
  per.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.domain}</td><td>${r.total_seconds}</td><td>${secToHms(r.total_seconds)}</td>`;
    tbody.appendChild(tr);
  });
}

document.getElementById('refresh').addEventListener('click', () => {
  const days = parseInt(document.getElementById('days').value);
  render(days);
});

document.addEventListener('DOMContentLoaded', () => render(7));
