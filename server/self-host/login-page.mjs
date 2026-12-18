function renderLogin(office){
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${office?'Принять приглашение':'Вход'} · Remobile</title>
  <link rel="stylesheet" href="/remobile/styles.css">
  <link rel="stylesheet" href="/remobile/login.css">
</head>
<body${office?' data-office':''}>
  <main class="login-shell">
    <section class="login-card" aria-labelledby="brand">
      <h1 id="brand"><img class="brand-mark" src="/remobile/logo.svg" alt="" width="28" height="28">Remobile</h1>
      ${office?`<h2>Принять приглашение</h2>
      <noscript>Для регистрации включите JavaScript.</noscript>`:`<div role="group" aria-label="Доступ к сервису" class="login-tabs">
        <button type="button" class="btn" data-auth="login" aria-controls="login-form" aria-pressed="true">Вход</button>
        <button type="button" class="btn" data-auth="register" aria-controls="register-form" aria-pressed="false">Регистрация</button>
      </div>
      <noscript>Для входа и регистрации включите JavaScript.</noscript>
      <form id="login-form" method="post" action="/api/login" aria-label="Вход">
        <p class="login-hint">Введите логин и пароль Remobile. При переносе из «Лайвсклада» данные для входа не копируются.</p>
        <p id="login-success" role="status"></p>
        <label class="field"><span>Логин Remobile</span>
          <input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </label>
        <label class="field"><span>Пароль</span>
          <input name="password" type="password" autocomplete="current-password" maxlength="200" required>
        </label>
        <p id="login-error" class="form-error" role="alert"></p>
        <button class="btn primary" type="submit">Войти</button>
        <details class="login-recovery">
          <summary>Не помните логин или пароль?</summary>
          <p><strong>Сотруднику</strong> поможет владелец сервиса.<br>
            <strong>Владельцу</strong> нужен доверенный компьютер с Windows. Откройте Remobile-owner.cmd из архива доступа. Пункт 1 покажет логин, пункт 2 позволит задать новый пароль.</p>
        </details>
      </form>`}
      <form id="register-form" method="post" action="/api/register" aria-label="Регистрация"${office?'':' hidden'}>
        <p class="login-hint">Попросите владельца выдать вам приглашение. Он укажет ваше имя и права доступа.${office?' После регистрации войдите с новым логином и паролем.':''}</p>
        <label class="field"><span>Код приглашения</span>
          <input name="code" type="password" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" required>
        </label>
        <label class="field"><span>Придумайте логин Remobile</span>
          <input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="100" required>
          <small>От 3 символов. Начните с буквы или цифры.</small>
        </label>
        <label class="field"><span>Придумайте пароль</span>
          <input name="password" type="password" minlength="12" maxlength="200" autocomplete="new-password" required>
          <small>От 12 до 200 символов. Регистр и пробелы важны.</small>
        </label>
        <label class="field"><span>Повторите пароль</span>
          <input name="confirm" type="password" minlength="12" maxlength="200" autocomplete="new-password" required>
        </label>
        <p id="register-error" class="form-error" role="alert"></p>
        <button class="btn primary" type="submit">Зарегистрироваться</button>
      </form>
      ${office?'<a class="btn" href="/cabinet/#login">Вернуться ко входу</a>':''}
    </section>
  </main>
  <script type="module" src="/remobile/login.js"></script>
</body>
</html>`;
}

export const loginPage=renderLogin(false);
export const invitationPage=renderLogin(true);
