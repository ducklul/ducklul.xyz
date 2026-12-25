document.addEventListener('DOMContentLoaded', () => {
  // Window controls: close shuts the tab if the browser allows it, maximize opens a new one.
  document.querySelector('.control-btn.close').addEventListener('click', () => window.close());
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
