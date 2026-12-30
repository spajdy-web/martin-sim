# MARTIN SIM 0.10.010 — Plynulosť jazdy a streamovanie

Samostatný offline HTML pre prehliadač; zdrojový ZIP je modulárny, pripravený na budúce repo.

## Verzia 0.10.010 — Performance overhaul

- Delené generovanie 240 m sektorov (časový rozpočet, prioritná vozovka, smer a predvídanie trasy, rezervný prstenec). Výmena detailu ponecháva starý sektor viditeľný do dokončenia. Pri výmene kvality sa nepremiestňuje voz.
- Vegetácia je samostatná: 60 m bloky, spoločný textúrový atlas, najviac dva draw calls na blok. LOD 0 má jednoduchý kmeň a tri prekrížené textúrované plochy, LOD 1 dve a lacnejší kmeň, LOD 2 jednu plochu a preriedený porast. Redukcia náhodných stromov a kríkov; mapované stromy ostávajú. Ochrana tratí a vody zachovaná.
- Priestorový index ciest 32 m; presná projekcia trasy s 64 m indexom a úplným prehľadaním pri nejednoznačnosti. Fyzika a kolízie pri hráčovi ostali aktívne; kontrola zahŕňa celý kĺbový autobus.
- Autá: krátke plánovanie úsekov do 135 m, menej zbytočného brzdenia, rýchlosť závisí od limitu, štýlu a prekážok. Felícia bez vynútenia, detail len približne do 30 m. AI MHD: skorší detail 180 m, predpríprava do 240 m, maximálne jeden nový model za snímku, zlúčené statické nepriehľadné diely UrbanWayu. Neaktívne LOD vozidiel odpojené zo scény a opäť používané.
- Palubné budíky aktualizované pri zmene hodnoty, PC iba pri zmene obsahu. Menšia textúra digitálnej palubovky, bez generovania mipmap pri každom redrawe. Časová odchýlka: predčasne červená, 0–120 s zelená, nad 120 s žltá.
- Dynamické svetlá majú stabilný počet aktívnych zdrojov pri prepínaní svetiel; vypnutie cez F4. Zrkadlá: normálne nastavenie nezmenené, znížené a vypnuté ostávajú.
- F4 diagnostika: FPS, p95 a maximum snímky v ms, volania, trojuholníky, geometrie, textúry, front sektorov, vegetačné bloky a orientačný CPU čas subsystémov. Prepínače premávky len vo voľnej jazde; ostatné vizuálne prepínače nemajú meniť fyziku. Časy renderu sú CPU, nie GPU.
- Test: 6000 volaní pre body linky 10 na tomto prostredí (Node, nie GPU): výška vozovky 366.2 → 39.3 ms, najbližšia cesta 363.3 → 138.1 ms, projekcia 103.3 → 7.7 ms. Maximálne odchýlky výšky, projekcie a vzdialenosti v 2000 bodoch: 0. Výsledky závisia od hardvéru.
- Nie je tu nový herný obsah ani Web Worker. Jednotlivé ťažké geometrické operácie a GPU upload môžu prekročiť časový rozpočet, test na fyzickom iPade/Windows PC zostáva potrebný. Zdrojový test `tools/test_110.mjs`, porovnanie s predchádzajúcim zdrojom `tools/bench_110.mjs` (vyžaduje súrodenecký adresár 0.10.009).

## Verzia 0.10.009
- 22 mapovaných priemyselných polygónov z OSM. Osem typov budov podľa pôdorysu a dostupných značiek (tehlová fabrika, plechová hala, betónová hala, hangár, dielňa, logistika, administratíva, technológia). 30 procedurálnych druhov dvorových objektov. Poloha a variácie sa odvodzujú od seedu jazdnej relácie; nemenia sa pri návrate do sektora. Kontroly proti vozovkám, chodníkom, budovám, vode, trati a zastávkam. Ide o zjednodušené typové modely, nie ručné kópie jednotlivých závodov.
- AI Felícia je opäť jeden z náhodných typov, bez vynúteného výskytu pri hráčovi; detailný model do 50 m (+ hysteréza). AI autobusy kvalitný model do 150 m, ďalšie LOD do 300/450/700 m, s hysterézou. Železničné detaily tiež podľa vzdialenosti. Sektory budov sa dávkujú postupne, s preferenciou v smere jazdy a blízkym okolím; vzdialené budovy sú sivé jednoduché objemy, zredukovaná vegetácia. Profily Výkon / Vyvážená / Detailná, samostatný dosah. F4 diagnostika FPS, frame time, geometrie a volania renderera (vrátane zrkadiel). Predné dynamické svetlá využívajú jeden kužeľ namiesto dvoch.
- Zrkadlá: Normálne s pôvodnou frekvenciou 115 ms na jeden striedaný pohľad; Znížené s menším render targetom a 230 ms na pohľad; Vypnuté. Vo fallback Canvas režime pôvodná normálna frekvencia 320 ms; znížená 640 ms.
- Martintek: po vyhodnotení jazdy alebo cez pauzu. Výkony z konečnej či všetky varianty, kvalifikácia, zácvik a samostatná jazda, služobný prejazd na začiatok ďalšieho spoja alebo do vozovne. Žiadny reset vozidla, motora, paliva, vzduchu, stavu, polohy, AI premávky ani hodín. Výsledok a odmena patriaci ukončenej jazde sa zapíšu iba raz; pri prerušení rozjazdeného spoja sa vyžaduje potvrdenie a neudelia sa kvalifikácia ani odmena. Voľný sandbox umožňuje test liniek bez kariérnych odmien.
- Testy: simulation, career09, 108 (geometria a navigácia), 109 (priemyselné typy, dvorové objekty, stabilita seedu, finite geometry, LOD a zachovanie stavu medzi výkonmi). Test UI v simulovanom DOM/Canvas overil štart, menu pauzy, 51 možností Martinteku, spojitý stav a nastavenie zrkadiel. Skutočný WebGL prehliadač nebol dostupný; na konkrétnom iPade/Windows nemožno bez merania garantovať FPS. Mapové typy a prejazdy zostávajú aproximáciou.

## Staršie verzie

Samostatný offline HTML pre prehliadač. Žiadny hosting, internet ani externé API pri hraní. Zdroj je modulárny; výsledný jeden HTML je distribučný build.

## Verzia 0.10.008
- Opravený prázdny navigačný graf: 42 796 uzlov, rešpektovanie smeru cesty, projekcia štartu a cieľa na reálne hrany a prejazd cez vstup do dočasnej vozovne Podháj. Trasa vedie až na plochu servisu. Overené z 31 východiskových miest a spätný skúšobný prejazd do DPMM.
- Opravený výber fyzického povrchu vozovky: zohľadňuje šírku jazdnej plochy, výšku, skutočné napojenia a rozdielnu úroveň mostov. Plynulé nájazdy na hlavnú komunikáciu; odstránenie skokov výšky pri prechode z jedného segmentu geometrie na druhý. Pohyb karosérie je vyhladený nezávisle od kontaktu kolies.
- Terén nadväzuje na vozovku cez mierny trávnatý okraj a spojité prechody. Odstránené generické zvislé bloky pod bežnými cestami. Piliere a nosný priečny profil skutočných mostov zostali. Výška parkoviska vozovne sa viaže na vstupnú komunikáciu. Značky, zastávky a objekty naďalej používajú miestnu výšku.
- Regresia: `node tools/test_108.mjs`: 67 666 odberov výšky na Kollárovej bez skoku nad 11 cm na 20 cm dráhy; 4 755 kontrol terénu bez prenikania do vozovky; zhodné okraje testovaných dlaždíc. Existujúce testy jazdy a kariéry ostali funkčné. Pred jazdou po ďalších úsekoch treba preveriť prípadné lokálne odchýlky; nejde o geodeticky presný model. Skutočná jazda v iPad/Windows prehliadači neoverená.

## Verzia 0.10.007
- Odstránená chyba šírenia absolútnej výšky nadjazdu na vzdialené bežné cesty. Korekcia výšky je relatívna k miestnemu terénu, s obmedzenou vzdialenosťou. Spoločná výška spojov, plynulé nájazdy a tvarovanie terénu podľa zjednotenej vozovky namiesto prekrývajúcich sa nezávislých násypov. Košúty: spoločný koridor; Bystrička, Lázky: rovná betónová obslužná plocha a vyrovnané napojenia; Vrútky žel. stanica: cielene širší prístup a oblúk. Lokálna geografia, výšky a šírky sú herné aproximácie, nie zameranie. Terén v komplikovaných miestach môže ešte vyžadovať ručné korekcie.
- SOR NSG 12: vo voľnej jazde a pri prvom použití v novej kariére 30 % paliva (49,5 kg) a technického stavu. Aktuálne uložené vozidlá sa neprepíšu; oprava sa zachová pri ďalšom použití v kariére. Check Engine, vyšší únik vzduchu, zhoršená dynamika a príležitostné nedovretie dverí; opakovaný príkaz ich uzavrie a technická údržba odstráni generovanie poruchy. Herné pravdepodobnosti, nie technické údaje reálneho SOR.
- Cestujúci: váženie podľa destinácií, názvov a mapovaných POI (stanice, centrum, nemocnica, školy, nákupné zóny, kostoly). Pridelenie budúcich výstupných zastávok, kapacitný limit a konzistentný nástup/výstup. Dopyt nie je reálne meraná obsadenosť.
- Felicia: súvislejšie zakrivené diely, zapustené kryty svetiel, čierny prieduch, kruhový znak, presklenie, interiér a náhodné farby; vysoký aj nízky LOD. DMJ: 33,6/49,4 m herná dvoj-/trojčlánková jednotka, jedny dvojkrídlové dvere na každej strane článku, šikmé prepojenie pásov na boku, zvýšené biele čelo, zdieľané podvozky; obe LOD.
- Regresia: `node src/test.mjs`, `node tools/test_107.mjs`, `node tools/test_104.mjs`, `node tools/test_world08.mjs`, testy 3D kabín/dverí a nezávislé vizuálne kontroly. Reálne jazdy na iPade/Windows neoverené; predchádzajúce náhodné stmievanie sa touto verziou cielene neopravuje. Kľúč uloženia kampane je nezmenený.

## Verzia 0.10.006
- Zákaz výsadby v mapovaných vodných plochách a ochranné pásma línií vodných tokov a železníc vrátane rezervy pre koruny stromov. Platí pre mapovanú aj procedurálnu vegetáciu.
- Súvislé mosty využívajú spoločný absolútny výškový profil; nájazdy prechádzajú do terénu s obmedzeným sklonom, doplnené kliny medzi výškovými dielmi, betónové piliere mimo koľají, vody a spodných ciest a občasné fiktívne graffiti. Výšky a piliere sú odvodené, nie geodeticky zamerané.
- Felicia: oblejšie priečne profily karosérie, kapota, nárazníky a strecha, zachované sklá, interiér a farebné varianty vrátane blízkeho testovacieho spawn-u.
- DMJ: symetrické koncové články, samostatné pohyblivé podvozky (3 pri dvojčlánku, 4 pri trojčlánku), sivý spodok a strecha, biely vrch, červené dvere, boky a tenký horný pruh. Čelá majú červený pás pod oknom. Dve LOD.
- Voľná jazda: 26 volieb miest štartu vrátane vozovne, nezávisle od východiska vybratej linky.
- Testy: tools/test_106.mjs, tools/test_104.mjs, tools/test_world08.mjs a src/test.mjs. Reálny iPad/PC počas jazdy neoverený; náhodné stmievanie bez nového zásahu.
 
## Verzia 0.10.005
- Felicia: pridané detailné presklenie, interiér a testovací výskyt v blízkosti hráča.
- DMJ: vyššia kvalita geometrie, LOD; .006 ďalej upravuje kinematiku a náter.

## Verzia 0.10.004
- Mapa: vyhladenie výškového profilu ciest, jednotná výška vozovky, značenia a chodníkov vrátane nájazdov, obmedzený priečny sklon. Lokálne zníženie terénu pod cestou a prepojené násypy. Zaoblenie rohov v 8 241 cestných spojoch. Model terénu a polomery sú stále približné.
- Zastávky: hodnotenie podľa polohy predných dverí voči obrubníku, väčšia tolerancia, zachovanie fyzickej polohy označníka a nástupišťa. Samostatná približná betónová plocha obratiska Bystrička, Lázky; možno ju celú obslúžiť bez presného trafenia bodu. Odtoky, kúpalisko a ostatné označníky sú osadené podľa výšky vozovky; tabule sú pred tyčou. Pri blízkej zastávke vychádza vzdialenosť na Martinteku z fyzického miesta obsluhy.
- Všetkých 50 odvodených semaforových prístupov má pozíciu mimo vozovky; opravené prekrývajúce sa identické budovy a pridaná typová geometria kostola Košúty na mapovanom pôdoryse. Signálny program a vzhľad kostola sú zjednodušené.
- Felicia: vlastné modely detailného a vzdialeného LOD, rázvor 2,45 m, karoséria približne 3,883 m, delené okná, svetlá, kolesá a náhodná farba. Dve z 12 miest aktívnej cestnej AI využívajú túto siluetu.
- AI autobusy: 35:10 UrbanWay/SOR; detailné vonkajšie modely pri priblížení, ľahšie modely na diaľku. Zachovaný odstup vozidiel a odstraňovanie na konci trasy. MAN zatiaľ nemá vlastný model.
- Železničná AI: dvoj- a trojdielna DMJ inšpirovaná dodaným výkresom, dve úrovne detailu, jazda po dvoch súvislých trasách z existujúcej siete koľají (~15,6 a ~10,0 km), približné zastavenia, obraty a 13 synchronizovaných priecestí. Ostatné priecestia, kde vlak v tejto verzii nepremáva, zostávajú otvorené. Nejde o reálny grafikón ani o plnohodnotnú vlakovú fyziku.
- Oddelená trvalá scéna kabíny a izolované renderovacie priechody; náhodné stmavnutie sa nepodarilo reprodukovať. V prípade problému na iPade treba ešte reálny prehliadačový test. Canvas fallback zostáva zjednodušený.
- Kontroly: 924 ideálnych fyzických polôh predných dverí pri zastávkach úspešných. Pri 10 z nich sa ideálny bod trasy nezhoduje s fyzickou zastávkou (Vrútky, Švermova; Priekopa, Nová Neografia; Dolné Záturčie, sídlisko); treba zastaviť pri označníku. Vizuálny audit geometrie Felicie a DMJ nezávislým rendererom. Príkazy: `node tools/test_104.mjs`, `node src/test.mjs`; reálne jazdy na PC/iPade zatiaľ neoverené.
- Palubné dosky, ovládanie, kampaň, ekonomika a uložený postup zostávajú z 0.10.003. Distribúcia naďalej jeden offline HTML a samostatný zdrojový ZIP.

## Verzia 0.10.003
- UrbanWay: nová dutá karoséria zo súvislých pevných dielov, priehľadné okná, interiér, sedadlá, madlá, obloženie a strešné kryty. Dvere majú oddelené krídla. SOR aj UrbanWay kombinujú pohyb a rotáciu krídel dovnútra.
- Samostatná naklopená kabína UrbanWay, analogové budíky, dve tlačidlá batérie/motor, radenie D N R v rade, DEV, H, dve skupiny dverí, bzučiak, počítač Martintek vpravo. Neimplementované funkcie (plošina, bufík, kneeling) ostávajú iba vizuálne.
- UrbanWay displej: tlak pri nedostatku vzduchu, jazda s mriežkou a vertikálnym CNG, dvere 3–2–1 zľava doprava s modrou/žltou, H a žltými stredmi kolies; kočík ako kočík. Retardér bez percent na tomto displeji, fyzika nezmenená.
- L/Shift+L zvyšuje/znižuje stupeň 0–2, Ctrl+L diaľkové pri stretávacích. Svetlá vozovky a syntetická kabína používajú oddelený renderovací priechod. SOR vzduchové budíky 5–12 bar.
- Ctrl+1–4 jednotlivé dvere (okrem SOR, iba existujúce dvere); držanie 1/2 pohľad doľava/doprava, 3/4 detail zrkadiel. Uvoľnenie vráti pohľad plynule. Dotykové tlačidlo svetiel cykluje základné 0–2.
- AI trasy, ekonomika, fyzika, mapa a uložený postup nezmenené. Canvas režim je zjednodušený. Vizuálny audit geometrie mimo prehliadača a testy simulačných funkcií; reálne PC/iPad ešte treba otestovať.

## Verzia 0.10.002
- Jedno súvislé teleso palubovky SOR s presným sklonom 45° (vrch ďalej, spodok bližšie), zapustenými kontrolkami, nižším posadením, miernym prekrytím spodného okraja volantom a samostatným držiakom PC.
- Samostatné čierne D/R, modré N s bielym písmenom; aktívne tlačidlo sa fyzicky zatlačí a pri napájaní svieti žlto. Tri tlačidlá nad sebou, bez neaktívnych 1/2/3.
- Skutočné kolískové 3D prepínače: 0 = oba konce mierne hore, 1 = spodok stlačený, 2 = vrch stlačený. Dopyt/fotobunka používajú dve krajné polohy; interiér tri, obe aktívne polohy nateraz zapínajú existujúce osvetlenie bez rozdielu zón. Kneeling ostáva nefunkčnou rezervou; simulácia náklonu podvozka zatiaľ nepribudla. Piktogramy majú biely alebo jemne zelený symbol, nie klávesové popisy.
- Digitálny tachometer zobrazuje prevodový stupeň vo svojom stredovom kruhu. Ručičkové ukazovatele CNG, teploty oleja a vzduchu; červené pásma olej 100–120 °C, vzduch 0–7,5 a 11–12 bar, palivo 0–15 %. Ide o vizuálne hranice podľa zadania, nie zásah do fyziky porúch alebo tlaku.
- V režime DVERE je nákres autobusu zmenšený na 65 % a vycentrovaný. Existujúca logika dopytu, H, fotobunky, prevodovky a svetiel zachovaná, rovnako ostatné vozidlá, mapa, AI a kampaň.
- Overené projekcie 4:3 (iPad), 16:9, 1,1:1, 2,1:1 v desktopovom a dotykovom režime. Geometrický test overuje, že PC neprekrýva hlavný panel, ovládacie body sú v zábere a ich raycast zasiahne správnu akciu. Vizuálny audit oboch displejov a render skutočnej 3D geometrie nezávislým rendererom. Reálny WebGL playtest na iPad/PC zostáva na hráčovi; Canvas fallback má zjednodušený projektovaný vzhľad.
- Build: `python build.py index.html`. Regresné testy: `node src/test.mjs`, `node tools/test_sor101.mjs`, `node tools/test_career09.mjs`, `node tools/test_ai092.mjs`; voliteľný geometrický test `node tools/test_sor102.cjs` (vyžaduje @napi-rs/canvas).

## Verzia 0.10.001
- Samostatná 3D kabína SOR podľa fotografií a ručných náčrtov vodiča: dve bočné konzoly, okrúhle výduchy, 1/2/3/D/N/R, modré N, dve červené tlačidlá dverí + bzučiak, hríbik H. Páka parkovacej brzdy je mimo pohľadu. N/M/V/B a Ctrl+R; čísla a čiarka pre SOR neaktívne.
- Digitálny displej: JAZDA (rýchlosť, otáčky, prevodový stupeň, oba tlaky, palivo, teplota oleja, vonkajšia teplota, čas jazdy, trip) a DVERE (skutočné stavy a dopyty, prístupnosť stredných dverí, výkričník nízkeho tlaku). Samostatný pás kontroliek: parkovacia brzda, STOP, výstraha, smerovky, svetlá a technický stav. CNG →← len po pripravenosti pred štartom, po štarte zhasne.
- H pre SOR: medzerník/klik na H pripraví funkciu; plne zošliapnutá brzda pri státí aktivuje H, plyn ju uvoľní, ak sú dvere zatvorené a dopyt vypnutý. Automatický interlock dverí a dopytu ostáva. Iné kabíny a ovládanie bez zmeny.
- Fotobunka SOR predvolene vypnutá; Ctrl+V ju prepne. Po 5 s nečinnosti spustí 1,6 s automatické zatváranie a výstrahu; platí aj pre manuálne otvorené dvere, pri zapnutej fotobunke. V je naďalej herný trvalý dopyt (nie presný režim konkrétneho DPMM vozidla).
- L: vypnuté / obrysové / stretávacie / diaľkové. Shift+L: prepnúť diaľkové/stretávacie. I: interiér. Dynamické svetlá vozidla, dva ohraničené svetelné kužele, brzdové a smerové svetlá, spiatočka a osvetlenie nástupu. V Canvas fallback plné 3D osvetlenie nie je dostupné. Herný deň zatiaľ ostáva denný.
- Teplota oleja a časy sú simulované, nie presná telemetria; vonkajšia teplota je zvolených 12 °C. Prístupnostné požiadavky sú procedurálne, nie reálny dopyt cestujúcich. Displej je originálna herná interpretácia (nie snímka alebo presný OEM displej).
- Mapa, AI intervaly, kampaň, testovacia dostupnosť SOR a kľúč uloženia kariéry zostali zachované. Pre nový súbor môže byť lokálne úložisko oddelené podľa prehliadača.
- Testy: simulačné, kariérne, AI, syntaktická kontrola zloženého HTML, render oboch displejov a konštrukcia 3D kabín v troch pomeroch strán. Kompletný WebGL playtest na Windows/iOS neprebehol (lokálny Chromium binárny súbor nie je dostupný).
- Build: `python build.py index.html`; test novej logiky: `node tools/test_sor101.mjs`.

## Verzia 0.9.2
- SOR NSG 12 CNG: vložený nový GLB z predchádzajúceho Blender modelu. 51 091 trojuholníkov (detail) / 22 216 (stredný LOD), textúry, interiér, 6 samostatných pántov dverí a 4 kolesá. Svetlá zmenšené: hlavné a zadné optické jednotky 28 %, hmlové a obrysové 22 %. Dvere smerujú pri pohybe dovnútra; zjednodušený mechanizmus.
- SOR: Q zapne batérie, po 4 sekundách oranžová kontrolka CNG so šípkami proti sebe v centrálnom displeji. Druhé Q pred pripravenosťou je blokované. Vzduchové okruhy a ručná brzda fungujú ako predtým.
- SOR: fotobunka po 5 s bez simulovaného pohybu cestujúcich spustí 1,6 s varovanie a zatvorenie. V zostáva povolené, H drží; Ctrl+V (alebo Foto ON/OFF v dotykových funkciách) prepína automatiku. Ručné príkazy zostávajú použiteľné. Pohyb cestujúcich je ešte agregovaný počas obsluhy zastávky, nie sledovanie každej osoby v každom vstupe. Model je dočasne zdarma v kariére, budúca cena 2 500 €.
- AI: spoločný plán pre fyzickú linku/smer, aj varianty 52; interval 300–600 s herného času, najviac 10 aktívnych vozov, úvodný riedky snapshot najviac 3 vozov. Pri blokovanom štarte sa pokus odloží alebo preskočí; nevzniká spätná vlna odjazdov. Vzdialenosť vykresľovania neresetuje simuláciu. Konečná: krátka obsluha a odchod/odstránenie; pri nedostatku prejazdnej trasy môže odstránenie nastať priamo na konečnej. Nejde o reálny grafikon.
- AI LOD podľa vzdialenosti kamery: približne 0–80 m detailný GLB, 80–200 m stredný GLB, 200–450 m jednoduchá geometria, 450–700 m silueta, ďalej skrytie; 10 m hysteréza medzi úrovňami. V Canvas fallback ostáva zjednodušená geometria.
- Bez zmeny mapy, ekonomiky, zvukov, kabín ostatných vozidiel a ukladacieho kľúča `martin.career.v09`. Nový súbor iOS môže mať vlastné úložisko; ponechajte si pôvodný build. LAN multiplayer až neskôr.
- Testy: `node tools/test_sor092.mjs`, `node tools/test_ai092.mjs`, `node src/test.mjs`, `node tools/test_career09.mjs`, `node tools/test_map.mjs`, `node tools/test_city.mjs`, `node tools/test_world08.mjs`, `node tools/test_audio08.mjs`. WebGL smoke test v Chromium: štart SOR, odmietnutie predčasného štartu, pripravenosť, fotobunka, vykreslenie, AI. Plná jazda na skutočnom Windows/iPade zatiaľ neoverená.
- Build: `python build.py index.html` (všetky WAV a GLB assety sú pribalené; bez siete).

## Verzia 0.9.1
- SOR NSG 12 CNG — nový originálny trojdverový 3D model podľa troch používateľových fotografií. Tienené priehľadné bočné okná, interiér, strešné kryty CNG, samostatné krídla dverí, zrkadlá a svetlá. Dočasne dostupný bezplatne aj v kariére; budúca cena 2 500 €. Kabína a CNG zvuk sú dočasne zdieľané s UrbanWayom (upravený profil zvuku). Fyzikálne a ekonomické parametre sú herné odhady.
- AI autobusy: lokálny pool do ôsmich vozov, trasy existujúcej siete, označenie linky a cieľa, obsluha zastávok, pohyblivé dvere, brzdenie za premávkou a pri signalizácii. Vzdialenosť a LOD limitujú náročnosť. Simulované rozostupy, nie reálny grafikon; občasné chyby AI pri komplikovaných križovatkách ostávajú možné.
- Z OSM doplnených 86 mapovaných bodov železničných priecestí, z nich 46 skupín cestných priecestí po filtrovaní a zlúčení, s výstražnými krížmi, povrchom, svetlami a závorami podľa mapovaných tagov. Časy výstrahy sú simulované, vlaky ešte nejazdia.
- STOP iba pre zodpovedajúci smer; bez jednoznačného smeru sa používa opatrná inferencia alebo značka vynechá. Stĺpiky sa testujú proti prejazdnej ploche; pri nemožnom bezpečnom umiestnení sa kontrola vynechá. Semafory a STOP nie sú zaručený aktuálny dopravný pasport.
- Individuálne modely železničných staníc Martin a Vrútky, nástupísk a autobusovej stanice; 140 špeciálne klasifikovaných pôdorysov vrátane nemocnice, ambulancií, lekární, prístreškov, autoumývarní a wap. Zachované OSM polohy, procedurálna aproximácia fasád. V Košútoch prístrešok čerpacej stanice ako otvorený prístrešok, nie bytovka. Rozšírené varianty stromov.
- Referencie vzhľadu staníc: https://www.adifex.sk/portfolio-item/nzst-martin/ ; https://dennikn.sk/989212/patnast-minut-cakania-v-zeleznicnej-stanici-martin/ ; https://bahnbilder.ch/pictures/large/552.jpg . Fotografie nie sú vložené do hry; geometria je originálna aproximácia.
- Rovnaký localStorage kľúč martin.career.v09. Pri otvorení nového lokálneho súboru môže prehliadač (najmä iOS) oddeliť úložisko; preto si ponechajte starú verziu.
- Multiplayer je mimo scope tejto verzie. Otestované automatické simulačné, mapové, kariérne, zvukové a terénne testy a štart skúšobnej jazdy so SOR v Chromium (Canvas fallback s ôsmimi AI autobusmi). Reálny iPad / Windows a celá trasa si vyžadujú herný playtest.
 
## Verzia 0.9
- 30 variantov / 51 smerových jázd z 43 jedinečných OSM relácií plus krátky variant 24. Opravujeme nesúvislé úseky cestným grafom; linka 33 má odhadované zastávky. Okružné a školské spoje majú iba evidovaný smer. Nie je to overený kompletný aktuálny grafikon DPMM; časy sú herné, nie oficiálne.
- Kariéra: štart 200 €, bezpečnostná skúška Podháj → DPMM s odmenou 150 €, zácvik 10 a následné ostatné varianty (0,50 € za prepraveného cestujúceho, samostatne 1 €, 100 € prvé dokončenie kvalifikácie variantu). Predčasný odchod 30 €, stav −100 € ukončuje kariéru. Uloženie v localStorage s migráciou zo starého kľúča, ak je dostupný.
- Predaj jednorazového, zľavneného, denného a mesačného lístka; provízia 20 % z hernej ceny, voliteľná aktivita pri stojacom vozidle s otvorenými dverami. Predaj neovplyvňuje odmenu za prepravu.
- Odomykateľný Ikarus 280.08 za 6 000 € po kvalifikáciách, Urbanway od začiatku. Vo voľnej jazde oba autobusy. Placeholdery MAN Lion's City U CNG, SOR NSG 12, Karosa B 732/1, Karosa C 744 a SOR C 10,5 nie sú zatiaľ jazditeľné.
- Navigácia do vozovne po existujúcej cestnej sieti, posledný úsek do servisných stojísk manuálne. Cena CNG 1,60 €/kg a nafta 1,50 €/l; tankovanie za zadanú sumu a umytie 15 €. Všetky ceny sú herné.
- Palubný počítač: odchodový čas, odpočet a čas pred/po plánovanom odchode. Pri štarte minúta na prípravu. Krajné a neoverené stanovištia sa musia dolaďovať.
- Zvuk: iOS vetva s priamym HTML Audio prehrávaním a prípravou pri geste. Skutočná funkčnosť na iPade nie je overená.
- Testy: node src/test.mjs, node tools/test_map.mjs, node tools/test_city.mjs, node tools/test_career09.mjs, node tools/test_audio08.mjs.

## Verzia 0.8
- Spoločné výšky vozoviek, značiek, vodiacej čiary a kontaktu kolies; priečny náklon a samostatný sklon/náklon zadného článku Ikarusu. Výšky ostávajú odhadom z GLO-30, nie geodetickým modelom vozovky.
- Šírka pruhov: hlavné komunikácie štandardne 3,50 m, bežné 3,25 m, úzke neobsluhované 2,75 m, samostatné okraje. Zúženia už nestláčajú všetky pruhy pod minimum. Skutočné počty a smer pruhov vychádzajú z OSM tam, kde sú zaznamenané.
- Fyzické zastávky sa párujú podľa členstva v reláciách, smeru a stop_position. Normalizujú sa názvy; nástupištia železnice sa neprevádzajú na autobusové zastávky. Opravené Košúty sídlisko, Vrútky žel. stanica a Vrútky ev. kostol.
- Čakajúci cestujúci sa počítajú z rovnakého dopytu ako simulácia a po obsluhe zmiznú. Statické modely bez animácie nástupu, limit päť osôb na zastávku, pri prekrytí budovou alebo vozovkou niektorí nebudú vykreslení.
- Reusable batched assets: balkónové dosky, bočné zábradlia, panely, dvere, črepníky, stoličky, stolíky, sušiace sa prádlo; otvorené krídla okien; terasy, malé dvory a M na samostatnom reklamnom stĺpe pri MtBurgeri. Logický procedurálny odhad, nie reálny inventár každej budovy.
- Nahrávky motorov, bzučiaka a dopytového gongu sú priamo v HTML. Test zvuku v Nastaveniach; diagnostika pri spustení, načítaní a prehrávaní. Prvé spustenie 0.8 obnoví zvuk zapnutý. 
- F3 ukazuje OSM way ID, skutočný profil, lokálne súradnice, priečny a pozdĺžny sklon; dostupné aj z pauzy na tablete. Nejde o kompletný svetový editor.
- Nový build nemení kľúč uloženia postupu kariéry; režim správy súborov iOS však môže každému novému HTML prideliť nové lokálne úložisko.
- Zostavenie: python build.py index.html (vyžaduje štyri WAV assety z assets/audio, žiadny internet pri hraní).

### Overenie buildu 0.8
Spustené testy: `node src/test.mjs`, `node tools/test_map.mjs`, `node tools/test_terrain.mjs`, `node tools/test_city.mjs`, `node tools/test_overhaul.mjs`, `node tools/test_audio08.mjs`. Geometrický test `node tools/test_world08.mjs` používa Node a voliteľný vývojový balík `@napi-rs/canvas`. Overuje reálne vytvorenie geometrie viacerých častí mesta bez GPU (modely budov, terasy, zastávky, čakajúci ľudia, pylon). Zvukový test validuje nahrávky a obsluhu Web Audio simulovaným API; fyzický výstup reproduktorov, výkon WebGL a jazdu po celej mape na iOS/Windows treba otestovať na zariadení.

## Verzia 0.7
- Mapové dáta: doplnené odbočovacie tagy, 459 mapovaných parkovacích plôch, 528 bodov prevádzok a 252 dopravných evidovaných bodov z pôvodného verejného OSM PBF (nástroj `tools/enrich_city.py` / GDAL), 215 vygenerovaných smerových kontrol STOP, daj prednosť a semafor. Údaje z mapy nie sú presným geodetickým ani aktuálnym dopravno-inžinierskym pasportom.
- Cestný profil má 2,5 m ako dolnú hranicu plne rozvinutého pruhu a zvlášť 0,25 m na oboch okrajoch. Pruhy a AI používajú spoločný výpočet. Zachované smerové počty, odbočovacie šípky podľa OSM tam, kde sú zaznamenané, približné rozšírenia medzi kompatibilnými úsekmi. Jednopruhové servisné komunikácie ostávajú zdieľané. Orez križovatiek a chodníkov vrátane parkovísk, chodník približne +14 cm nad povrchom, generované poklopy kanálov. Nevymodelované sú presné stopčiary, provizórne zmeny, všetky ostrovčeky a individuálna geometria odbočovaní.
- Parkovacie polygóny sú prejazdné, na vhodných okrajoch sú generované parkovacie miesta a typové osobné autá. Osem pôvodných siluet inšpirovaných Fabia I, Octavia II Combi, Golf IV, Ceed, Duster, 206, Ducato a Felicia. Nie presné výrobné 3D modely. Auto AI má brzdové svetlá, smerovky a točiace sa kolesá, riadi sa spoločnou šírkou pruhu, spomaľuje pri červenej, STOP a priečnej premávke. Približné dvojfázové semafory podľa smeru, nie skutočný signálny plán. Nie je to úplná simulácia prednosti ani garantované bezkolízne trasovanie. Vodičovi sa automaticky nepripisujú priestupky za odhadnuté semafory.
- Prevádzky: presklenie, výklady, názvy, MtBurger na mapovanej polohe reštaurácie, 17 typových plničiek/čerpacích staníc (Slovčerp a Martinská Mušľa) s prístreškom a stojanmi. Fiktívne značky a generické tvary; presné fasády a umiestnenie každého stojana nie sú overené.
- Vozovňa je na pôdoryse mapovaného parkoviska `1363996421` pri zastávke Podháj, športová hala. Betónová plocha, servisné stanovište a dva odparkované autobusy; štart na pozícii (-812,-860), servis Enter. Rozloženie bay/stojanov je herný návrh.
- Linka 24 má plné OSM relácie 13634391 a 13634390 (25 a 24 bodov), aj kratšie úseky medzi železničnou stanicou Vrútky a Pamätníkom Karvaša a Bláhovca (7 zastávok v oboch smeroch), vystrihnuté z tých istých relácií. Časy sú orientačne vypočítané z dĺžky a pobytov; nie publikovaný CP. Každý variant má vlastný zácvik a samostatné odomknutie smerov, spoločný kariérny zostatok a flotilu. Existujúci pokrok linky 10 sa zachová pri dostupnom localStorage.
- F3: farebné okraje a pruhy, cestné uzly, parkoviská, dopravné kontrolné body; šírka a počet pruhov, najbližší semafor. Kolízie s budovami, kmeňmi a plotmi mimo prejazdnej mapovej plochy: jednoduché body vozidla, nie plnohodnotná fyzika. Parkované autá zatiaľ dekoratívne. Nočná jazda, detailné osvetlenie a úplná prednosť ostávajú ďalším krokom.
- Pravidlá paliva, servisu, dverí, ovládania a kĺbového vozidla z 0.6.1 zachované. Úsporná Canvas verzia zachováva simuláciu, no vizuálne detaily vozidiel a značiek sú zjednodušené.
- Testy: `node tools/test_city.mjs`, predchádzajúce simulačné, mapové a výškové testy.

## Verzia 0.6.1
- Palivový systém: Urbanway CNG (kg), Ikarus 280.08 nafta (l). Spotreba podľa prejdenej vzdialenosti, akcelerácie a voľnobehu; kapacity, spotreba aj ceny sú vymyslené herné hodnoty, nie technické údaje a reálne ceny. Ikona čerpacej stanice s malým CNG pri plynovom vozidle, stav v percentách a výstraha pri 15 %. AdBlue je pripravené podmienene iba pre budúce diesely so SCR; historický Ikarus ho nemá. Vyčerpanie paliva vypne motor.
- Podháj – prototyp servisného stanovišťa na existujúcej servisnej komunikácii pri DPMM, nie geodeticky zameraná reálna plnička. Zastav v okolí stojanov, zatiahni parkovaciu brzdu, zatvor dvere, vypni dopyt a motor; Enter (alebo tlačidlo Servis) otvorí ponuku. Doplnenie 25 %/do plna (čiastočné podľa rozpočtu), umytie a technická údržba. Technický stav a znečistenie klesajú/pomaly rastú podľa jazdy. Pod 45 % stavu kontrolka, nízky stav mierne zhoršuje brzdenie a výkon; poruchy dverí, kúrenia a klímy zatiaľ neimplementované. Vozidlo sa samostatne ukladá podľa typu v kariére; voľná jazda je sandbox so servisom zdarma. V hlavnom menu je aj samostatný platený vstup do vozovne pre kariérny autobus.
- Obrat linky: obsluha východiskovej zastávky je povinná v oboch smeroch; štart pred označníkom (poloha podľa predných dverí). Na konečnej možno pokračovať druhým smerom aj po neúspešnom zácviku. Simulovaný 3-minútový obrat a presadenie na odchodové stanovisko, nie manuálny prejazd; palivo, technický stav, vzduch, motor, kariérne peniaze a čas zachované. Odmena sa pripíše raz za každý smer, hodnotenie sa vynuluje.
- Hodnotenie: presný dôvod neúspechu (zastávky, limit 4 min, skóre 75 %, opakované zavinené kontakty/záchrany). Jednotlivý kontakt znižuje skóre, už automaticky nezruší zácvik. Oprava prejazdnej plochy: výber najväčšej plochy vozovky z prekrývajúcich úsekov, väčšia tolerancia obrubníkov, obrubníky a okrajové značenie sa geometricky orezávajú proti susedným vozovkám v rovnakej výške. Nejde o kompletné ručne modelované križovatky.
- Nadjazdy: výškové zdvihy z tagov OSM sa šíria po skutočných prepojených cestných uzloch, nájazdy a násypy. Košúty: mapované kríženie s dvoma železničnými traťami, herná výška 6,6 m nad modelom terénu. Presná výška, spodná konštrukcia a podjazdy sú stále približné; sklon mierne ovplyvňuje jazdu. Opačný smer otáčania kolies opravený.
- AI vozidlá už nezastavujú iba preto, že je autobus nablízku. Sledujú vozidlo pred sebou vo vlastnom smere, brzdia plynulejšie a na slepých koncoch sa neotočia náhle. Stále nejde o úplnú simuláciu dopravných predností.
- Zdrojové kódy a raster sa zbalia rovnako ako v 0.6, bez internetového pripojenia pri hraní.

## Verzia 0.6
- Nový terén z reálneho Copernicus DEM GLO-30, transformovaný na lokálne súradnice, bilineárne prevzorkovaný na ~50 m a mierne vyhladený (DSM, nie geodetický model holého povrchu). Povrch, cesta, autobusy, premávka a kamery používajú výšku. Vzdialená krajina z rovnakého rastra. Mapped bridge ways have continuous approximate raised decks and railings; individual clearances, tunnels and precise ramp profiles are not survey-grade.
- 6 058 záznamov krajiny vrátane 3 869 chodníkov/cyklotrás, 283 parkových a pouličných bodov (koše, lavičky, lampy, fontány, ihriská), 308 generovaných fyzických zastávkových označníkov po zlúčení platform a stop_position. Štyri typové prístrešky a zastávky bez prístrešku, lavičky, koše, reklamy, značenie BUS; zastávky majú vlastné kódy a názvy, linky podľa OSM. Tabuľa CP ilustračná, nie cestovný poriadok DP.
- Fasády, strechy, balkóny, trávnik s procedurálnou textúrou, listnaté/ihličnaté stromy a kry; zeleň vo vyznačených parkoch, lesoch, trávnikoch a typovo v okolí zástavby. Nie všetky objekty sú v reálnom meste presne na uvedených miestach. Všetky grafické prvky sú pôvodné procedurálne aproximácie, žiadne použité referenčné fotografie.
- Pri V v zastávke môžu čakajúci cestujúci vyžiadať dvere zvonka, aj ak vozidlo nemá cestujúcich. STOP zvnútra len pri cestujúcom v autobuse; bez čakajúcich i vystupujúcich stačí povolenie V. Žiadne fiktívne tržby pri prázdnej zastávke.
- Čiarka (fyzický kláves Comma) centrálne otvára/zatvára všetky dvere, pri zatváraní automatický bzučiak. F1 kontextová nápoveda; nastavenie aj v pauze. Pravý palubný počítač umiestnený vyššie a viac vpravo. Skóre, modely vozidiel, odmeny a lokálna kariéra z 0.5.1 zostali.
- Testované v Chromium WebGL a Canvas fallback vrátane navigácie menu, Ikarus/Urbanway, voľnej jazdy, F1, spustenia motora a kamery. Automatizované testy mechaník, oboch trás a rastra. Fallback je vizuálne podstatne jednoduchší, presné zobrazenie mostov a objektov vyžaduje WebGL. Fyzika jazdy ešte nepoužíva gravitačný odpor stúpania a klesania, ide o vizuálny výškový profil.

### Hotfixy z 0.5.1
- Pri bezpečnom zastavení na správnom mieste sa **V** ráta ako obsluha aj bez otvorených dverí, ak nikto vo vozidle nežiada vystúpenie a nikto nečaká na nástup. Po vypnutí V sa posunie nasledujúca zastávka, bez vymysleného nástupu alebo tržby. Ak cestujúci žiadajú vystúpiť, treba im otvoriť dvere.
- N/M/1–4 a vypnutie V: automatický bzučiak, 1,6 s bezpečnostná výstraha, potom zatvorenie otvorených dverí. H zostáva počas výstrahy. B je iba dodatočná signalizácia, nie povinný krok. Opakované stlačenie tlačidla počas výstrahy zruší dané zatváranie.
- **Shift + D** (alebo Reset vozidla v pauze): iba pri státí, reset napájania, prevodovky, brzdových systémov, dverí, dopytu, vzduchu a pedálov. Zachová polohu (aj kĺb), cestujúcich, stav linky, čas, tržbu, skóre a udalosti.
- Pokiaľ vodič pridáva plyn a vozidlo stojí, hra vysvetlí aktuálnu blokáciu rozjazdu. Pred vypnutím batérií sa musí dokončiť zatvorenie dverí a vypnúť dopyt.
- Retardér plynule klesá medzi 8 a 5 km/h, pod hranicou 5 km/h je nulový; parkovacia páčka naľavo, Ctrl + R zostáva.
- Plnenie okruhov je približne trikrát pomalšie (cca 19–20 s na hranicu pri studenom štarte bez spotreby). Otvorenie i zatvorenie dverí spotrebúva vzduch, viac pri vypnutom motore.
- Kolízie používajú orientované obdĺžniky vrátane zadného článku a posudzujú približovanie pred kontaktom. AI a nejednoznačné kontakty sa evidujú bez penalizácie; zavinené kontakty a záchrany na ceste sa penalizujú. Nejde o kompletnú simuláciu dopravných predností a právne určenie viny.
- Kariérne úložisko používa rovnaký kľúč ako 0.5; pri lokálnom HTML môže byť prenos medzi názvami súborov obmedzený pravidlami prehliadača.

## Novinky
- Urbanway CNG a vlastný bordový model inšpirovaný Ikarusom 280.08. Ikarus má 4 dvere, tri nápravy a samostatne modelovanú kinematiku pasívnej zadnej časti (aj pri cúvaní). Rozmery, jazdné vlastnosti a kabína sú prototypové; obidva autobusy zatiaľ používajú spoločnú modernú kabínu a zjednodušené radenie.
- Kamera zvonka: potiahnutie myšou/prstom na orbit, koliesko alebo pinch na zoom. Živé zrkadlá vo WebGL; v Canvas režime zjednodušené.
- Obojsmerný zácvik na linke 10 s textovým inštruktorom. Výsledok za každý smer; po oboch úspešných smeroch je dostupná samostatná jazda. Voľná jazda je vždy dostupná a testovacia.
- Odmena 1 € za cestujúceho, ktorý vystúpil. Pripísanie po ukončení linkového výkonu (aj zácvik); opakované otváranie dverí nezvyšuje tržbu. Voľná jazda nepripisuje odmenu. Počet cestujúcich a tržba aktuálnej jazdy na pravom palubnom počítači; zostatok a odomknutia v menu. Lokálne úložisko prehliadača, pri jeho zablokovaní iba počas relácie. 0.4 pokrok sa nepremigruje, pretože 0.5 vyžaduje oba smery.
- Dopyt od cestujúcich vo vozidle aj zvonka, samostatne podľa dverí; V drží staničnú brzdu, kým je povolený. Vypnutie V zatvára len dopytovo otvorené dvere. N a M manuálne ovládajú predné a ostatné dvere.
- Plynulé kombinované použitie retardéra brzdovým pedálom; ručné stupne ostávajú. Na paneli je aktuálny účinok R a malá značka ručného stupňa T.
- Parkovacia brzda Ctrl+R, červené R v kruhu, nezávislá od H. Pri vypnutom motore musí byť zatiahnutá. Dva herné vzduchové okruhy: plnenie za chodu, postupný únik pri vypnutom motore, hranica 7,5 bar a maximum 9,5 bar. Pri nedostatočnom tlaku sa zobrazí plnenie namiesto schémy dverí a vozidlo nemôže jazdiť. Hodnoty a dynamika sú herné, nie technické údaje pre reálne vozidlo.
- Syntetizované otáčky motora (odlišný zvuk jednotlivých typov), varovný bzučiak B a zvukové znamenie STOP. Audio funguje offline cez Web Audio, nie nahrávky reálnych motorov, žiadne TTS. Dá sa vypnúť v nastaveniach. Prehliadač musí povoľovať zvuk po interakcii.

## Spustenie
`python3 build.py Martin_SIM_0.6.1.html`. Otvoriť aktívne v prehliadači, nie statický náhľad súboru. WebGL preferovaný; Canvas ako nižšia grafická kvalita.

## Ovládanie
| Kláves | Funkcia |
|---|---|
| Q, Q | batérie, motor |
| A, A | vypnúť motor, batérie (najprv parkovacia brzda) |
| Ctrl + R | parkovacia brzda (po naplnení vzduchu) |
| W / E / R | spiatočka / neutrál / vpred |
| ↑ + Q / A | plyn: pridať / ubrať |
| ↓ + Q / A | brzda: pridať / ubrať |
| Pustiť šípku | pedál na nulu |
| ← / →; S | jemné riadenie; vycentrovať volant |
| Medzerník | ručná staničná brzda H |
| T / Shift + T | retardér nahor / nadol: 0/40/50/60/70 % |
| V | povoliť alebo vypnúť dopyt |
| N / M | predné / ostatné dvere |
| , (čiarka) | všetky dvere |
| F1 | kontextová nápoveda |
| 1–4 | jednotlivé dvere (podľa vozidla) |
| B | dodatočná signalizácia (zatváranie má automatický bzučiak) |
| Shift + D | reset systémov vozidla pri státí, nie linky |
| kláves vľavo od X / X | smerovky (fyzický KeyZ/KeyX); naraz výstražné |
| L / C / P / G | svetlá / kamera / palubný počítač / vodiaca čiara (linka) |
| Backspace / Esc | záchrana na ceste / pauza |

Na dotyk sú dostupné voliteľné tlačidlá. Automatická H sa po zatvorení dverí a vypnutí dopytu uvoľní plynom, ručne zapnutú H treba vypnúť medzerníkom. Parkovacia brzda samostatne.

## Mapa
Dedičstvo 0.4: 5 844 cestných záznamov, 28 931 pôdorysov budov, 498 zastávkových bodov/platforiem, 52 autobusových relácií a 6 058 prvkov krajiny. Výrez [48.992, 18.845, 49.148, 19.012], Martin, Vrútky, Bystrička, Lipovec, Turčianske Kľačany. OSM relácie linky 10 v oboch smeroch, 9.316 km a 19 zastávkových pozícií v smere Vrútky; 9.294 km a 18 v opačnom smere. Jazdné poriadky orientačné. Šírky a pruhy z dostupných dát alebo odhad; 0.6 pridáva reálny výškový profil, približné mostové paluby, typové prístrešky a generované fasády, vegetáciu a parkové prvky. Cestujúci sú zatiaľ počty, nie 3D postavy. Premávka a kolízie prototypové.

## Ďalšie kroky
Ďalšie spresnenie mapy, križovatiek a mostov, dopravné prednosti, ďalšie linky/služby, nákup vozidiel a poruchy zanedbaných vozidiel. Oba autobusy sú testovacie. Ikarus zatiaľ nemá historicky presnú kabínu ani zvuk.

## Testy
```bash
node src/test.mjs
node tools/test_map.mjs
python3 build.py Martin_SIM_0.6.1.html
```
Základné jednotkové testy fyziky, zácviku, dopytu, odmeny, kĺbu, vzduchu, časovaných dverí, resetu a klasifikácie kontaktu; prehliadačové skúšky štartu, jazdy, zrkadiel a vonkajšej kamery v oboch rendereroch. Celá jazda reálnej linky nebola automaticky prejdená; export neobsahuje testovacie zásahy do stavu hry.

## Zdroj
V `src/`: simulation, map-world, map-route, vehicle, traffic, dashboard, audio, game, fallback, index.template. V `data/` mapový výrez; `tools/` import a geografické testy; `vendor/` Three.js r169 (MIT).
Geografické dáta: © OpenStreetMap contributors, ODbL 1.0; https://www.openstreetmap.org/copyright. Verejný zdrojový výrez: https://download.geofabrik.de/europe/slovakia.html. Podrobnosti v data/README.md. Fotografie referencií sa nepoužívajú ako textúry.

## Výškové dáta
produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM

Raster vyrezaný zo 4 verejných GLO-30 dlaždíc N48/N49, E018/E019 (https://copernicus-dem-30m.s3.amazonaws.com/), GDAL warp 410 × 460 buniek, hranice 18.785 48.96 19.065 49.17; transformácia rovnaká ako OSM, hladina 350 m = y 0. Skript tools/prepare_terrain.py.

## 0.10.011 — Irisbus Crossway LE 12M (test)
Original procedural blue body based on the ten supplied references. Rounded edge sections, glazed windows, rear high-floor section and step access, red railings, three outward plug-sliding door sets, orange destination panels, tyre and lamp details. No adverts or fleet numbers. The 3D analogue cockpit uses a green LCD, pressure-build display, fuel/oil dials and discrete warning cells. Doors N and M only; passenger STOP remains, demand and central/individual opening are unsupported for this bus. Model is temporarily available free in campaign and sandbox (future nominal price €3000 is provisional). Diesel and AdBlue capacity, consumption, prices and empty-AdBlue derate are gameplay estimates, not manufacturer data. Sound reuses existing generic diesel loop. AI route buses follow Crossway when driving Crossway; modern 35:10 mix retained. Static older vehicles in depot scenery are unchanged. Shared geometry and opaque batching retain the existing streaming, AI scheduling, LOD thresholds and frame-budget policies. No map changes.
Tests: node src/test.mjs; node tools/test_110.mjs; node tools/test_111.mjs; node tools/test_ui109.cjs path/to/offline.html; node tools/test_ui111.cjs path/to/offline.html. Local headless Chromium binary was unavailable; live WebGL visual/performance and real iPad/Windows sound are not verified. Canvas mock and geometry checks are not a replacement for a real visual audit.


## 0.10.012 — Road & Traffic Overhaul
- Local asymmetric lane transitions at mapped changes of lane count; route ribbon selects through/turn lane from mapped tags and look-ahead; stops keep the curbside lane.
- Vrútky railway road underpass (OSM 293826017) now part of the drivable graph, grade-limited cut, retaining walls and railway deck. Priekopa shelter, closed polygon roof on Vrútky station, school/restaurant/pub variants.
- Slovak-style simulated 64-second signals, 2 s red+amber, 26 s green with final three seconds visibly flashing, 2 s amber, clearance; optional seven-segment clocks, dedicated-direction symbols and overhead repeaters. Timing is simulated, not the actual controller plan. Mapped and generated controls share the road graph.
- Ambient traffic prefers exits from roundabouts, yields at entrances, attempts cautious overtaking with a clear lane and a long straight road; no changes to 0.10.011 fleet/career data.
- H held: original synthesized horn, powered by battery, respects sound/pause.
- Tests: node src/test.mjs; node tools/test_110.mjs; node tools/test_111.mjs; node tools/test_112.mjs; node tools/test_audio08.mjs; node tools/test_ui111.cjs path/to/Martin_SIM_0.10.012.html.
- Limitations: map derives from the existing offline OSM data; lane geometry, intersection controls and buildings are simplified rather than individually surveyed. No independent protected-turn controller programs. Actual real-device visual, audio and long-play tests remain necessary.

## 0.10.013 — Road Geometry & Continuity

- Continuous 36 m lane tapers across render segments; paint clipped against competing paved footprints, including acute merges.
- Route guidance and AI MHD share cached, interpolated longitudinal lane alignment. Guide work is cached per route rather than repeated per frame.
- Opposing divided carriageways receive a raised green median only in eligible gaps. Inner sidewalks are suppressed where a median occupies most of the segment.
- Lane-direction signs use every movement in the lane tag, including straight + right/left, and are placed about 42 m upstream (minimum 18 m where mapped geometry permits).
- Ambient traffic includes narrow directed roundabout segments and connected service entrances. Complete exit plans are reserved through the circle. Near-player cars stop rather than vanish on an unresolved endpoint/contact.
- Underpass wall segments share mitered endpoint sections.
- Existing campaign, buses, dashboards, offline assets, LOD and vegetation streaming retained.
- Automated checks: tools/test_113.mjs (circle exits, taper joins, wall joints, signs, median sections, guide continuity); prior simulation, map/streaming, Crossway, audio and fallback UI suites. Hardware WebGL and a full manual route drive still require verification.

## 0.10.014 — Connected road modules & visual pass

- SOR NSG 12: restored the digital display draw branch. Battery off remains dark; battery on updates the actual dashboard canvas.
- Roads use shared directional corridor sockets and 3.5 m standard traffic lanes, with narrow local-road exceptions. Width/placement and lane-count transitions are connected across OSM way boundaries; short untagged interruptions are healed. Common miter sockets preserve edge continuity; same-level junction polygons replace overlapping circular road caps at ordinary junctions. Roundabouts retain their directional traffic graph.
- Campo di Martin: independent curbside bus bays with ~26 m plateau and smooth ~17 m approach/departure transition on each side. Through-lane geometry is held stable through the boarding zone. Existing boarding, lane/sign, route guidance, rail and campaign logic retained.
- Shared offline procedural asphalt and plaster PBR textures (albedo, roughness, normal) use world planar UVs; nearby geometry only. Distant tiles retain simple materials.
- Optional world-only HDR bloom (quarter resolution in balanced quality), gentle color grading and soft headlight scattering cones. Low quality bypasses effects, balanced quality backs off after sustained low FPS; detailed quality keeps them enabled. Cockpit display, HUD and mirrors are not postprocessed. Scattering is an inexpensive approximation, not volumetric ray marching.
- Existing map remains OSM-derived and procedurally assembled; this is not a hand-authored reconstruction of every junction. One-way turn connectivity remains based on mapped tags/graph. No live services required by the HTML.
- Verification: simulation regression, Crossway regression, CPU road graph and geometry checks (207,354 paired socket checks; 47 healed segments; two Campo bus bays; 142 roundabout segments with legal exits; 10 line variants), fallback DOM/canvas UI regression including SOR pixels, CPU material and render-pass mock. Actual browser WebGL shader compilation, visual and device-performance check could not be completed here because the available Chromium executable was missing. Test on iPad and Windows before treating graphics/performance as validated.

Build: `python3 build.py Martin_SIM_0.10.014.html`
Tests: `node src/test.mjs`, `node tools/test_111.mjs`, `node tools/test_114.mjs`, `node tools/test_visual114.mjs`, `node tools/test_ui114.cjs Martin_SIM_0.10.014.html`. The latter tests use @napi-rs/canvas. Optional actual browser check: `CHROMIUM_PATH=/path/to/chromium node tools/test_webgl114.cjs Martin_SIM_0.10.014.html` (Playwright).


## 0.10.015 — local traffic safety, Slimák & efficient lighting

- Slimák: separately profiled spiral ramp and protected grade-level approach. Actual mapped centreline crossing has 6.41 m clearance below deck; supports avoid lower roads.
- Shared lane sockets align surviving lane stripes, and outer lane additions/deletions taper around through lanes. Connected short untagged interruptions healed; marked turn pockets retained across branching sockets. OSM modelling remains approximate.
- Near the player, cars and AI buses predict local oriented collision footprints and stop before accepting overlapping poses; normal AI routing preserved.
- Two graphics paths: balanced/performance use lightweight planar diffuse materials, local depth-tested additive halos and an additive scattering cone; detailed mode keeps PBR and full HDR bloom. Balanced resolution adapts after sustained low throughput; balanced default view range 560 m. Street meshes share geometry/materials. No change to mirror settings.
- Day/night smooth sunrise and sunset, cooler night sky, warm lit window batch, local lamp glow and visible headlight scattering. This is a lightweight volumetric approximation, not physical ray marching. Traffic heads have visors, exact lamp/countdown base colours, lane arrows and pedestrian models near mapped crossings; approach-based controller cycles are still simulated, not surveyed or conflict-engineered.
- CPU regression including actual mapped crossing profile and 207,332 paired sockets, 10 route variants, local collision guard and fallback UI. GPU/browser and device frame-rate verification outstanding.

Build: `python3 build.py Martin_SIM_0.10.015.html`
Tests: `node src/test.mjs`, `node tools/test_115.mjs`, `node tools/test_visual114.mjs`, `node tools/test_ui114.cjs Martin_SIM_0.10.015.html`.

## 0.10.016 — night city and local road repair
- Procedural weather sky (clear, cloud cover, overcast, stars); no external texture requests, stable trip weather.
- Window haloes and grouped road lighting drawn in textured batches; no per-lamp dynamic lights. Printed signs and bus liveries receive scene lighting. AI bus front lenses and haloes, player saloon lamps and material bounce; dimmed cab and light-switch-linked analogue dials.
- Flat ground-level I/65D junction west of Slimák, bridge layer-transition sockets, local continuous Košúty auxiliary corridor and opposing-lane split. Existing Slimák upper/lower clearance retained. Road data corrections are inferred locally, not surveyed engineering geometry.
- Zebra fragments restricted to paved road footprint; inferred crossing/speed/yield/priority signs, approximate northbound Sever radar (50 km/h, >5 km/h tolerance, €25/50/80 simulated fines; career only debits wallet). No line ribbon in free ride except navigation.
- Water channels and banks lower the terrain; smaller bridge lift when a mapped crossing is water-only. Actual depths are approximations, not measured hydrology. Existing bridge rail and road clearance rules retained.
- Automated checks: simulation, real-world mapped road graph & sockets, and Three.js mesh scene test. GPU frame-rate and visual validation on user hardware remain necessary.
