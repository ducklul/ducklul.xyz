document.addEventListener('DOMContentLoaded', () => {
  // Window controls: close shuts the tab, or shows a hint when the browser refuses. Maximize opens a new tab.
  const controls = document.querySelector('.mac-window-controls');
  const dropdown = document.querySelector('.close-dropdown');
  document.querySelector('.control-btn.close').addEventListener('click', () => {
    window.close();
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
  // Browsers only let a page close a tab that has no history, so section links must not add any.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    window.location.replace(link.href);
  });
});
