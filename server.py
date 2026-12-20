"""Lokale ontwikkelserver voor The Secret Christmas Society."""
import base64
import hashlib
import json
import mimetypes
import os
import secrets
import sqlite3
import time
from collections import deque
from contextlib import closing
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
APP = ROOT / "app"
DB = ROOT / "private" / "society.sqlite"
FIRST = ROOT / "beheer-code.txt"
attempts = deque()
DEFAULT_QUESTIONS = ["Wat is je favoriete kerstmoment?", "Welk kerstnummer zing jij luidkeels mee?",
                     "Welke lekkernij red jij als eerste uit de sneeuw?"]


class Problem(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def check(valid, message="Controleer de ingevulde gegevens.", status=400):
    if not valid:
        raise Problem(message, status)


def string(value, limit, required=True):
    check(isinstance(value, str) and len(value) <= limit)
    check(not required or value.strip())
    value.encode()
    return value.strip()


def manage_teams(q, data):
    name = string(data.get('name'), 80, False)
    teams = {r[0]:r[1] for r in q('SELECT id,name FROM teams')}
    fresh = None
    if name:
        check(len(teams)<5, 'Er zijn al vijf teams. Gebruik een bestaand team.',409)
        check(name.lower() not in [n.lower() for n in teams.values()], 'Die teamnaam bestaat al.',409)
        fresh = q('INSERT INTO teams(name) VALUES(?)',(name,)).lastrowid
    moves = data.get('moves')
    check(isinstance(moves,list) and len(moves)<=15 and (name or moves))
    seen = set()
    for move in moves:
        check(isinstance(move,dict))
        pid = number(move.get('id'))
        check(pid not in seen)
        seen.add(pid)
        old = q('SELECT teamId,confirmed FROM players WHERE id=?',(pid,)).fetchone()
        check(old and old[0]==move.get('from') and bool(old[1]) is move.get('confirmed'),
              'De indeling is veranderd. Vernieuw het overzicht.',409)
        dest = move.get('to')
        check('to' in move and (dest is None or (dest=='new' and fresh) or number(dest) in teams))
        if dest=='new':
            dest = fresh
        check(dest!=old[0])
        q('UPDATE teams SET organizerId=NULL WHERE id=? AND organizerId=?',(old[0],pid))
        q('UPDATE players SET teamId=?,confirmed=? WHERE id=?',(dest,int(dest is not None),pid))
    check(not q('SELECT teamId FROM players WHERE teamId IS NOT NULL GROUP BY teamId HAVING COUNT(*)>3').fetchone(),
          'Een team mag maximaal drie spelers hebben, inclusief uitnodigingen.',409)
    q('INSERT OR IGNORE INTO slots(team) SELECT teamId FROM players WHERE confirmed=1 AND teamId IS NOT NULL GROUP BY teamId HAVING COUNT(*)=3 ORDER BY teamId')
    return {'ok':True}


def number(value):
    check(type(value) is int and 0 < value < 2**53)
    return value


def digest(code):
    return hashlib.sha256(code.encode()).hexdigest()


def new_code():
    return ''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(12))


def init():
    DB.parent.mkdir(mode=0o700, exist_ok=True)
    with closing(sqlite3.connect(DB)) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS players(
            id INTEGER PRIMARY KEY, name TEXT, code TEXT UNIQUE, admin INTEGER DEFAULT 0,
            alias TEXT DEFAULT '', photo TEXT DEFAULT '', answers TEXT DEFAULT '[]',
            teamId INTEGER, confirmed INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS teams(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);
        CREATE TABLE IF NOT EXISTS missions(id INTEGER PRIMARY KEY, title TEXT, body TEXT, at INTEGER);
        CREATE TABLE IF NOT EXISTS finale(mission INTEGER PRIMARY KEY, seal TEXT, repaired INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS paintings(mission INTEGER, team INTEGER, photo TEXT, caption TEXT, at INTEGER, PRIMARY KEY(mission,team));
        CREATE TABLE IF NOT EXISTS done(mission INTEGER, team INTEGER, PRIMARY KEY(mission,team));
        CREATE TABLE IF NOT EXISTS presence(token TEXT, tab TEXT, seen REAL, PRIMARY KEY(token,tab));
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, player INTEGER, expires REAL);
        CREATE TABLE IF NOT EXISTS questions(id INTEGER PRIMARY KEY, label TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS letters(id INTEGER PRIMARY KEY, title TEXT, body TEXT,
            at INTEGER, scope TEXT, target INTEGER);
        CREATE TABLE IF NOT EXISTS receipts(letter INTEGER, player INTEGER, PRIMARY KEY(letter,player));
        CREATE TABLE IF NOT EXISTS slots(slot INTEGER PRIMARY KEY, team INTEGER UNIQUE);
        CREATE TABLE IF NOT EXISTS prizes(mission INTEGER, slot INTEGER, body TEXT, PRIMARY KEY(mission,slot));
        CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER, alias TEXT, body TEXT, at INTEGER);
        CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY, teamId INTEGER, alias TEXT, body TEXT, at INTEGER);
        """)
        db.execute("BEGIN IMMEDIATE")
        db.execute("INSERT OR IGNORE INTO slots(team) SELECT teamId FROM players WHERE confirmed=1 AND teamId IS NOT NULL GROUP BY teamId HAVING COUNT(*)=3 ORDER BY teamId")
        db.executemany("INSERT OR IGNORE INTO questions VALUES(?,?)", enumerate(DEFAULT_QUESTIONS))
        db.execute("UPDATE questions SET label=? WHERE id=0 AND label='Jouw kerstblunder'", (DEFAULT_QUESTIONS[0],))
        if "traces" not in {r[1] for r in db.execute("PRAGMA table_info(players)")}:
            db.execute("ALTER TABLE players ADD COLUMN traces TEXT DEFAULT '[]'")
        if "room" not in {r[1] for r in db.execute("PRAGMA table_info(presence)")}:
            db.execute("ALTER TABLE presence ADD COLUMN room TEXT DEFAULT 'salon'")
        if "organizerId" not in {r[1] for r in db.execute("PRAGMA table_info(teams)")}:
            db.execute("ALTER TABLE teams ADD COLUMN organizerId INTEGER")
            # Earlier versions did not record who invited whom.
            db.execute("""UPDATE teams SET organizerId=(SELECT MIN(id) FROM players
                          WHERE teamId=teams.id AND confirmed=1)""")
        if not db.execute("SELECT 1 FROM players").fetchone():
            code = new_code()
            db.execute("INSERT INTO players(name,code,admin) VALUES('Linda',?,1)", (digest(code),))
            with FIRST.open('x') as out:
                out.write(code + '\n')


def missions(q, admin=False, member=None):
    now = int(time.time()*1000)
    result = []
    for row in q("SELECT * FROM missions WHERE ? OR at<=? ORDER BY at,id", (admin,now)):
        mid = row["id"]
        done = [d[0] for d in q("SELECT team FROM done WHERE mission=?", (mid,))]
        item = dict(row, done=done, frames=[dict(f) for f in q("SELECT team,caption,at FROM paintings WHERE mission=?", (mid,))])
        star = q("SELECT seal,repaired FROM finale WHERE mission=?", (mid,)).fetchone()
        if star:
            item.update(finale=True,repaired=bool(star[1]))
            if admin:
                item["seal"] = star[0]
        if admin:
            prizes = dict(q("SELECT slot,body FROM prizes WHERE mission=?", (mid,)))
            item["rewards"] = [prizes.get(i, "") for i in range(1,6)]
        elif member in done:
            prize = q("SELECT body FROM prizes JOIN slots USING(slot) WHERE mission=? AND team=?", (mid,member)).fetchone()
            if prize:
                item["reward"] = prize[0]
        result.append(item)
    return result


def questions(q):
    return [r[0] for r in q("SELECT label FROM questions ORDER BY id")]


def letters(q, uid, member, admin=False, lid=None):
    rows = q("""SELECT l.*, r.player IS NOT NULL AS read FROM letters l
                LEFT JOIN receipts r ON r.letter=l.id AND r.player=?
                WHERE (? IS NULL OR l.id=?) AND
                (? OR (at<=? AND (scope='all' OR (scope='team' AND target=?)
                  OR (scope='player' AND target=?))))
                ORDER BY at DESC,l.id DESC""", (uid,lid,lid,admin,int(time.time()*1000),member,uid))
    return [dict(row, read=bool(row['read'])) for row in rows]


def chat(q, member, admin=False):
    return [dict(row) for row in q("SELECT * FROM chat WHERE ? OR teamId=? ORDER BY id", (admin,member))]


def save_questions(q, labels):
    check(isinstance(labels,list) and len(labels)==3, "Vul drie vragen in.")
    labels = [string(label,250) for label in labels]
    changed = [i for i, old in enumerate(questions(q)) if labels[i]!=old]
    if changed:
        for index in changed:
            q("UPDATE questions SET label=? WHERE id=?", (labels[index],index))
        for pid, raw in q("SELECT id,answers FROM players").fetchall():
            answers = json.loads(raw)
            for i in changed:
                if i < len(answers):
                    answers[i] = ""
            q("UPDATE players SET answers=? WHERE id=?", (json.dumps(answers),pid))


def save_letter(q, data):
    scope = data.get("scope")
    check(scope in ("all","player","team"), "Kies de ontvanger.")
    target = None
    if scope != "all":
        target = number(data.get("target"))
        lookup = "SELECT 1 FROM teams WHERE id=?" if scope=="team" else "SELECT 1 FROM players WHERE id=?"
        check(q(lookup,(target,)).fetchone(), "Onbekende ontvanger.")
    values = (string(data.get("title"),150),string(data.get("body"),10000),number(data.get("at")),scope,target)
    if data.get("id") is None:
        return q("INSERT INTO letters(title,body,at,scope,target) VALUES(?,?,?,?,?)", values).lastrowid
    lid = number(data["id"])
    check(q("UPDATE letters SET title=?,body=?,at=?,scope=?,target=? WHERE id=?", (*values,lid)).rowcount,
          "Onbekende brief.")
    q("DELETE FROM receipts WHERE letter=?", (lid,))
    return lid


def api(db, route, data, token, headers):
    q = db.execute
    now = time.time()
    if route == '/api/login':
        while attempts and attempts[0] < now - 60:
            attempts.popleft()
        check(len(attempts) < 30, "Te veel pogingen. Wacht een minuut.", 429)
        code = string(data.get("code"), 64).upper()
        player = q("SELECT id FROM players WHERE code=?", (digest(code),)).fetchone()
        if not player:
            attempts.append(now)
            raise Problem("Deze code is niet geldig.", 401)
        sid = secrets.token_urlsafe(32)
        q("DELETE FROM sessions WHERE expires<=? OR token=?", (now,token))
        q("INSERT INTO sessions VALUES(?,?,?)", (digest(sid),player[0],now+2592000))
        headers["Set-Cookie"] = f"session={sid}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000"
        return {"ok": True}
    if route == '/api/logout':
        q("DELETE FROM sessions WHERE token=?", (token,))
        headers["Set-Cookie"] = "session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"
        return {"ok": True}

    me = q("""SELECT id,name,alias,photo,answers,traces,teamId,admin FROM players
              JOIN sessions ON player=id WHERE token=? AND expires>?""", (token,now)).fetchone()
    check(me, "Log opnieuw in.", 401)
    uid, team = me["id"], me["teamId"]
    member = team if team and q("SELECT confirmed FROM players WHERE id=?",(uid,)).fetchone()[0] else None
    if route in ('/api/pulse', '/api/away'):
        tab = string(data.get('tab'), 64)
        q("DELETE FROM presence WHERE seen<=? OR (token=? AND tab=?)",(now-20,token,tab))
        if route == '/api/away':
            return {"ok": True}
        room = data.get("room","salon")
        check(room in ("hal","salon","bibliotheek","kaart","schat","team","beheer"), "Onbekende kamer.")
        if room in ("team","beheer"):
            room = "privé"
        q("INSERT INTO presence(token,tab,seen,room) VALUES(?,?,?,?)",(token,tab,now,room))
    online = dict(q("""SELECT player,room FROM sessions JOIN presence USING(token)
                       WHERE expires>? AND seen>? ORDER BY seen""",(now,now-20)))
    if route in ('/api/state','/api/pulse'):
        players = []
        teams = []
        for p in q("SELECT id,coalesce(nullif(alias,''),name) AS alias,photo,teamId,answers FROM players ORDER BY id"):
            if p['id'] not in online and p['id'] != uid:
                players.append(dict(id=p['id'],alias=p['alias'],online=False))
                continue
            item = dict(p,online=True,room=online.get(p["id"],"salon"))
            item["blunder"] = (json.loads(item.pop("answers")) or [""])[0]
            players.append(item)
        for t in q("SELECT * FROM teams"):
            group = q("SELECT id,confirmed FROM players WHERE teamId=?", (t["id"],)).fetchall()
            slot = q("SELECT slot FROM slots WHERE team=?", (t["id"],)).fetchone()
            teams.append(dict(t, slot=slot[0] if slot else None, members=[p[0] for p in group], confirmed=[p[0] for p in group if p[1]]))
        return dict(me=dict(me, traces=json.loads(me["traces"]), answers=json.loads(me["answers"]), admin=bool(me["admin"])),
                    players=players, teams=teams, missions=missions(q,member=member), questions=questions(q),
                    notes=[dict(n) for n in q("SELECT * FROM notes ORDER BY id DESC")], letters=letters(q,uid,member), chat=chat(q,member))
    if route == '/api/repair':
        check(member and q("SELECT COUNT(*) FROM players WHERE teamId=? AND confirmed=1",(member,)).fetchone()[0]==3,"Bevestig je team.",403)
        mid = number(data.get("id"))
        star = q("SELECT seal,repaired FROM finale JOIN missions ON mission=id WHERE mission=? AND at<=?",(mid,int(now*1000))).fetchone()
        check(star,"Nog niet beschikbaar.",404)
        check(star[1] or data.get("seal")==star[0],"De zegels passen nog niet. Begin bovenaan en lees met de klok mee.")
        q("UPDATE finale SET repaired=1 WHERE mission=?",(mid,))
        return {"ok":True}
    if route == '/api/painting':
        pic = q("SELECT photo FROM paintings p JOIN missions m ON m.id=p.mission WHERE p.mission=? AND p.team=? AND m.at<=?", (number(data.get("id")),number(data.get("team")),int(now*1000))).fetchone()
        check(pic,"Schilderij niet gevonden.",404)
        return {"photo":pic[0]}
    if route == '/api/trace':
        room = data.get('room')
        check(room in ('hal','bibliotheek','kaart'), 'Onbekend lichtspoor.')
        traces = json.loads(me['traces'])
        if room not in traces:
            q("UPDATE players SET traces=? WHERE id=?", (json.dumps(traces+[room]),uid))
    elif route == '/api/guestbook':
        q("INSERT INTO notes(author,alias,body,at) VALUES(?,?,?,?)",(uid,me['alias'] or me['name'],string(data.get("body"),400),int(now*1000)))
    elif route == '/api/remove-note':
        check(q("DELETE FROM notes WHERE id=? AND (author=? OR ?)",(number(data.get('id')),uid,me['admin'])).rowcount,"Je kunt alleen eigen groeten verwijderen.",403)
    elif route == '/api/read':
        lid = number(data.get("id"))
        check(letters(q,uid,member,lid=lid), "Deze brief is niet beschikbaar.",404)
        q("INSERT OR IGNORE INTO receipts VALUES(?,?)", (lid,uid))
    elif route == '/api/chat':
        check(data.get('teamId',member)==member,'Je team is veranderd. Open je teamkamer opnieuw.',409)
        check(member, "Bevestig eerst je plek in een team.",403)
        q("INSERT INTO chat(teamId,alias,body,at) VALUES(?,?,?,?)",
          (member, me["alias"] or me["name"], string(data.get("body"),1000), int(now*1000)))
    elif route == '/api/profile':
        if "questions" in data:
            check(data["questions"]==questions(q), "De vragen zijn veranderd. Open je profiel opnieuw.",409)
        alias = string(data.get("alias"), 60)
        answers = data.get("answers")
        check(isinstance(answers,list) and len(answers)<=30)
        answers = [string(a,1000,False) for a in answers]
        photo = string(data.get("photo") or "", 750000, False)
        if photo:
            check(photo.startswith("data:image/jpeg;base64,"), "Kies een JPEG-foto.")
            raw = base64.b64decode(photo.split(",",1)[1], validate=True)
            check(raw.startswith(b'\xff\xd8\xff') and raw.endswith(b'\xff\xd9')
                  and b'Exif\x00\x00' not in raw, "Kies een JPEG-foto zonder locatiegegevens.")
        q("UPDATE players SET alias=?, photo=?, answers=? WHERE id=?", (alias,photo,json.dumps(answers),uid))
    elif route == '/api/team':
        members = data.get("members")
        check(isinstance(members,list) and len(members) in (1,2))
        ids = [number(i) for i in members]
        check(uid not in ids and len(set(ids))==len(ids), "Kies een andere speler.")
        check(set(ids) <= online.keys(), "Een teamlid is vertrokken. Kies iemand die nog online is.",409)
        if team:
            group = q("SELECT id,confirmed FROM players WHERE teamId=?", (team,)).fetchall()
            check(len(group)+len(ids)<=3 and any(r[0]==uid and r[1] for r in group),
                  "Bevestig eerst je plek of controleer of er nog ruimte is.",409)
            tid = team
        else:
            name = string(data.get("name"), 80)
            check(q("SELECT COUNT(*) FROM teams").fetchone()[0]<5,"Er zijn al vijf teams. Vraag de beheerder om een plek.",409)
            tid = q("INSERT INTO teams(name,organizerId) VALUES(?,?)", (name,uid)).lastrowid
            q("UPDATE players SET teamId=?,confirmed=1 WHERE id=?", (tid,uid))
        for pid in ids:
            changed = q("UPDATE players SET teamId=?,confirmed=0 WHERE id=? AND teamId IS NULL",
                        (tid,pid)).rowcount
            check(changed==1, "Deze speler is al bezet.",409)
    elif route in ('/api/confirm','/api/leave','/api/decline','/api/done'):
        check(team, "Je hebt nog geen team.")
        ready = q("SELECT SUM(confirmed) FROM players WHERE teamId=?", (team,)).fetchone()[0]==3
        if route == '/api/confirm':
            q("UPDATE players SET confirmed=1 WHERE id=?", (uid,))
            q("INSERT OR IGNORE INTO slots(team) SELECT teamId FROM players WHERE teamId=? AND confirmed=1 GROUP BY teamId HAVING COUNT(*)=3", (team,))
        elif route in ('/api/leave','/api/decline'):
            check(not ready and not (member and q("SELECT 1 FROM slots WHERE team=?",(team,)).fetchone()), "Dit team is al bevestigd.",409)
            check(route!='/api/decline' or not member, "Geen open uitnodiging.",409)
            if uid == q("SELECT organizerId FROM teams WHERE id=?", (team,)).fetchone()[0]:
                q("UPDATE players SET confirmed=0,teamId=NULL WHERE teamId=?", (team,))
                q("DELETE FROM teams WHERE id=?", (team,))
            else:
                q("UPDATE players SET confirmed=0,teamId=NULL WHERE id=?", (uid,))
        else:
            check(ready, "Wacht tot iedereen het team bevestigd heeft.")
            mid = number(data.get("id"))
            check(q("SELECT 1 FROM missions WHERE id=? AND at<=?",(mid,int(now*1000))).fetchone(),
                  "Deze missie is niet beschikbaar.",404)
            check(not q("SELECT 1 FROM finale WHERE mission=? AND repaired=0",(mid,)).fetchone(),"Herstel eerst samen de Noordster.",409)
            check(not q("SELECT 1 FROM done WHERE mission=? AND team=?", (mid,team)).fetchone(),"Een teamgenoot heeft deze missie al ingelijst.",409)
            photo = string(data.get("photo"),700000)
            check(photo.startswith("data:image/jpeg;base64,"))
            raw = base64.b64decode(photo.split(",",1)[1],validate=True)
            check(len(raw)>100 and raw.startswith(b'\xff\xd8\xff') and raw.endswith(b'\xff\xd9') and b'Exif' not in raw)
            caption = string(data.get("caption",""),75,False)
            q("INSERT INTO paintings VALUES(?,?,?,?,?)",(mid,team,photo,caption,int(now*1000)))
            q("INSERT INTO done VALUES(?,?)", (mid,team))
    else:
        check(me["admin"], "Alleen voor beheer.",403)
        if route == '/api/admin-team':
            return manage_teams(q,data)
        if route == '/api/admin':
            return dict(players=[dict(p) for p in q("SELECT id,name,alias,teamId FROM players")],
                        missions=missions(q,True), questions=questions(q),
                        letters=letters(q,uid,member,True), chat=chat(q,member,True))
        if route == '/api/questions':
            save_questions(q,data.get("questions"))
            return {"ok":True}
        if route == '/api/letter':
            return {"ok":True, "id":save_letter(q,data)}
        if route == '/api/add':
            check(q("SELECT COUNT(*) FROM players").fetchone()[0]<15, "Alle vijftien plekken zijn bezet.",409)
            code = new_code()
            q("INSERT INTO players(name,code) VALUES(?,?)",(string(data.get("name"),80),digest(code)))
            return {"code":code}
        if route == '/api/reset':
            pid = number(data.get("id"))
            code = new_code()
            check(q("UPDATE players SET code=? WHERE id=?", (digest(code),pid)).rowcount, "Onbekende speler.")
            q("DELETE FROM sessions WHERE player=?", (pid,))
            return {"code":code}
        if route == '/api/mission':
            values = (string(data.get("title"),150),string(data.get("body"),10000),number(data.get("at")))
            if data.get("id") is None:
                mid = q("INSERT INTO missions(title,body,at) VALUES(?,?,?)", values).lastrowid
            else:
                mid = number(data["id"])
                check(q("UPDATE missions SET title=?,body=?,at=? WHERE id=?",
                        (*values,number(data["id"]))).rowcount,"Onbekende missie.")
            if data.get("finale") is True and not q("SELECT 1 FROM finale WHERE mission=?",(mid,)).fetchone():
                check(not q("SELECT 1 FROM done WHERE mission=?",(mid,)).fetchone(),"Deze missie is al gespeeld.",409)
                q("INSERT INTO finale(mission,seal) VALUES(?,?)",(mid,str(100000000+secrets.randbelow(900000000))))
            if "rewards" in data:
                prizes = data["rewards"]
                check(isinstance(prizes,list) and len(prizes)==5)
                q("DELETE FROM prizes WHERE mission=?", (mid,))
                for slot,raw in enumerate(prizes,1):
                    body = string(raw,2000,False)
                    if body:
                        q("INSERT INTO prizes VALUES(?,?,?)",(mid,slot,body))
        else:
            raise Problem("Onbekend verzoek.",404)
    return {"ok": True}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, status, content, mime, headers=None):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for key,value in (headers or {}).items():
            self.send_header(key,value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)

    def media(self, file):
        size = file.stat().st_size
        first, last = 0, size - 1
        headers = {"Accept-Ranges": "bytes"}
        request = self.headers.get("Range", "")
        if request.startswith("bytes="):
            try:
                a, b = request[6:].split("-", 1)
                if a:
                    first = int(a)
                    if b:
                        last = min(last, int(b))
                else:
                    first = max(0, size - int(b))
                if not 0 <= first <= last:
                    raise ValueError()
            except ValueError:
                return self.send(416,b"","text/plain",{"Content-Range":f"bytes */{size}"})
            headers["Content-Range"] = f"bytes {first}-{last}/{size}"
        with file.open("rb") as stream:
            stream.seek(first)
            data = stream.read(last-first+1)
        try:
            self.send(206 if "Content-Range" in headers else 200,data,
                      "audio/mp4" if file.suffix==".m4a" else "video/mp4",headers)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def request_data(self):
        if self.command != 'POST':
            return {}
        check(self.headers.get_content_type()=="application/json","Gebruik JSON.",415)
        size = int(self.headers.get("Content-Length",0))
        check(0<=size<=1000000, "Verklein de foto.",413)
        payload = json.loads(self.rfile.read(size) or b'{}')
        check(isinstance(payload,dict))
        return payload

    def handle_route(self):
        port = self.server.server_port
        host = self.headers.get("Host")
        check(host in (f"localhost:{port}",f"127.0.0.1:{port}"),"Onbekend adres.",403)
        check(self.headers.get("Origin") in (None,"http://"+host),"Onbekende herkomst.",403)
        route = unquote(urlsplit(self.path).path)
        if not route.startswith('/api/'):
            check(self.command!='POST',"Onbekend verzoek.",404)
            file = (APP / (route.lstrip('/') or 'index.html')).resolve()
            check(APP in file.parents and file.is_file() and not any(
                p.startswith('.') for p in file.relative_to(APP).parts),"Niet gevonden.",404)
            if file.suffix in (".mp4",".m4a"):
                return self.media(file)
            return self.send(200,file.read_bytes(),mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
        check((self.command=='POST') == (route not in ('/api/state','/api/admin')), "Verkeerde methode.",405)
        data = self.request_data()
        cookie = SimpleCookie(self.headers.get("Cookie",""))
        token = digest(cookie["session"].value if "session" in cookie else "")
        headers = {}
        with closing(sqlite3.connect(DB)) as db, db:
            db.row_factory = sqlite3.Row
            db.execute("BEGIN IMMEDIATE" if self.command=='POST' else "BEGIN")
            result = api(db, route, data, token, headers)
        self.send(200,json.dumps(result).encode(),"application/json",headers)

    def do_GET(self):
        try:
            return self.handle_route()
        except Problem as error:
            status, message = error.status, str(error)
        except (ValueError, RecursionError):
            status, message = 400, "Controleer je invoer."
        except (sqlite3.Error, OSError):
            status, message = 500, "Probeer het opnieuw."
        self.send(status,json.dumps({"error":message}).encode(),"application/json")

    do_POST = do_HEAD = do_GET


if __name__ == '__main__':
    import sys
    os.umask(0o077)
    port = int(sys.argv[1]) if len(sys.argv)>1 else 8000
    with ThreadingHTTPServer(('127.0.0.1',port), Handler) as server:
        init()
        server.serve_forever()
