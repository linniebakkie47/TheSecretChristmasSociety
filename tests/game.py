"""Lokale API-proef met een lege tijdelijke projectkopie. Start met python3 tests/game.py."""
import json
import shutil
import socket
import subprocess
import sys
import time
from http.cookiejar import CookieJar
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]


class Player:
    def __init__(self, base):
        self.base = base
        self.browser = build_opener(ProxyHandler({}), HTTPCookieProcessor(CookieJar()))

    def call(self, endpoint, data=None, *, reject=False):
        body = json.dumps(data).encode() if data is not None else None
        req = Request(self.base + '/api/' + endpoint, body, {'Content-Type': 'application/json'})
        try:
            with self.browser.open(req, timeout=5) as response:
                result = response.read()
        except HTTPError as error:
            if reject and (error.code == reject or (reject is True and error.code in (400, 401, 403, 409, 422))):
                return
            raise
        assert not reject, f'{endpoint} geaccepteerd tegen verwachting'
        return json.loads(result) if result else {}

    def state(self):
        return self.call('state')


def play(base, code):
    admin = Player(base)
    admin.call('state', reject=True)
    admin.call('login', {'code': code})
    assert admin.state()['me']['admin']
    players = [admin]
    codes = [code]
    for i in range(1, 15):
        codes.append(admin.call('add', {'name': f'Testspeler {i}'})['code'])
        player = Player(base)
        player.call('login', {'code': codes[-1]})
        players.append(player)
    assert len(set(codes)) == 15
    admin.call('add', {'name': 'Extra speler'}, reject=True)
    guest = players[1]
    guest.call('admin', reject=True)
    guest.call('add', {'name': 'Extra speler'}, reject=True)
    ids = []
    for i, player in enumerate(players):
        answers = [f'Blunder {i}', f'Privé {i}', 'Winter']
        player.call('profile', {'alias': f'Ster {i}', 'photo': '', 'answers': answers})
        me = player.state()['me']
        assert me['answers'] == answers and me['alias'] == f'Ster {i}'
        ids.append(me['id'])
    assert len(set(ids)) == 15
    for player in players:
        player.call('pulse', {'tab':'main'})
    shared = next(p for p in guest.state()['players'] if p['id'] == ids[2])
    assert shared['blunder'] == 'Blunder 2' and 'answers' not in shared
    guest.call('logout', {})
    guest.call('state', reject=True)
    offline = next(p for p in admin.state()['players'] if p['id']==ids[1])
    assert offline == dict(id=ids[1],alias='Ster 1',online=False)
    admin.call('team', {'name':'Offline', 'members':ids[1:3]}, reject=True)
    guest.call('login', {'code': codes[1]})
    assert guest.state()['me']['alias'] == 'Ster 1'
    replacement = admin.call('reset', {'id': ids[1]})['code']
    assert replacement not in codes
    guest.call('login', {'code': replacement})
    assert guest.state()['me']['id'] == ids[1]
    print('15 unieke dossiers, beheer, hervatten en codevervanging gecontroleerd')

    guest.call('pulse', {'tab':'main'})
    guest.call('pulse', {'tab':'second'})
    guest.call('away', {'tab':'main'})
    assert next(p for p in admin.state()['players'] if p['id']==ids[1])['online']
    guest.call('away', {'tab':'second'})
    admin.call('team', {'name':'Offline', 'members':ids[1:3]}, reject=True)
    guest.call('pulse', {'tab':'main'})
    print('Online, offline, twee tabbladen en blokkeren van offline uitnodigingen gecontroleerd')
    admin.call('team', {'name':'Proef', 'members': [ids[1]]})
    guest.call('team', {'members':[ids[3]]},reject=True)
    guest.call('confirm',{})
    admin.call('team', {'members':[ids[2]]})
    assert len(guest.state()['teams'][0]['members'])==3
    admin.call('team', {'members':[ids[3]]},reject=True)
    guest.call('leave', {})
    assert guest.state()['me']['teamId'] is None
    for i in range(0, 15, 3):
        leader = players[i]
        leader.call('team', {'name': f'Trio {i}', 'members': ids[i+1:i+3]})
        if i == 0:
            players[3].call('team', {'name': 'Overlap', 'members': [ids[1], ids[4]]}, reject=True)
        for invited in players[i+1:i+3]:
            invited.call('confirm', {})
        team_id = leader.state()['me']['teamId']
        team = next(t for t in leader.state()['teams'] if t['id'] == team_id)
        assert set(team['confirmed']) == set(team['members']) == set(ids[i:i+3])
        leader.call('leave', {}, reject=True)
    roster = admin.call('admin')['players']
    assert len(roster) == 15 and len({p['teamId'] for p in roster}) == 5
    assert all('answers' not in p for p in roster)
    print('Vijf bevestigde trio’s en beheeroverzicht gecontroleerd')

    now = int(time.time() * 1000)
    first = {'title': 'Eerste', 'body': 'Samen spelen', 'at': now - 1000}
    second = {'title': 'Tweede', 'body': 'Vervolg', 'at': now + 60000}
    guest.call('mission', first, reject=True)
    admin.call('mission', first)
    admin.call('mission', second)
    one, two = admin.call('admin')['missions']
    assert [m['id'] for m in guest.state()['missions']] == [one['id']]
    guest.call('done', {'id': two['id']}, reject=404)
    for player in [guest, players[2]]:
        player.call('done', {'id': one['id']})
    assert admin.call('admin')['missions'][0]['done'] == [guest.state()['me']['teamId']]
    release = int(time.time() * 1000) + 1200
    admin.call('mission', dict(second, id=two['id'], at=release))
    assert len(guest.state()['missions']) == 1
    time.sleep(max(0, release / 1000 - time.time()) + 0.1)
    assert [m['id'] for m in guest.state()['missions']] == [one['id'], two['id']]
    for leader in players[::3]:
        leader.call('done', {'id': two['id']})
    assert set(admin.call('admin')['missions'][1]['done']) == {p['teamId'] for p in roster}
    print('Twee missies, herplanning, vrijgave en gedeelde voortgang gecontroleerd')


def run():
    with TemporaryDirectory() as temp:
        root = Path(temp)
        shutil.copy(ROOT / 'server.py', root)
        shutil.copytree(ROOT / 'app', root / 'app', symlinks=True)
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        base = f'http://127.0.0.1:{port}'
        with subprocess.Popen([sys.executable, 'server.py', str(port)], cwd=root) as server:
            try:
                for _ in range(100):
                    if server.poll() is not None:
                        raise RuntimeError('Testserver onverwacht gestopt')
                    try:
                        with socket.create_connection(('127.0.0.1', port), timeout=1):
                            if (root / 'beheer-code.txt').exists():
                                break
                            time.sleep(0.05)
                    except ConnectionRefusedError:
                        time.sleep(0.05)
                else:
                    raise TimeoutError('Testserver niet bereikbaar')
                play(base, (root / 'beheer-code.txt').read_text().strip())
            finally:
                server.terminate()


if __name__ == '__main__':
    run()
