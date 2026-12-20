const buttons = document.querySelectorAll('header button');

function selectLanguage(language) {
  document.documentElement.lang = language;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.lang === language));
  }
}

try {
  if (localStorage.getItem('language') === 'tr') selectLanguage('tr');
} catch {
  // Storage may be disabled.
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    selectLanguage(button.lang);
    try {
      localStorage.setItem('language', button.lang);
    } catch {
      // The selected language still applies to this page.
    }
  });
}
document.querySelector('header div').hidden = false;
