document.addEventListener('DOMContentLoaded', () => {
  // Window controls: close shows a hint, maximize opens a new tab.
  const controls = document.querySelector('.mac-window-controls');
  const dropdown = document.querySelector('.close-dropdown');
  document.querySelector('.control-btn.close').addEventListener('click', () => {
    controls.style.display = 'none';
    dropdown.classList.remove('hidden');
  });
  document.querySelector('.dropdown-close-btn').addEventListener('click', () => {
    dropdown.classList.add('hidden');
    controls.style.display = 'flex';
  });
  document.querySelector('.control-btn.maximize').addEventListener('click', () => {
    window.open(window.location.href, '_blank');
  });
});
