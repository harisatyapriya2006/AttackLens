/* ===========================
   Cyber Attack Visualizer (JS)
   - Uses Chart.js
   - Local sample data
   - CSV export
   - Live mock updates
   ===========================*/

const sampleData = (() => {
  // Generate 24 months of timeline sample data
  const months = [];
  const now = new Date();
  for (let i = 0; i < 24; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - (23 - i), 1);
    months.push(d.toLocaleString('default',{month:'short', year:'numeric'}).replace(' ','\u00A0'));
  }
  // simple sample
  return {
    timelineLabels: months,
    timelineValues: Array.from({length:24}, (_,i) => Math.max(8, Math.round(40 + Math.sin(i/3)*18 + Math.random()*30))),
    country: {
      labels: ['USA','India','Russia','China','Germany','Brazil','Netherlands'],
      values: [320, 260, 180, 150, 100, 95, 70]
    },
    types: {
      labels: ['Phishing','Ransomware','DDoS','Malware','SQLi','Brute Force'],
      values: [220,160,140,110,60,85]
    }
  };
})();

/* --- helpers --- */
function csvFromArray(headers, rows){
  const esc = v => `"${String(v).replace(/"/g,'""')}"`;
  const lines = [headers.map(esc).join(',')].concat(rows.map(r => r.map(esc).join(',')));
  return lines.join('\n');
}
function downloadFile(filename, content, type='text/csv'){
  const blob = new Blob([content],{type});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  a.remove(); URL.revokeObjectURL(url);
}

/* --- create charts --- */
const countryCtx = document.getElementById('countryChart').getContext('2d');
const typeCtx = document.getElementById('typeChart').getContext('2d');
const timelineCtx = document.getElementById('timelineChart').getContext('2d');

const colorPalette = ['#3b82f6','#7c3aed','#ef4444','#f59e0b','#10b981','#06b6d4','#f97316'];

const countryChart = new Chart(countryCtx, {
  type: 'bar',
  data: {
    labels: sampleData.country.labels,
    datasets: [{
      label: 'Incidents',
      data: sampleData.country.values,
      backgroundColor: colorPalette.slice(0, sampleData.country.labels.length),
      borderRadius: 8,
      barThickness: 'flex'
    }]
  },
  options: {
    responsive:true,
    plugins:{legend:{display:false},tooltip:{mode:'index', intersect:false}},
    scales:{
      x:{grid:{display:false}},
      y:{beginAtZero:true}
    }
  }
});

const typeChart = new Chart(typeCtx, {
  type: 'doughnut',
  data: {
    labels: sampleData.types.labels,
    datasets: [{
      data: sampleData.types.values,
      backgroundColor: colorPalette.slice(0, sampleData.types.labels.length),
      hoverOffset: 8
    }]
  },
  options:{
    responsive:true,
    plugins:{legend:{position:'bottom'}}
  }
});

const timelineChart = new Chart(timelineCtx, {
  type: 'line',
  data: {
    labels: sampleData.timelineLabels,
    datasets: [{
      label: 'Attacks',
      data: sampleData.timelineValues,
      borderColor: '#06b6d4',
      backgroundColor: 'rgba(6,182,212,0.08)',
      fill:true,
      tension: 0.28,
      pointRadius: 3
    }]
  },
  options:{
    responsive:true,
    plugins:{legend:{display:false}},
    scales:{y:{beginAtZero:true}}
  }
});

/* --- insights render --- */
function renderInsights(){
  const list = document.getElementById('insightsList');
  list.innerHTML = '';
  // top country
  const topCountryIndex = sampleData.country.values.indexOf(Math.max(...sampleData.country.values));
  const topCountry = sampleData.country.labels[topCountryIndex];
  const avgMonthly = Math.round(sampleData.timelineValues.reduce((a,b)=>a+b,0)/sampleData.timelineValues.length);
  const li1 = document.createElement('li'); li1.textContent = `Top affected country: ${topCountry}`;
  const li2 = document.createElement('li'); li2.textContent = `Avg attacks/month (last ${sampleData.timelineValues.length} mo): ${avgMonthly}`;
  list.appendChild(li1); list.appendChild(li2);
}
renderInsights();

/* --- interactivity: export CSV --- */
document.getElementById('exportCountries').addEventListener('click', () => {
  const rows = sampleData.country.labels.map((l,i) => [l, sampleData.country.values[i]]);
  const csv = csvFromArray(['Country','Attacks'], rows);
  downloadFile('attacks_by_country.csv', csv);
});

document.getElementById('exportTimeline').addEventListener('click', () => {
  const rows = sampleData.timelineLabels.map((l,i)=>[l, sampleData.timelineValues[i]]);
  const csv = csvFromArray(['Month','Attacks'], rows);
  downloadFile('attack_timeline.csv', csv);
});

/* download PNG of timeline */
document.getElementById('downloadPNG').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = timelineChart.toBase64Image();
  link.download = 'timeline.png';
  document.body.appendChild(link); link.click(); link.remove();
});

/* toggle type chart visual (doughnut <-> pie - simple example) */
let isDonut = true;
document.getElementById('toggleTypeChart').addEventListener('click', () => {
  typeChart.destroy();
  const newType = isDonut ? 'pie' : 'doughnut';
  isDonut = !isDonut;
  window.typeChart = new Chart(typeCtx, {
    type: newType,
    data: { labels: sampleData.types.labels, datasets:[{data: sampleData.types.values, backgroundColor: colorPalette.slice(0, sampleData.types.labels.length)}]},
    options:{responsive:true, plugins:{legend:{position:'bottom'}}}
  });
});

/* live mock updates */
let liveInterval = null;
const toggleLiveBtn = document.getElementById('toggleLive');
toggleLiveBtn.addEventListener('click', () => {
  if (liveInterval) {
    clearInterval(liveInterval); liveInterval = null;
    toggleLiveBtn.textContent = 'Start live';
  } else {
    toggleLiveBtn.textContent = 'Stop live';
    liveInterval = setInterval(()=> {
      // random small changes
      const idx = Math.floor(Math.random()*sampleData.timelineValues.length);
      const delta = Math.round((Math.random()-0.4)*12);
      sampleData.timelineValues[idx] = Math.max(0, sampleData.timelineValues[idx] + delta);
      timelineChart.data.datasets[0].data = sampleData.timelineValues;
      timelineChart.update('none');

      // occasionally bump country/type
      if(Math.random() > 0.7){
        const cidx = Math.floor(Math.random()*sampleData.country.values.length);
        sampleData.country.values[cidx] += Math.round(Math.random()*6);
        countryChart.data.datasets[0].data = sampleData.country.values;
        countryChart.update('none');
      }
      // refresh insights
      renderInsights();
    }, 1800);
  }
});

/* range control (for demo — here we slice timeline) */
document.getElementById('rangeSelect').addEventListener('change', (e) => {
  const months = parseInt(e.target.value,10);
  const labels = sampleData.timelineLabels.slice(-months);
  const values = sampleData.timelineValues.slice(-months);
  timelineChart.data.labels = labels;
  timelineChart.data.datasets[0].data = values;
  timelineChart.update();
});
