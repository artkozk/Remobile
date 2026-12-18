"""No service credentials, network requests or changes to a real installation."""
import contextlib
import io
import os
from pathlib import Path
import runpy
import secrets
import subprocess
import sys
import tempfile
from unittest.mock import patch

here = Path(__file__).resolve().parent
tools = runpy.run_path(str(here / 'owner-access.py'))
for origin in (b'127.0.0.1:12160', b'127.0.0.3:12161'):
    assert tools['local_host'](b'APP_ORIGIN=http://' + origin + b'\0') == origin.decode('ascii')
for bad in (b'', b'APP_ORIGIN=https://example.invalid', b'APP_ORIGIN=http://127.0.0.3:12161/other',
            b'APP_ORIGIN=http://127.0.0.1:12160\0APP_ORIGIN=http://127.0.0.3:12161'):
    try:
        tools['local_host'](bad)
    except (ValueError, RuntimeError):
        continue
    raise AssertionError('Accepted unknown or ambiguous origin')
derive, replace, update = (tools[name] for name in ('derive', 'replace_hash', 'update'))
dummy = secrets.token_urlsafe(24)
old = derive(secrets.token_urlsafe(24))
new = derive(dummy)
# Confirm interoperability with the actual Node verifier without an argument or file containing the test password.
node = sys.argv[1] if len(sys.argv) > 1 else 'node'
verify = """import {passwordMatches} from './server/self-host/auth.mjs';
import {readFileSync} from 'node:fs';
const [password,hash]=readFileSync(0,'utf8').split('\\n');
if(!passwordMatches(password,hash)||passwordMatches(password+'!',hash))process.exit(1);"""
subprocess.run([node, '--input-type=module', '-e', verify], cwd=here.parent,
               input=dummy.encode()+b'\n'+new, check=True, stdout=subprocess.DEVNULL)
config = b'REMOBILE_USER=synthetic\nREMOBILE_PASSWORD_HASH='+old+b'\nOTHER=preserved\n'
for invalid in (config+config, b'', b'REMOBILE_PASSWORD_HASH=invalid'):
    try:
        replace(invalid, new)
        raise AssertionError('unsafe overwrite')
    except ValueError:
        pass
for option, confirmation in (('', ''), ('1', ''), ('2', '')):
    with patch('builtins.input', side_effect=[option, confirmation]), patch('getpass.getpass', return_value=dummy), \
            contextlib.redirect_stdout(io.StringIO()) as capture:
        tools['interact'](config)
    assert dummy not in capture.getvalue()
    assert ('synthetic' in capture.getvalue()) == (option == '1')
if os.name == 'posix':
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / 'fixture.env'
        path.write_bytes(config)
        path.chmod(0o640)
        def fail_first(candidate):
            if candidate != config:
                raise RuntimeError('simulated restart failure')
        assert update(path, config, new, fail_first) is False
        assert path.read_bytes() == config
        assert update(path, config, new, lambda candidate: None) is True
        assert path.read_bytes() == config.replace(old, new)
        assert path.stat().st_mode & 0o777 == 0o640
        assert list(path.parent.iterdir()) == [path]
        try:
            update(path, config, derive(dummy), lambda candidate: None)
            raise AssertionError('did not detect stale version')
        except RuntimeError:
            pass
    print('Synthetic replacement, permissions, rollback and stale configuration checks passed.')
print('Owner recovery format, private display and cancellation checks passed.')
