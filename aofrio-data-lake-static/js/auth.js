const $ = id => document.getElementById(id);
let authConfig = null;
let captchaToken = null;
let captchaWidget = null;

function showMessage(message, isError = false) {
  const element = $('auth-message');
  element.textContent = message;
  element.classList.toggle('error', isError);
  element.hidden = !message;
}

function renderCaptcha() {
  if (!authConfig?.captcha_enabled || !window.turnstile ||
      !authConfig.turnstile_site_key || captchaWidget) return;
  captchaWidget = window.turnstile.render('#login-captcha', {
    sitekey: authConfig.turnstile_site_key,
    callback: token => { captchaToken = token; },
    'expired-callback': () => { captchaToken = null; },
    'error-callback': () => {
      captchaToken = null;
      showMessage('A verificação anti-bot falhou. Atualize o desafio.', true);
    },
  });
}

window.onTurnstileReady = renderCaptcha;

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (response.status === 401) {
    throw new Error('E-mail ou matrícula inválidos.');
  }
  if (!response.ok) {
    throw new Error(result.detail || 'Não foi possível concluir a solicitação.');
  }
  return result;
}

function captchaFor() {
  if (!authConfig.captcha_enabled) return null;
  if (!captchaToken) {
    throw new Error('Conclua a verificação anti-bot antes de continuar.');
  }
  return captchaToken;
}

function setBusy(form, busy) {
  for (const button of form.querySelectorAll('button[type="submit"]')) {
    button.disabled = busy;
  }
}

async function loadAuthConfig() {
  const response = await fetch('/api/auth/config', {
    credentials: 'same-origin',
  });
  if (!response.ok) {
    throw new Error('Não foi possível carregar a configuração de acesso.');
  }
  authConfig = await response.json();
  document.body.classList.toggle('no-captcha', !authConfig.captcha_enabled);

  if (!authConfig.auth_ready || !authConfig.captcha_ready) {
    showMessage(
      'O acesso ainda não está configurado no servidor. Contate o administrador.',
      true,
    );
    $('login-submit').disabled = true;
    return;
  }
  if (!authConfig.employee_access_ready) {
    showMessage(
      'A lista local de colaboradores ainda não está configurada.',
      true,
    );
    $('login-submit').disabled = true;
    return;
  }
  if (!authConfig.captcha_enabled) return;

  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileReady&render=explicit';
  script.async = true;
  script.defer = true;
  script.onerror = () => {
    showMessage(
      'Não foi possível carregar a verificação anti-bot. Tente novamente.',
      true,
    );
    $('login-submit').disabled = true;
  };
  document.head.appendChild(script);
}

$('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  setBusy(form, true);
  try {
    const captcha_token = captchaFor();
    await postJson('/api/auth/login', {
      email: $('login-email').value,
      employee_id: $('employee-id').value,
      captcha_token,
    });
    window.location.replace('/');
  } catch (error) {
    showMessage(error.message, true);
    captchaToken = null;
    if (window.turnstile && captchaWidget) {
      window.turnstile.reset(captchaWidget);
    }
  } finally {
    setBusy(form, false);
  }
});

loadAuthConfig().catch(error => {
  showMessage(error.message, true);
  $('login-submit').disabled = true;
});
