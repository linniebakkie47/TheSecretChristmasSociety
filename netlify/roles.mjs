// The order preserves the original five role slots for previously revealed assignments.
const portions='Bedenk een klein hoofdgerecht om samen te delen. Er komt nog een ander klein hoofdgerecht, dus houd de hoeveelheid bescheiden. Kies een schuilnaam.'
const wrapping='Haal alle ingrediënten en spullen. Schrijf voor het andere team een recept met hoeveelheden, allergenen, stappen en bereidingstijd. Zij maken jullie bijdrage op locatie. De keuken en het servies zijn er al. Voeg een gebruiksaanwijzing toe met drie rollen en een grappige regel. Pak het recept, de instructies, de spullen en de houdbare ingrediënten samen in. Koop één grappig cadeau voor het ontvangende team en pak dat apart in. Zet op elk pakket alleen jullie eigen teamnaam. Bewaar gekoelde ingrediënten apart in de koelkast met jullie teamnaam en schrijf in het recept waar ze liggen. Maak voor de inpakmissie thuis een foto van de pakjes onder jullie eigen kerstboom. Neem op Tweede Kerstdag alles mee naar de gezamenlijke boom.'
function role(title,menu,job,instructions,tasks){
 const main=menu==='klein hoofdgerecht'
 const request=main?portions:'Jullie menubijdrage voor 15 personen is '+menu+'. Een ander team bereidt dit op locatie. Bedenk een schuilnaam en vermeld ingrediënten en allergenen.'
 return {title,menu,body:[request,job,'In de gebruiksaanwijzing\n'+instructions,wrapping].join('\n\n'),
 checks:['Schuilnaam en hoeveelheid afgestemd · '+menu,'Dieetwensen nagevraagd en allergenenkaart gemaakt','Ingrediënten en spullen geregeld',...tasks,'Recept en gebruiksaanwijzing toegevoegd','Eén grappig teamcadeau gekocht en apart ingepakt','Alle pakketten voorzien van onze teamnaam','Mee op 26 december · alle pakjes, cadeau en teamattributen','Mee · recept, allergenenkaart en instructies','Mee · alle ingrediënten, ook uit de koelkast']}
}
export const roles=[
 role('The Secret Welcome · Ontvangst & borrel','borrelhapjes',
 'Bedenk borrelhapjes voor 15 personen. Maak 15 grappige welkomstkaartjes, bedenk een openingsspeech van precies 15 seconden en pak een ceremoniële hoed, een bel in.',
 'Laat de ontvangers iedereen officieel verwelkomen, de kaartjes uitdelen en de borrel serveren. De drager van de hoed heeft een zéér belangrijke functie. Wat die is? Dat mag niemand weten.',
 ['Borrelhapjes voor 15 geregeld','Kaartjes en speech gemaakt','Hoed en bel ingepakt']),
 role('The Underground Bar · Dranklaboratorium','een alcoholvrije kerstcocktail',
 'Bedenk een feestelijke alcoholvrije welkomstcocktail voor 15 personen. Geef het elixer een geheime naam. Regel ingrediënten, versiering en een recept met hoeveelheden.',
 'Laat de ontvangers het elixer mengen en uitschenken. Ze moeten drie ongeloofwaardige krachten verzinnen die je van dit drankje krijgt en de drank met een bloedserieus gezicht aanprijzen.',
 ['Recept voor 15 getest','Ingrediënten en garnering geregeld','Drankjes en versiering ingepakt']),
 role('The Secret Feast · Klein hoofdgerecht & menukaart','klein hoofdgerecht',
 'Open Menu & muziek. Daar vind je de ingezonden schuilnamen, ingrediënten en allergenen van de vijf bijdragen, inclusief de cocktail. Ontwerp 15 menukaarten, 5 menubordjes en stembriefjes. Pak ook pennen en een koksmuts in.',
 'Laat de ontvangers iedere bijdrage als sterrenchefs presenteren. Laat iedereen stemmen op de geheimzinnigste naam, de mooiste presentatie en de grootste verrassing. Maak de winnaars bekend.',
 ['Vijf menubijdragen ontvangen','Menu’s en menubordjes gemaakt','Stembriefjes, pennen en koksmuts ingepakt']),
 role('The Golden Table · Kerstdecoratie & klein hoofdgerecht','klein hoofdgerecht',
 'Ontwerp de aankleding van ruimte en tafel voor 15 personen. Pak kerstgroen, lampjes op batterijen, ornamenten, servetten, naamkaartjes, lint en plakband in. Maak een geheime werktekening.',
 'Laat de ontvangers in 20 minuten een kerstzaal tevoorschijn toveren. Teken een ereplek voor de Noordster en laat één versiering op een volkomen onverwachte plaats belanden.',
 ['Tafelaankleding voor 15 afgestemd','Werktekening met ereplek gemaakt','Lichtjes getest en decoratie ingepakt']),
 role('The Grand Finale · Muziek & dessert','een dessert',
 'Bedenk een dessert voor 15 personen. Verzamel via Menu & muziek drie nummers van ieder team, inclusief je eigen team. Maak een playlist van 15 nummers, een korte muziekquiz en een aparte verzegelde envelop met het slotnummer. Regel een speaker en een grappige microfoon.',
 'Laat de ontvangers Radio Noordpool presenteren, de quiz spelen en het dessert feestelijk aankondigen. Het slotnummer mag pas klinken wanneer de Noordster weer straalt.',
 ['Ingrediënten voor het dessert geregeld','Playlist met 15 nummers en quiz gemaakt','Speaker getest, microfoon en verzegeld slotnummer ingepakt'])
]
