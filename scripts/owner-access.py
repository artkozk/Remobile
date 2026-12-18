"""Interactive operator tool for the existing /opt/remobile installation.

No HTTP endpoint. The only caller is the administrator in an authenticated SSH
terminal. Passwords never enter arguments, environment variables or output.
"""
import contextlib
import getpass
import hashlib
import hmac
import http.client
import json
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import sys
import tempfile
import time
import warnings

HOME = Path('/opt/remobile')
CONFIG = HOME / 'app.env'
LOGIN = b'REMOBILE_USER'
HASH = b'REMOBILE_PASSWORD_HASH'


def local_host(live):
    # Both installations use a loopback listener on the remote machine. The
    # browser origin is different so their local credentials remain separate.
    origin = field(live, b'APP_ORIGIN', b'\0')
    if origin not in (b'http://127.0.0.1:12160', b'http://127.0.0.3:12161'):
        raise RuntimeError('wrong origin')
    return origin.split(b'://', 1)[1].decode('ascii')


def field(blob, name, separator=b'\n'):
    lines = [line[len(name)+1:] for line in blob.split(separator) if line.startswith(name + b'=')]
    if len(lines) != 1 or not lines[0]:
        raise ValueError('configuration')
    return lines[0]


def derive(password):
    if not password.strip() or not 12 <= len(password.encode('utf-16-le')) // 2 <= 200:
        raise ValueError('length')
    salt = secrets.token_hex(16).encode()
    return salt + b':' + hashlib.scrypt(password.encode(), salt=salt, n=16384, r=8, p=1, dklen=64).hex().encode()


def replace_hash(blob, new):
    old = field(blob, HASH)
    if not all(re.fullmatch(rb'[a-f0-9]+:[a-f0-9]{128}', value) for value in (old, new)):
        raise ValueError('hash format')
    lines = blob.split(b'\n')
    lines[lines.index(HASH + b'=' + old)] = HASH + b'=' + new
    return b'\n'.join(lines)


def atomic_write(path, expected, updated):
    st = path.lstat()
    if not stat.S_ISREG(st.st_mode) or st.st_nlink != 1 or st.st_uid != os.geteuid() or stat.S_IMODE(st.st_mode) not in (0o600, 0o640):
        raise RuntimeError('unexpected file')
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.rm-owner-', delete=False) as out:
        temp = Path(out.name)
        try:
            out.write(updated)
            out.flush()
            os.fchown(out.fileno(), st.st_uid, st.st_gid)
            os.fchmod(out.fileno(), stat.S_IMODE(st.st_mode))
            os.fsync(out.fileno())
            if path.lstat().st_ino != st.st_ino or not hmac.compare_digest(path.read_bytes(), expected):
                raise RuntimeError('configuration changed')
            os.replace(temp, path)
        finally:
            temp.unlink(missing_ok=True)


def service(*args):
    return subprocess.run(['/usr/bin/systemctl', *args], check=True, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, timeout=40).stdout.strip()


def check_service(config):
    pid = int(service('show', 'remobile.service', '-p', 'MainPID', '--value'))
    proc = Path('/proc') / str(pid)
    if pid < 2 or (proc / 'cwd').resolve() != (HOME / 'current').resolve():
        raise RuntimeError('wrong instance')
    live = (proc / 'environ').read_bytes()
    for key in (LOGIN, HASH):
        if not hmac.compare_digest(field(live, key, b'\0'), field(config, key)):
            raise RuntimeError('instance changed')
    if field(live, b'REMOBILE_LOCAL_ONLY', b'\0') != b'1' or field(live, b'PORT', b'\0') != b'2164':
        raise RuntimeError('wrong listener')
    with contextlib.closing(http.client.HTTPConnection('127.0.0.1', 2164, timeout=2)) as conn:
        conn.request('GET', '/health', headers={'Host': local_host(live)})
        reply = conn.getresponse()
        if reply.status != 200 or json.loads(reply.read()) != {'ok': True, 'app': 'Remobile'}:
            raise RuntimeError('health')


def restart(config):
    service('restart', 'remobile.service')
    for _ in range(25):
        time.sleep(0.35)
        try:
            check_service(config)
            return
        except (OSError, RuntimeError, ValueError):
            pass
    raise RuntimeError('restart failed')


def update(path, original, new_hash, reload_service):
    updated = replace_hash(original, new_hash)
    atomic_write(path, original, updated)
    try:
        reload_service(updated)
    except BaseException:
        atomic_write(path, updated, original)
        reload_service(original)
        return False
    return True


def interact(config):
    print('Remobile · Доступ владельца\n')
    print('1  Показать моё имя пользователя на этом экране')
    print('2  Задать новый пароль владельца')
    option = input('Enter для выхода без изменений. Выберите действие  ').strip()
    if option == '1':
        name = field(config, LOGIN).decode()
        if not name.isprintable():
            raise ValueError('invalid identifier')
        print('\nИмя пользователя Remobile  ', name)
        input('Нажмите Enter, чтобы скрыть имя и выйти. Пароль не изменён.')
        return
    if option != '2':
        return
    print('\nНовый пароль заменит старый. Служба Remobile ненадолго перезапустится.')
    print('Завершатся сеансы владельца. Старые приглашения перестанут действовать.')
    print('Учётные записи сотрудников и заказы сохранятся. Для отмены нажмите Enter.')
    warnings.simplefilter('error', getpass.GetPassWarning)
    first = getpass.getpass('Новый пароль Remobile (от 12 до 200 символов)  ')
    if not first:
        return
    if first != getpass.getpass('Повторите пароль  '):
        input('Пароли различаются. Изменений нет. Нажмите Enter.')
        return
    try:
        new_hash = derive(first)
    except ValueError:
        input('Проверьте длину пароля. Изменений нет. Нажмите Enter.')
        return
    del first
    if input('Для замены пароля введите ДА и нажмите Enter  ').strip() != 'ДА':
        return
    check_service(config)
    # Complete the short replace/restart/rollback transaction if SSH disconnects.
    import signal
    for sig in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, signal.SIG_IGN)
    if update(CONFIG, config, new_hash, restart):
        input('Пароль изменён. Войдите в Remobile с прежним логином. Нажмите Enter.')
    else:
        input('Не удалось применить пароль. Прежняя конфигурация восстановлена. Нажмите Enter.')


def main():
    if len(sys.argv) != 1 or not sys.stdin.isatty() or not sys.stdout.isatty() or os.geteuid() != 0:
        return 2
    import fcntl
    # Serialize SSH operators without a new lock file or a database write.
    descriptor = os.open(HOME, os.O_RDONLY | os.O_DIRECTORY)
    try:
        fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        config = CONFIG.read_bytes()
        check_service(config)
        print('\033[?1049h\033[2J\033[H', end='', flush=True)
        try:
            interact(config)
        finally:
            print('\033[2J\033[H\033[?1049l', end='', flush=True)
    finally:
        os.close(descriptor)
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (EOFError, KeyboardInterrupt):
        sys.exit(1)
    except Exception:
        print('Не удалось подтвердить состояние Remobile. Проверьте конфигурацию и службу.')
        sys.exit(1)
