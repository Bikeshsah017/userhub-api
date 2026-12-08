const status = document.querySelector('#health');
fetch('/health').then(response => response.json()).then(({ data }) => {
  status.textContent = data.status === 'up' ? '●  Online' : 'Unavailable';
}).catch(() => { status.textContent = 'Unavailable'; });
