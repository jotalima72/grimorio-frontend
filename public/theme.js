// Apply before styles and Vue mount to avoid a flash of the other theme.
(function () {
  var saved;
  try { saved = localStorage.getItem('grimorio.theme'); } catch (_) {}
  var theme = saved === 'dark' || saved === 'light' ? saved : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
