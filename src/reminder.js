'use strict';
const params = new URLSearchParams(location.search);
document.getElementById('alarmName').textContent = params.get('title');
document.getElementById('alarmTime').textContent = params.get('detail');
document.getElementById('dismissAlarm').onclick = () => window.close();
document.getElementById('viewAlarm').onclick = () => {
  document.title = 'open-work-notebook';
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') window.close();
});
