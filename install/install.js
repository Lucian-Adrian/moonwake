for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => {
  const from = document.getElementById(b.dataset.copy);
  try { await navigator.clipboard.writeText(from.textContent); b.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(from); b.textContent = 'Selected'; }
  setTimeout(() => b.textContent = 'Copy', 2000);
};
