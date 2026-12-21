// The order preserves the original five role slots for previously revealed assignments.
const portions='Maak samen één klein hoofdgerecht in de stijl van het geheime kerstgenootschap. Een tweede team maakt ook een klein hoofdgerecht. Neem 15 proefporties mee van slechts 2 à 3 happen per persoon. Geef het gerecht een schuilnaam. Stem dieetwensen vooraf af en zet ingrediënten en allergenen op een kaartje. Neem het gerecht serveerklaar mee.'
const wrapping='Koop samen één klein, grappig cadeau voor het ontvangende team, passend bij jullie taak. Schrijf zelf een gebruiksaanwijzing met de inhoud, drie rollen, alle stappen, een tijdslimiet, een gekke regel en een duidelijke finish. Pak de benodigdheden en instructies in. Pak het cadeau apart in en zet op elk pakket alleen jullie eigen teamnaam. Leg alles op locatie onder de boom. Bewaar eten en dranken apart en houd bederfelijke producten gekoeld. Zet in de instructies waar alles staat.'
function role(title,menu,job,instructions,tasks){
 const main=menu==='klein hoofdgerecht'
 const request=main?portions:'Jullie menubijdrage voor 15 personen is '+menu+'. Jullie hoeven geen hoofdgerecht mee te nemen. Bedenk een schuilnaam en vermeld ingrediënten en allergenen.'
 return {title,menu,body:[request,job,'In de gebruiksaanwijzing\n'+instructions,wrapping].join('\n\n'),
 checks:['Schuilnaam en hoeveelheid voor 15 afgestemd · '+menu,'Dieetwensen nagevraagd en allergenenkaart gemaakt','Boodschappen en vervoer verdeeld',...tasks,'Gebruiksaanwijzing geschreven','Eén grappig teamcadeau gekocht en apart ingepakt','Alle pakketten voorzien van onze teamnaam']}
}
export const roles=[
 role('The Secret Welcome · Ontvangst & borrel','borrelhapjes',
 'Verzorg de borrelhapjes voor 15 personen. Maak 15 grappige welkomstkaartjes, bedenk een openingsspeech van precies 15 seconden en pak een ceremoniële hoed, een bel en een serveerschaal in.',
 'Laat de ontvangers iedereen officieel verwelkomen, de kaartjes uitdelen en de borrel serveren. De drager van de hoed heeft een zéér belangrijke functie. Wat die is? Dat mag niemand weten.',
 ['Borrelhapjes voor 15 geregeld','Kaartjes en speech gemaakt','Hoed, bel en schaal ingepakt']),
 role('The Underground Bar · Dranklaboratorium','een alcoholvrije kerstcocktail',
 'Bedenk een feestelijke alcoholvrije welkomstcocktail voor 15 personen. Geef het elixer een geheime naam. Regel ingrediënten, 15 glazen, versiering, maatbeker, kan en een recept met hoeveelheden.',
 'Laat de ontvangers het elixer mengen en uitschenken. Ze moeten drie ongeloofwaardige krachten verzinnen die je van dit drankje krijgt en de drank met een bloedserieus gezicht aanprijzen.',
 ['Recept voor 15 getest','Ingrediënten en garnering geregeld','Glazen, kan en maatbeker ingepakt']),
 role('The Secret Feast · Klein hoofdgerecht & menukaart','klein hoofdgerecht',
 'Open Menu & muziek. Daar vind je de ingezonden schuilnamen, ingrediënten en allergenen van de vijf bijdragen, inclusief de cocktail. Ontwerp 15 menukaarten, 5 menubordjes en stembriefjes. Pak ook pennen en een koksmuts in.',
 'Laat de ontvangers iedere bijdrage als sterrenchefs presenteren. Laat iedereen stemmen op de geheimzinnigste naam, de mooiste presentatie en de grootste verrassing. Maak de winnaars bekend.',
 ['Vijf menubijdragen ontvangen','Menu’s en menubordjes gemaakt','Stembriefjes, pennen en koksmuts ingepakt']),
 role('The Golden Table · Kerstdecoratie & klein hoofdgerecht','klein hoofdgerecht',
 'Ontwerp de aankleding van ruimte en tafel voor 15 personen. Regel wie het servies meeneemt. Pak kerstgroen, lampjes op batterijen, ornamenten, servetten, naamkaartjes, lint en plakband in. Maak een geheime werktekening.',
 'Laat de ontvangers in 20 minuten een kerstzaal tevoorschijn toveren. Teken een ereplek voor de Noordster en laat één versiering op een volkomen onverwachte plaats belanden.',
 ['Servies en tafel voor 15 afgestemd','Werktekening met ereplek gemaakt','Lichtjes getest en decoratie ingepakt']),
 role('The Grand Finale · Muziek & dessert','een dessert',
 'Maak een dessert voor 15 personen en regel schaaltjes en lepels. Verzamel via Menu & muziek drie nummers van ieder team, inclusief je eigen team. Maak een playlist van 15 nummers, een korte muziekquiz en een aparte verzegelde envelop met het slotnummer. Regel een speaker en een grappige microfoon.',
 'Laat de ontvangers Radio Noordpool presenteren, de quiz spelen en het dessert feestelijk aankondigen. Het slotnummer mag pas klinken wanneer de Noordster weer straalt.',
 ['Dessert voor 15 en servies geregeld','Playlist met 15 nummers en quiz gemaakt','Speaker getest, microfoon en verzegeld slotnummer ingepakt'])
]
