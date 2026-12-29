const langButtons = document.querySelectorAll('.lang-switch button');
const langContainer = document.querySelector('.lang-switch');
const themeToggle = document.getElementById('theme-toggle');

function selectLanguage(language) {
  document.documentElement.lang = language;
  for (const button of langButtons) {
    button.setAttribute('aria-pressed', String(button.lang === language));
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f3ec' : '#09090b');
}

try {
  if (localStorage.getItem('language') === 'tr') selectLanguage('tr');
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    applyTheme(savedTheme);
  }
} catch {
  // Storage may be disabled.
}

for (const button of langButtons) {
  button.addEventListener('click', () => {
    selectLanguage(button.lang);
    try { localStorage.setItem('language', button.lang); } catch {}
  });
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch {}
  });
}

if (langContainer) langContainer.hidden = false;
