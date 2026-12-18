CURSOR = """
(() => {
  const add = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div'); c.id = '__cur';
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 9-6.5 1.6L9 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:transform .03s linear;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
    const r = document.createElement('div'); r.id = '__rip';
    r.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(37,99,235,.85);z-index:2147483646;pointer-events:none;opacity:0;transform:scale(.3)';
    document.body.appendChild(r); document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX-3}px,${e.clientY-2}px)`; }, true);
    addEventListener('mousedown', e => { r.style.transition = 'none'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; r.style.opacity = '1'; r.style.transform = 'scale(.3)';
      requestAnimationFrame(() => { r.style.transition = 'transform .45s ease-out, opacity .55s ease-out'; r.style.transform = 'scale(1.4)'; r.style.opacity = '0'; }); }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
"""
