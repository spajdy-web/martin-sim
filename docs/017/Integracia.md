# Martin SIM 0.10.017 · Historické vozidlá a poškodenie

## Ako začať

Otvor samostatné HTML v prehliadači s WebGL 2 a spusteným JavaScriptom. V menu pod výberom vozidla stlač **Testovací režim · historické vozy**. V zozname Vozidlo vyber model. Nastav lakovanie, čas a voľnú jazdu alebo linku so smerom. Voľba **Bez ľudí** vypne nástup aj čakajúce postavy. Test sa končí návratom do menu.

Q zapne batérie, ďalšie Q naštartuje. Počkaj na tlak, uvoľni ručnú brzdu cez Ctrl + R a staničnú medzerníkom. R volí jazdu vpred, E neutrál a W spiatočku. Použi šípku hore s Q na pridanie plynu a šípku dole s Q na brzdenie. N ovláda predné dvere, M ostatné. Ikarusy pri vypnutom asistentovi radia klávesmi [ a ] podľa fyzickej polohy na US klávesnici alebo cez Test → Stupeň −/+. Spojka sa pri preradení ovláda automaticky.

**Test** vpravo hore otvára diagnostiku. Dvere skúšaj v pokoji, salón so zapnutými batériami. Tabule dočasne zobrazia vzorku linky 10. Opätovným stlačením sa vrátia k údajom jazdy. LOD 0 je určený pre hráča. Zjednodušené LOD skúšaj vo vonkajšom pohľade. Testovacie vozy sa nedajú kúpiť, hra ich nepridáva do AI ani kampane. Depotný dekoratívny autobus z verzie 016 ostal zachovaný. Počas testu používa hra pracovnú kópiu kariéry, blokuje jej zápis a po návrate obnoví pôvodnú. Nastavenia grafiky sú spoločné.

## Zdroj a modely

Z koreňa spusti `python3 build.py Martin_SIM_0.10.017.html`. HTML obsahuje generátory aj dáta. GLB slúžia na ďalšiu prácu mimo hry. Pre ich obnovu nainštaluj závislosť @napi-rs/canvas podľa package.json a v historical/ik a historical/sm spusti `node export.mjs`, potom `node tests/validate.mjs`. Pre Ikarus je k dispozícii aj `node tests/clearance.mjs`. Export kontrolných póz pre Blender pripraví `node damage.mjs` v historical/ik. Napríklad `blender -b -P tests/render.py -- stage3 mirror`.

Vstupy sú Karosa_SM11_v3_Source.zip a Ikarus_280_Source.zip. Spoločný adaptér src/heritage.mjs používa priamo schválené generátory historical/*/model.js. Pri prvom použití vytvorí vybranú úroveň detailov, ďalšie sú na vyžiadanie. V lokálnom priestore pôvodných zdrojov je dopredu +Z, doľava +X. V hre je dopredu −Z, doprava +X. Po otočení o π je počiatok na hnacej náprave. Ikarus má čap 1,99 m za ňou a zadnú nápravu 4,21 m za čapom. Kontaktné obdĺžniky oboch článkov určuje busSections. Pohyb čapu sa premieta kolmo na natočenie zadných kolies, ktoré zohľadňuje −0,45 násobok relatívneho uhla podľa zdrojového modelu. Znamienko posunu sa pri cúvaní obráti. Kĺb má hranicu ±35° a mech používa pôvodnú deformáciu vrátane otočnej podlahy a rozdielu sklonov do ±4°. Ide o kinematický model bez dynamiky pneumatík.

| ID | Dvere v zdroji | Pohon v hre | Prázdna hmotnosť | Výkon |
|---|---|---|---|---|
| sm11 | 1, 2, 3 s 3/4/4 krídlami | 2-stupňový automat | 8 720 kg | 132,4 kW |
| ik08 | 1, 2, 3, 4 | 6-stupňový manuál | 12 500 kg | 141 kW |
| ik10 | 1, 3 | 6-stupňový manuál | 13 000 kg | 141 kW |

Hmotnosti a výkony vychádzajú z typových údajov imhd.sk pre [Ikarus](https://imhd.sk/mt/popis-typu-vozidla/334/Ikarus-280) a [ŠM 11](https://imhd.sk/mt/popis-typu-vozidla/1048/Karosa-ŠM-11). Oba Ikarusy používajú slabšiu motorovú konfiguráciu. Prevodové pomery, prevod nápravy, krivka meniča, zaradenie konkrétneho motora, moment ŠM, kapacita, brzdenie a plnenie vzduchu sú herné aproximácie. Hmotnosť pasažiera je 75 kg. Budíky používajú herné veličiny a rozsahy, kontrolky sú čiastočne aproximované. Zvuky ostávajú zo simulátora.

## Tabule

PaperFront a PaperSide sú samostatné jednostranné plochy za sklom, bez emisnej zložky. Canvas má žltý podklad, čierne pätkové písmo a obmedzenie šírky. Kľúč zahŕňa číslo, cieľ, začiatočnú a strednú zastávku aj ID trasy. Pri rovnakom kľúči sa textúra neprekresľuje. Pri prejazde, v depe a voľnej jazde sú skryté. V GLB sú statické príklady, v Ikaruse iba pri LOD 0 a 1. Zdrojové digitálne texty Karosy sú odstránené, horné konštrukčné lemovanie ostáva. Umiestnenie a presný rez písma sú rekonštrukcia podľa zadania.

## Poškodenie

Stav s.damage je záznam podľa strany −1 alebo +1, s ID, level, wear, attached, functional, repair, turn, bend, tilt, poslednou časťou a rýchlosťou kontaktu. V kariére sa stav prenáša cez normalizeVehicleCare. Bezplatná oprava vo vozovni vyžaduje stojaci zaistený voz, vypnutý motor a zavreté dvere. V teste použi Opraviť obe. Narovnať odstráni ľahké vychýlenie, pri vyššom stupni zostáva ohyb či rozbitie.

rig17 zostavuje uchytenie, segmentované rameno s dvoma osami, teleso a sklo. physical17 testuje dráhu stredov lokálnych zón s polomermi voči stĺpom, stromom, hranám budov a obdĺžnikom dopravy. Pri rotácii autobusu sa využíva rozdiel transformácií za časový krok. Odpočíta sa pohyb druhého vozidla. Pri šikmom zásahu klesne normálová zložka. Intenzitu mení aj materiál a zasiahnutá časť. Stav touching a časový odstup bránia opakovaniu. Vzdialené a výškovo oddelené prekážky majú zjednodušený filter. Kolízie sú pôdorysné aproximácie vrátane áut, výška strechy konkrétneho auta sa nemeria.

Pre zásah telesa nastav smer 0° a po každej skúške oprav obe zrkadlá. Príklady 0, 7, 18, 32 a 58 km/h zodpovedajú stupňom 0 až 4. Opakované samostatné kontakty poškodenie sčítavajú. Uhol kamery vychádza z polohy skla a relatívneho natočenia oproti bežnému smeru pohľadu. Rozbité sklo používa textúru s prasklinami. Odtrhnutie vypne príslušný obraz a klon na 2,8 s simuluje pád a odraz. Zostáva uchytenie. Fyzika úlomku používa približný terén pod autobusom. Kvalita a interval zrkadiel zostali na pôvodných hodnotách 148 × 292 a 115 ms striedavo, v zníženom režime 96 × 192 a 230 ms. Nastavenia môže hráč vypnúť.

Nové diely možno pridať cez záznam stavu, geometriu zón, reakciu na kontakt a opravu. V tejto fáze sú aktívne len spätné zrkadlá hráča. Samostatná deformácia panelov, skiel karosérie a poškodzovanie AI nie sú súčasťou verzie.
