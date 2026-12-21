"""Lokale API-proef met een lege tijdelijke projectkopie. Start met python3 tests/game.py."""
import json
import shutil
import socket
import subprocess
import sys
import time
from contextlib import contextmanager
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
    guest.call('trace', {'room':'schat'}, reject=400)
    for room in ['kaart','kaart','hal','bibliotheek']:
        guest.call('trace', {'room':room})
    assert guest.state()['me']['traces'] == ['kaart','hal','bibliotheek']
    assert not players[0].state()['me'].get('traces')
    print('Persoonlijke lichtsporen in vrije volgorde en zonder dubbeltelling gecontroleerd')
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
    for room in ('bibliotheek', 'kaart', 'schat', 'team', 'beheer', 'hal', 'salon'):
        guest.call('pulse', {'tab': 'main', 'room': room})
        seen = next(p for p in admin.state()['players'] if p['id'] == ids[1])
        assert seen['room'] == ('privé' if room in ('team', 'beheer') else room)
    print('Online, offline, twee tabbladen en blokkeren van offline uitnodigingen gecontroleerd')
    admin.call('team', {'name':'Proef', 'members': [ids[1]]})
    guest.call('team', {'members':[ids[3]]},reject=True)
    guest.call('chat', {'body': 'Nog niet bevestigd'}, reject=True)
    guest.call('decline', {})
    assert guest.state()['me']['teamId'] is None
    assert admin.state()['teams'][0]['members'] == [ids[0]]
    admin.call('team', {'members': [ids[1]]})
    guest.call('confirm',{})
    guest.call('chat', {'body': 'Eerste overleg'})
    assert admin.state()['chat'][-1]['body'] == 'Eerste overleg'
    admin.call('team', {'members':[ids[2]]})
    assert len(guest.state()['teams'][0]['members'])==3
    admin.call('team', {'members':[ids[3]]},reject=True)
    assert not players[2].state()['chat']
    guest.call('leave', {})
    assert set(admin.state()['teams'][0]['members']) == {ids[0], ids[2]}
    admin.call('leave', {})
    assert players[2].state()['me']['teamId'] is None
    assert guest.state()['me']['teamId'] is None
    for i in range(0, 15, 3):
        leader = players[i]
        if i==12:
            create={'name':'Trio 12','moves':[{'id':pid,'from':None,'confirmed':False,'to':'new'} for pid in ids[i:i+2]]}
            guest.call('admin-team',create,reject=403)
            admin.call('admin-team',create)
            dest=leader.state()['me']['teamId']
            admin.call('admin-team',{'name':'','moves':[{'id':ids[-1],'from':None,'confirmed':False,'to':dest}]})
        else:
            leader.call('team', {'name': f'Trio {i}', 'members': ids[i+1:i+3]})
        if i == 0:
            group = {'title': 'Trio', 'body': 'Samen', 'at': int(time.time() * 1000),
                     'scope': 'team', 'target': leader.state()['me']['teamId']}
            admin.call('letter', group)
            assert 'Trio' not in inbox(guest)
            players[3].call('team', {'name': 'Overlap', 'members': [ids[1], ids[4]]}, reject=True)
        for count, invited in enumerate(players[i+1:i+3] if i!=12 else [], start=1):
            pending = next(t for t in leader.state()['teams'] if t['id'] == leader.state()['me']['teamId'])
            assert len(pending['confirmed']) == count
            invited.call('confirm', {})
        team_id = leader.state()['me']['teamId']
        team = next(t for t in leader.state()['teams'] if t['id'] == team_id)
        assert set(team['confirmed']) == set(team['members']) == set(ids[i:i+3])
        leader.call('leave', {}, reject=True)
    roster = admin.call('admin')['players']
    assert len(roster) == 15 and len({p['teamId'] for p in roster}) == 5
    assert all('answers' not in p for p in roster)
    print('Vijf bevestigde trio’s en beheeroverzicht gecontroleerd')

    questions = guest.state()['questions']
    updated = [questions[0], 'Welke kleur kies je?', questions[2]]
    guest.call('questions', {'questions': updated}, reject=True)
    admin.call('questions', {'questions': updated})
    assert guest.state()['questions'] == admin.call('admin')['questions'] == updated
    assert guest.state()['me']['answers'] == ['Blunder 1', '', 'Winter']
    profile = {'alias': 'Ster 1', 'photo': '', 'answers': ['Blunder 1', 'Rood', 'Winter']}
    guest.call('profile', dict(profile, questions=questions), reject=409)
    guest.call('profile', dict(profile, questions=updated))
    assert guest.state()['me']['answers'] == profile['answers']
    print('Gewijzigde vragen en verouderde profielversies gecontroleerd')

    outsider = players[3]
    guest.call('chat', {'body': 'Overleg met mijn trio'})
    outsider.call('chat', {'body': 'Overleg met ander trio'})
    assert [c['body'] for c in players[2].state()['chat']] == ['Overleg met mijn trio']
    assert [c['body'] for c in outsider.state()['chat']] == ['Overleg met ander trio']
    assert {'Overleg met mijn trio', 'Overleg met ander trio'} <= {
        c['body'] for c in admin.call('admin')['chat']}
    print('Teamgesprekken en afzonderlijk beheeroverzicht gecontroleerd')

    now = int(time.time() * 1000)
    first = {'title': 'Eerste', 'body': 'Samen spelen', 'at': now - 1000}
    second = {'finale': True, 'title': 'Tweede', 'body': 'Vervolg', 'at': now + 60000}
    first['rewards'] = ['A','B','C','D','E']
    guest.call('mission', first, reject=True)
    admin.call('mission', first)
    admin.call('mission', second)
    one, two = admin.call('admin')['missions']
    assert [m['id'] for m in guest.state()['missions']] == [one['id']]
    assert one['rewards'] == first['rewards']
    assert 'reward' not in guest.state()['missions'][0] and 'rewards' not in guest.state()['missions'][0]
    guest.call('done', {'id': two['id']}, reject=404)
    guest.call('repair',{'id':two['id'],'seal':two['seal']},reject=404)
    # Single pixel JPEG, never a player upload.
    photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AP//Z'
    guest.call('profile',dict(profile,photo=photo,questions=updated))
    returning=Player(base)
    returning.call('login', {'code': replacement})
    saved=returning.state()['me']
    assert saved['photo']==photo and saved['alias']==profile['alias'] and saved['answers']==profile['answers']
    guest.call('guestbook',{'body':'Prettige feestdagen!'})
    greeting=outsider.state()['notes'][0]
    assert greeting['body']=='Prettige feestdagen!' and greeting['alias']=='Ster 1'
    outsider.call('remove-note',{'id':greeting['id']},reject=403)
    Player(base).call('guestbook',{'body':'Test'},reject=401)
    guest.call('remove-note',{'id':greeting['id']})
    guest.call('guestbook',{'body':'Kerstgroet'})
    admin.call('remove-note',{'id':admin.state()['notes'][0]['id']})
    assert not outsider.state()['notes']
    guest.call('guestbook',{'body':'Blijvende groet'})
    print('Profielfoto, gastenboek, zichtbaarheid en verwijderrechten gecontroleerd')
    item = {'id':one['id'],'photo':photo,'caption':'Winterlicht'}
    guest.call('done', {'id':one['id']},reject=True)
    guest.call('done', dict(item,photo='ongeldig'),reject=True)
    guest.call('done',item)
    players[2].call('done',item,reject=409)
    frame=outsider.state()['missions'][0]['frames'][0]
    assert frame['caption']=='Winterlicht' and 'photo' not in frame
    key={'id':one['id'],'team':frame['team']}
    assert outsider.call('painting',key)['photo']==photo
    Player(base).call('painting',key,reject=401)
    print('Verplichte foto, dubbele inzending, toegang en galerij gecontroleerd')
    assert admin.call('admin')['missions'][0]['done'] == [guest.state()['me']['teamId']]
    assert 'reward' not in outsider.state()['missions'][0]
    for i,leader in enumerate(players[::3]):
        if i: leader.call('done', item)
        for actor in players[i*3:i*3+3]:
            mission = actor.state()['missions'][0]
            assert mission['reward'] == first['rewards'][i] and 'rewards' not in mission
    print('Vijf afgeschermde teamonthullingen vóór en na voltooiing gecontroleerd')
    release = int(time.time() * 1000) + 1200
    admin.call('mission', dict(second, id=two['id'], at=release))
    assert len(guest.state()['missions']) == 1
    time.sleep(max(0, release / 1000 - time.time()) + 0.1)
    assert [m['id'] for m in guest.state()['missions']] == [one['id'], two['id']]
    assert 'seal' not in guest.state()['missions'][1]
    assert len(two['seal'])==9 and two['seal']==admin.call('admin')['missions'][1]['seal']
    guest.call('done', dict(item,id=two['id']),reject=409)
    guest.call('repair', {'id':two['id'],'seal':'000000000'},reject=True)
    assert not outsider.state()['missions'][1]['repaired']
    guest.call('repair', {'id':two['id'],'seal':two['seal']})
    assert all(p.state()['missions'][1]['repaired'] for p in players)
    print('Gezamenlijke Noordster, verborgen zegels, fout antwoord, tijdslot en fotopoort gecontroleerd')
    for leader in players[::3]:
        leader.call('done', dict(item,id=two['id']))
    assert set(admin.call('admin')['missions'][1]['done']) == {p['teamId'] for p in roster}
    print('Twee missies, herplanning, vrijgave en gedeelde voortgang gecontroleerd')

    common = {'title': 'Algemeen', 'body': 'Samen', 'at': now, 'scope': 'all', 'target': None}
    private = dict(common, title='Persoonlijk', scope='player', target=ids[1])
    future = dict(common, title='Later', at=now + 600000)
    guest.call('letter', common, reject=True)
    for letter in (common, private, future):
        admin.call('letter', letter)
    letters = {item['title']: item['id'] for item in admin.call('admin')['letters']}
    assert set(letters) == {'Algemeen', 'Trio', 'Persoonlijk', 'Later'}
    assert set(inbox(guest)) == {'Algemeen', 'Trio', 'Persoonlijk'}
    assert set(inbox(players[2])) == {'Algemeen', 'Trio'}
    assert set(inbox(outsider)) == {'Algemeen'}
    for title in ('Trio', 'Persoonlijk', 'Later'):
        outsider.call('read', {'id': letters[title]}, reject=404)
    guest.call('read', {'id': letters['Algemeen']})
    assert inbox(guest)['Algemeen'] and not inbox(players[2])['Algemeen']
    admin.call('letter', dict(future, id=letters['Later'], at=now))
    assert 'Later' in inbox(outsider)
    print('Gerichte brieven, leesstatus en herplanning gecontroleerd')
    admin.call('admin-team',{'name':'Zes','moves':[]},reject=409)
    a,b=guest.state()['me']['teamId'],players[3].state()['me']['teamId']
    def move(i,source,target):
        return {'id':ids[i],'from':source,'to':target,'confirmed':source is not None}
    def arrange(*changes,reject=False):
        admin.call('admin-team',{'name':'','moves':list(changes)},reject=reject)
    arrange(move(1,a,b),reject=409)
    assert guest.state()['me']['teamId']==a
    arrange(move(1,a,b),move(3,b,a))
    assert guest.state()['me']['teamId']==b and 'Trio' not in inbox(guest)
    assert players[3].state()['chat'][-1]['body']=='Overleg met mijn trio'
    guest.call('chat',{'body':'Verouderd venster','teamId':a},reject=409)
    arrange(move(1,a,None),reject=409)
    arrange(move(1,b,None))
    assert guest.state()['me']['teamId'] is None
    arrange(move(1,None,a),move(3,a,b))
    assert guest.state()['chat'][-1]['body']=='Overleg met mijn trio'
    print('Team maken, toevoegen, volle teams ruilen, weghalen en terugzetten gecontroleerd')
    return replacement, updated


def inbox(player):
    return {item['title']: item['read'] for item in player.state()['letters']}


@contextmanager
def serve(root):
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    with subprocess.Popen([sys.executable, 'server.py', str(port)], cwd=root) as server:
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError('Testserver onverwacht gestopt')
                try:
                    with socket.create_connection(('127.0.0.1', port), timeout=1):
                        if (root / 'beheer-code.txt').exists():
                            break
                except ConnectionRefusedError:
                    pass
                time.sleep(0.05)
            else:
                raise TimeoutError('Testserver niet bereikbaar')
            yield f'http://127.0.0.1:{port}'
        finally:
            server.terminate()


def run():
    with TemporaryDirectory() as temp:
        root = Path(temp)
        shutil.copy(ROOT / 'server.py', root)
        shutil.copytree(ROOT / 'app', root / 'app', symlinks=True)
        with serve(root) as base:
            code, questions = play(base, (root / 'beheer-code.txt').read_text().strip())
        with serve(root) as base:
            guest = Player(base)
            guest.call('login', {'code': code})
            state = guest.state()
            assert state['missions'][1]['repaired']
            assert state['me']['photo'].startswith('data:image/jpeg;') and state['notes'][0]['body']=='Blijvende groet'
            assert state['questions'] == questions
            assert guest.call('painting',{'id':state['missions'][0]['id'],'team':state['me']['teamId']})['photo'].startswith('data:image/jpeg;')
            assert state['chat'][-1]['body'] == 'Overleg met mijn trio'
            assert inbox(guest) == {'Algemeen': True, 'Trio': False, 'Persoonlijk': False, 'Later': False}
            print('Opslag van vragen, teamgesprek, brieven en leesstatus na herstart gecontroleerd')


if __name__ == '__main__':
    run()
