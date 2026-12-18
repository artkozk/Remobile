"""Anonymous production smoke check. No credentials, redirect following or cookie store."""
import http.client
import json
import socket
import ssl
import time

HOST = 'e-rd.ru'
WWW = 'www.' + HOST
IP = '155.212.186.109'
BASE = 'https://' + HOST
CONTEXT = ssl.create_default_context()


def check(ok, label):
    if not ok:
        raise SystemExit('Check failed: ' + label)


def request(host, path, status=200, *, dest=None, origin=None, secure=True):
    label = host + path
    conn = (http.client.HTTPSConnection(host, timeout=12, context=CONTEXT)
            if secure else http.client.HTTPConnection(host, timeout=12))
    try:
        conn.request('GET', path, headers={'Origin': origin} if origin else {})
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
    for name in (HOST, WWW):
        addresses = {info[4][0] for info in socket.getaddrinfo(name, 443, type=socket.SOCK_STREAM)}
        check(addresses == {IP}, name + ' DNS')
    print('DNS matches both hosts.', flush=True)
    home = request(HOST, '/')
    check(b'Remobile' in home and (BASE + '/').encode() in home, 'home')
    check(b'https://e-rd.ru/remont-planshetov/' in request(HOST, '/remont-planshetov/'), 'pricing')
    check(b'remobile48.ru' not in request(HOST, '/politika-konfidencialnosti/'), 'privacy')
    check(BASE.encode() in request(HOST, '/sitemap.xml'), 'sitemap')
    check((BASE + '/sitemap.xml').encode() in request(HOST, '/robots.txt'), 'robots')
    check(b'/cabinet/#staff' in request(HOST, '/cabinet/'), 'staff tab')
    request(HOST, '/login')
    request(HOST, '/office/', 302, dest=BASE + '/cabinet/#staff')
    request(HOST, '/remobile/http-client.js')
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
    request(IP, '/office/', 308, dest=BASE + '/office/')
    print('Both HTTP redirects, HTTPS www and previous IP passed.')


if __name__ == '__main__':
    main()
