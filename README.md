# The Secret Christmas Society

Dubbelklik op start.command en open http://127.0.0.1:8000/ op de Mac. Python 3.9 of nieuwer volstaat. Stop met Ctrl+C in de serverterminal. De server luistert alleen op deze Mac. Er is geen externe toegang.

1. Open beheer-code.txt lokaal. Log in als Linda en kies ☰ → Beheer of open het bureau in de geheime werkkamer. Linda telt als speler 1 van 15.
2. Voeg de andere spelers toe. Bewaar iedere uitnodiging direct. Bij verlies maakt Nieuwe code de oude code ongeldig. Kopiëren verstuurt niets. Delen opent op ondersteunde apparaten het deelmenu.
3. Kies Terug naar spel, vul je profiel in en bewaar het. Test andere spelers door uit te loggen en hun eigen code te gebruiken. Gebruik voor gelijktijdige sessies aparte browserprofielen.
4. Tik in de salon op een online portret en verstuur één uitnodiging. Kies daarna een tweede speler. Alle drie moeten akkoord zijn. Bij afwijzing is iedereen weer vrij. Een compleet team blijft vast.
5. Voeg onder Beheer → Missieprogramma een opdracht en tijdstip toe. Gebruik de lokale tijd van je Mac. Een teamlid kan namens het trio afronden. Vernieuw het beheer voor de actuele tussenstand.

Let op bij oefenen. Gebruik Probeer de oefenkamer voor fictieve spelers die automatisch reageren. Er is geen verwijderknop voor spelers in het echte spel. Gebruik voor uitgebreide tests de geïsoleerde proef via `python3 tests/game.py`. Controleer de draaiende app via `python3 tests/preview.py`. De map private/ bevat spelgegevens, waaronder foto's. Houd deze map, beheer-code.txt en SCHOOLBUS.md privé.

[Stijlgids](http://127.0.0.1:8000/huisstijl.html) · [Huisstijlregels](design/HUISSTIJL.md) · [Backlog](docs/backlog.md)


## Rondkijken

Na het inloggen sta je in de ontvangsthal. Veeg horizontaal of gebruik de pijlen. Tik op de gouden lichtjes om de brief te openen, door een deur te gaan of een voorwerp te onderzoeken. Kamers toont de beschikbare bestemmingen. De muzieknoot schakelt korte geluidseffecten in en uit.

In de salon kun je online portretten kiezen. Open het gastenboek voor het teamoverzicht, de lijst met offline namen en uitnodigingen. Het missieboek in de bibliotheek toont vrijgegeven opdrachten voor bevestigde trio’s. De kaartenkamer bevat een telescoop en een fictieve kaart.

De sterrenjacht is een extra individuele zoektocht. De drie sterren blijven per speler in deze browser opgeslagen. De oefenkamer begint steeds opnieuw en gebruikt geen echte spelers. Kies ☰ → Probeer de oefenkamer of gebruik de knop onder het inlogformulier. Via ☰ → Oefenkamer sluiten keer je terug.

## Film, muziek en post

Op het inlogscherm staat de verticale introfilm van één minuut. Bij de eerste aanmelding met een code opent de film automatisch per speler en browser. Na afloop of sluiten kun je hem opnieuw openen via het menu of Post. Tik op de muzieknoot voor de doorlopende kerstmuziek. Tijdens de film en bij een verborgen tabblad pauzeert de achtergrondmuziek.

De beheerder maakt de eerste persoonlijke code onder Beheer → Spelers en codes. Kopieer de uitnodiging of kies Delen op ondersteunde apparaten. De ontvanger kan de lokale app alleen gebruiken op deze Mac.

Post toont de brief, de actuele teamuitnodiging of teamstatus, en na teambevestiging de vrijgegeven missies. Een gouden stip markeert wijzigingen sinds het laatste bezoek in deze browser. De app controleert gewoonlijk elke vier seconden bij een actief spelvenster. Sluit een open dialoog om updates te zien. In Beheer kun je brieven inplannen voor iedereen, een compleet team of een speler. Open in de hal de brievenbus en tik op het lakzegel. Het kerstbelletje volgt de muziekknop. Bezorging gebeurt in de app, zonder push of WhatsApp.

Via Kamers vind je na bevestiging je eigen teamkamer. Tik op de tafel om te schrijven. Teamleden en de beheerder kunnen het gesprek lezen. De lokale database bewaart brieven, leesstatus en gesprekken. In de oefenkamer verdwijnen wijzigingen na afsluiten.

Via Beheer → Kerstvragen wijzig je de drie vragen. Een wijziging wist na bevestiging de antwoorden op de betreffende vraag. Via Missieprogramma bekijk en plan je zes voorbeelden. Bewaar één formulier tegelijk.

## Projectindeling

- `app/` bevat de mobiele interface, de zeven panorama’s, afbeeldingen, introfilm en muziek.
- `server.py` verzorgt sessies, uitnodigingen, het programma en opslag met SQLite.
- `docs/` bevat ontwerp, backlog, eisen en testplan.
- `design/` bevat de huisstijl, bronmateriaal en filmproductiebestanden.
- `tests/` bevat de lokale controles.

De Python-server gebruikt de standaardbibliotheek. Op een nieuwe computer maakt de eerste start de lokale database en de eerste beheercode aan. De productie van de film hoeft niet opnieuw te worden uitgevoerd. De scripts in design/film zijn werkbestanden van de montage op macOS en gebruiken tijdelijke bronbestanden.

## Hosting

Deze versie draait op één Mac. Een statische publicatie van app/ levert geen werkende spelserver op. Voor een online versie zijn een gehoste API, blijvende opslag en een veilige HTTPS-configuratie nodig. Publiceer nooit de volledige projectmap als website.

## Vertelling

De introfilm gebruikt de Nederlandse opname van Bram. De bronopname blijft buiten Git. De film bevat het vertrek om 11.00 uur op tweede kerstdag.
