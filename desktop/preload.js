// Lets the web app know it's inside the desktop app (padding for the Mac traffic lights).
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('desktop-app', process.platform === 'darwin' ? 'mac-app' : 'win-app');
});
