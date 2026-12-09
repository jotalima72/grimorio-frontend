import { ref } from 'vue';
const key = 'grimorio.theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
function savedTheme() { try { return localStorage.getItem(key); } catch { return null; } }
export const theme = ref(document.documentElement.dataset.theme || (media.matches ? 'dark' : 'light'));
function apply(value) {
  theme.value = value;
  document.documentElement.dataset.theme = value;
  document.documentElement.style.colorScheme = value;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'dark' ? '#101b18' : '#253e38');
}
export function toggleTheme() {
  const value = theme.value === 'dark' ? 'light' : 'dark';
  apply(value);
  try { localStorage.setItem(key, value); } catch { /* Keep working if browser storage is unavailable. */ }
}
media.addEventListener('change', () => { if (!['light', 'dark'].includes(savedTheme())) apply(media.matches ? 'dark' : 'light'); });
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) apply(['light', 'dark'].includes(savedTheme()) ? savedTheme() : media.matches ? 'dark' : 'light');
});
apply(theme.value);
