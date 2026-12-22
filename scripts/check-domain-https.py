"""Anonymous production smoke check. No credentials, redirect following or cookie store."""
import argparse
import http.client
import json
import socket
import ssl
import time

import sys

PRIMARY = 'https://remobile48.ru'
HOST = 'e-rd.ru' if '--alias' in sys.argv[1:] else 'remobile48.ru'
WWW = 'www.' + HOST
IP = '152.228.125.236'
OLD_BOOKMARK = '155.212.186.109'
BASE = 'https://' + HOST
CONTEXT = ssl.create_default_context()


def check(ok, label):
    if not ok:
        raise SystemExit('Check failed: ' + label)


def request(host, path, status=200, *, dest=None, origin=None, secure=True, authority=None):
    label = host + path
    conn = (http.client.HTTPSConnection(host, timeout=12, context=CONTEXT)
            if secure else http.client.HTTPConnection(host, timeout=12))
    try:
        headers = {'Origin': origin} if origin else {}
        if authority:
            headers['Host'] = authority
        conn.request('GET', path, headers=headers)
        if secure:
            expires = ssl.cert_time_to_seconds(conn.sock.getpeercert()['notAfter'])
            check(expires > time.time(), label + ' certificate')
        resp = conn.getresponse()
        check(resp.status == status, label + ' status ' + str(resp.status))
        if dest:
            check(resp.getheader('Location') == dest, label + ' redirect')
        if secure and host == HOST:
            check(resp.getheader('Strict-Transport-Security') == 'max-age=86400', label + ' HSTS')
        return resp.read(2_000_000)
    except (OSError, http.client.HTTPException) as exc:
        raise SystemExit(label + ' connection: ' + type(exc).__name__) from None
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('--alias', action='store_true', help='Verify e-rd.ru with the main site canonical.')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--domain-only', action='store_true',
                      help='Check both current public names (default).')
    mode.add_argument('--legacy-bookmark', action='store_true',
                      help='Also check the old IP redirect only while that host is still operated.')
    args = parser.parse_args()
    for name in (HOST, WWW):
        addresses = {info[4][0] for info in socket.getaddrinfo(name, 443, type=socket.SOCK_STREAM)}
        check(addresses == {IP}, name + ' DNS')
    print('DNS matches both hosts.', flush=True)
    home = request(HOST, '/')
    check(b'Remobile' in home and (PRIMARY + '/').encode() in home, 'home')
    check((PRIMARY + '/remont-planshetov/').encode() in request(HOST, '/remont-planshetov/'), 'pricing')
    check((PRIMARY + '/politika-konfidencialnosti/').encode() in request(HOST, '/politika-konfidencialnosti/'), 'privacy')
    check(PRIMARY.encode() in request(HOST, '/sitemap.xml'), 'sitemap')
    check((PRIMARY + '/sitemap.xml').encode() in request(HOST, '/robots.txt'), 'robots')
    cabinet = request(HOST, '/cabinet/')
    check(cabinet.count(b'action="/api/sign-in"') == 1 and b'data-tab="staff"' not in cabinet, 'shared sign-in')
    request(HOST, '/login')
    request(HOST, '/office/', 302, dest=BASE + '/cabinet/#login')
    request(HOST, '/remobile/http-client.js')
    for path in ('/', '/cabinet/', '/remobile/http-client.js'):
        request(HOST, path, authority=HOST + ':443')
    request(HOST, '/office/', 302, dest=BASE + '/cabinet/#login', authority=HOST + ':443')
    request(HOST, '/api/session', 401, authority=HOST + ':443')
    print('Explicit HTTPS port accepted on public, office and session routes.', flush=True)
    request(HOST, '/api/workspace', 401)
    request(HOST, '/api/session', 401)
    request(HOST, '/api/session', 403, origin='https://other.invalid')
    check(json.loads(request(HOST, '/api/customer/signed-in'))['signedIn'] is False, 'guest')
    request(HOST, '/api/customer/signed-in', 403, origin='https://other.invalid')
    print('HTTPS, canonical, HSTS, navigation and anonymous access controls passed.', flush=True)
    path = '/cabinet/?via=test'
    for name in (HOST, WWW):
        request(name, path, 308, dest=BASE + path, secure=False)
    request(WWW, path, 308, dest=BASE + path)
    print('Both HTTP redirects and HTTPS www passed.', flush=True)
    if not args.legacy_bookmark:
        print('Previous numeric IP bookmark was not tested.')
        return
    request(OLD_BOOKMARK, '/office/', 308, dest='https://e-rd.ru/office/')
    print('Previous numeric IP bookmark passed.')


if __name__ == '__main__':
    main()
