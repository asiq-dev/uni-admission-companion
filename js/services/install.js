// Prompts are only opened by a deliberate tap in Settings, never on page load.
let deferredPrompt;
let installed = false;
const standalone = window.matchMedia('(display-mode: standalone)');
const isInstalled = () => installed || standalone.matches || navigator.standalone === true;
export function refreshInstall() {
  const button = document.querySelector('#install-app');
  const status = document.querySelector('#install-status');
  if (!button || !status) return;
  button.hidden = isInstalled();
  button.textContent = deferredPrompt ? 'অ্যাপ ইনস্টল করুন' : 'ইনস্টল করার নিয়ম';
  status.textContent = isInstalled() ? 'অ্যাপ ইনস্টল হয়েছে। ইন্টারনেট ছাড়া পড়তে হোম স্ক্রিন থেকে খুলুন।' :
    !window.isSecureContext ? 'ইনস্টল করতে ও ইন্টারনেট ছাড়া পড়তে HTTPS ঠিকানাটি Chrome-এ খুলুন।' :
    deferredPrompt ? 'Admission Companion হোম স্ক্রিনে ইনস্টল করুন। ইন্টারনেট বন্ধ করার আগে “ইন্টারনেট ছাড়াই পড়া যাবে” লেখাটি আসা পর্যন্ত অপেক্ষা করুন।' :
    'অ্যান্ড্রয়েডের Chrome-এ ⋮ মেনু → Add to Home screen → Install চাপুন। আগে ইনস্টল করা থাকলে হোম স্ক্রিনের আইকন থেকে খুলুন। অন্য ব্রাউজারে Install বা Add to Home screen খুঁজুন, অথবা এই ঠিকানা Chrome-এ খুলুন।';
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
  refreshInstall();
});
window.addEventListener('appinstalled', () => { installed = true; deferredPrompt = null; refreshInstall(); });
standalone.addEventListener('change', refreshInstall);
document.addEventListener('click', async event => {
  if (!event.target.closest('#install-app')) return;
  if (!deferredPrompt) { refreshInstall(); return; }
  const prompt = deferredPrompt;
  deferredPrompt = null; // Each browser event may only be used once, including dismissal.
  const button = event.target.closest('#install-app');
  button.disabled = true;
  try { await prompt.prompt(); await prompt.userChoice; }
  catch { /* Instructions remain available if the browser rejects the prompt. */ }
  finally { button.disabled = false; refreshInstall(); }
});
