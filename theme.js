// Light and dark mode for both pages. Runs in <head> so the page never flashes the wrong colours.
(function () {
  var key = 'elderbots-theme';
  var saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  window.elderbotsTheme = {
    toggle: function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(key, next); } catch (e) {}
      window.elderbotsTheme.sync();
    },
    sync: function () {
      var isDark = document.documentElement.dataset.theme === 'dark';
      document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(isDark));
        b.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        b.title = isDark ? 'Light mode' : 'Dark mode';
      });
    },
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) { b.addEventListener('click', window.elderbotsTheme.toggle); });
    window.elderbotsTheme.sync();
  });
})();
