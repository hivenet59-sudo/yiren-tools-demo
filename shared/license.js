/* 轻量解锁码：APP-XXXX-XXXXXXXX，离线校验，适合 9.9 元级数字产品 */
const LICENSE = (() => {
  const PUBLIC_DEMO = true;
  const SECRET = '';
  const enc = new TextEncoder();

  async function sha(text) {
    const buffer = await crypto.subtle.digest('SHA-256', enc.encode(text));
    return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function verify(app, code) {
    const parts = (code || '').trim().toUpperCase().split('-');
    if (parts.length !== 3 || parts[0] !== app) return false;
    const sig = await sha(`${SECRET}:${app}:${parts[1]}`);
    return sig.slice(0, 8) === parts[2].toLowerCase();
  }

  function isPro(app) {
    if (PUBLIC_DEMO) return false;
    return localStorage.getItem(`pro.${app}`) === '1';
  }

  function setPro(app) {
    localStorage.setItem(`pro.${app}`, '1');
  }

  function wire(app, { modal, input, activate, close, openers, onChange }) {
    if (PUBLIC_DEMO) {
      openers.forEach((el) => el && el.classList.add('hide'));
      return {
        open: () => {
          const toast = document.querySelector('.toast');
          if (!toast) return;
          toast.textContent = '免费试用版不含此功能，完整版请私信购买';
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 2600);
        },
        shut: () => {},
      };
    }
    const open = () => modal.classList.add('show');
    const shut = () => modal.classList.remove('show');
    openers.forEach((el) => el && el.addEventListener('click', open));
    close && close.addEventListener('click', shut);
    activate && activate.addEventListener('click', async () => {
      const code = input.value.trim();
      if (await verify(app, code)) {
        setPro(app);
        shut();
        onChange && onChange(true);
      } else {
        input.focus();
        input.select();
        const toast = document.querySelector('.toast');
        if (toast) {
          toast.textContent = '授权码无效，请检查是否复制完整';
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 2400);
        }
      }
    });
    return { open, shut };
  }

  return { verify, isPro, setPro, wire };
})();
