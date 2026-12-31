# Martin SIM 0.10.021 — The Driver Experience Update

## Rozsah
Vychádza z 0.10.020. Mapové a výškové dáta, linky, ekonomika servisu, základné jazdné systémy a predchádzajúce optimalizácie zostávajú v projekte. Bez rozšírenia editora a bez premapovania kláves F3/F5 alebo Ctrl+Q/A.

- Iveco Urbanway R4: odsúhlasený zdrojový generátor, štyri LOD GLB exporty, otváranie dverí, kolesá, stierače (J), svetlá, dynamické tabule. Hráč využíva procedurálny LOD0 adaptér; AI využíva zjednodušené LOD. Existujúca palubná doska, počítač a ovládanie sú osadené do R4, nie navrhnuté odznova.
- Dve fyzické zrkadlá na všetkých šiestich vozidlách: ľavé pri stĺpiku smerom k bočnému sklu, pravé vpred. Odraz využíva polohu očí a rovinu skla, jeho optika je nastavená tak, aby bol zadok vlastnej bočnice pri vnútornom okraji. 3/4 zamerajú pohľad na fyzické zrkadlo, nie samostatnú obrazovku. Normálny režim vykresľuje obe zrkadlá v každom renderovanom snímku s 50 % dohľadom; znížený 25 %. Vypnutie odrazov neskrýva telesá. Poškodenie mení geometriu/uhol, odtrhnutie vypne príslušný odraz. 
- Pevné priestorové osadenie kabíny, pomer strán a dynamické zorné pole, doplnkové kompaktné údaje pre portrét. Historické budíky a ovládače majú väčšiu kresbu a kontrast.
- Hlavné menu: výber kampane, linky, voľnej jazdy, nastavenia. Kampaň má vlastný postup, kvalifikácie, vozový park, uloženie a načítanie. Ostatné jazdy nemajú dopad na kampaň. Voľná jazda a prejazdy v kampani sú dostupné cez palubný počítač; prechod zachováva motor, palivo a poškodenie.
- Palubný počítač: tmavé funkčné rozhranie, zmena linky/smeru, služobné označenia, voľná jazda, príslušné prejazdy; moderný fyzický displej je aj klikateľný. Historické kabíny nedostali nehistorický moderný displej; rozhranie je dostupné z pauzy.
- Výprava AI podľa typu hráča: ŠM 11; Ikarus 280.08/280.10; Crossway; Urbanway/SOR. Budúce RTO, B732, Citelis, B952, MAN a ďalšie ešte nie sú modelované ani falošne zastúpené.
- Úvodná obrazovka s ukazovateľom plnenia tlaku, modrou ručičkou, červeným a zeleným pásmom a konkrétnymi fázami prípravy. Rozdelené inicializačné skripty a uvoľnenie vykresľovacieho vlákna medzi etapami; pri začatí jazdy sa overlay zobrazí tiež. Jednotlivé pracovné etapy stále obsahujú synchronnú geometriu; nejde o úplný streaming na worker.
- Koreň presmeruje na `game/`. Správa projektu v `studio/`; `editor/`, `vehicles/`, `import/` sú samostatné. Testovacie menu sa zapína odkazom zo štúdia vozidiel. Nie je to bezpečnostná autentifikácia: projektové stránky aj testovací URL parameter sú verejné.

## Kampaň — predvolené herné vyváženie
Začiatok novej kampane: ŠM 11, 200 €. Všetky tri podmienky sa musia splniť súčasne. Cena sa odpočíta jednorazovo, km a počet cestujúcich zostanú kumulatívne. Kilometre sa započítavajú počas kampane, cestujúci pri dokončení spoja. Staršie uloženie sa normalizuje; zachová vlastníctvo, kvalifikácie, peniaze, servis a počítadlá (chýbajúce km sa odhadnú zo súčtu odometrov existujúceho parku). Ak správca vypol štartovacie vozidlo, nová nedotknutá kampaň vyberie prvé povolené.

| Vozidlo | Cena € | Km | Cestujúci |
|---|---:|---:|---:|
| ŠM 11 | 0 | 0 | 0 |
| Ikarus 280.08 | 450 | 18 | 80 |
| Ikarus 280.10 | 650 | 30 | 140 |
| Crossway | 1250 | 65 | 300 |
| Urbanway | 2200 | 120 | 550 |
| SOR NSG 12 | 2500 | 155 | 700 |

Hodnoty sú zvolené pre hru; nie sú reálne ceny vozidiel.

## Vykonané kontroly
- `node src/test.mjs`: PASS základná fyzika, radenie, brzdy, dvere, studený štart, vzduch, kolízie, ekonomika a servis.
- `node tools/test_project21.mjs`: PASS schéma, GLB, editácia mapy a umiestnenie importu, povolenia flotily, export/import kariéry a generovanie ZIP zmeny.
- `node tools/test21.cjs --modular`: PASS inicializácia reálnej Three.js scény s Node/Canvas, všetkých šesť vozidiel, R4 montáž palubovky, tri dvere, projekcia oboch stredov zrkadiel v základnom pohľade pri 4:3 a 16:9 a 3/4 zameranie pre 4:3, 16:9 a 9:16. Viditeľnosť roviny zrkadla z očí pomocou raycastu bez nepriehľadnej prekážky; matematický test zadného smeru odrazu a vlastnej bočnice v odrazovej projekcii. Emulované volania vykresľovania oboch odrazov; po odtrhnutí iba zostávajúci. Kontrola odomknutia, zálohy kariéry, prechodu palubákom bez výmeny vozidla a výberu AI generácie.
- `node tools/test21.cjs dist/Martin_SIM_0.10.021.html`: PASS rovnaké kontroly po extrakcii a vykonaní priamo zabalených offline skriptov. Nie je to test skutočného prehliadača.
- Integrita GLB R4: kontrola hlavičky, dĺžky a čitateľnosti JSON, porovnanie s pôvodnými exportmi (identické bajty). Mesh trojuholníky LOD0/1/2/3: 100 196 / 29 692 / 6 722 / 2 320; počet uzlov 280/152/113/97.
- Integrita ZIP: test archívov a porovnanie aplikovanej aktualizácie so zdrojovým stromom.

## Obmedzenia a odporúčaný manuálny test
V použitom prostredí nebol dostupný funkčný GPU/WebGL prehliadač; Node test využíva Canvas fallback a konštrukciu scény. Preto nie je potvrdený reálny vzhľad odrazov, frekvencia snímkov, audio, rozloženie HTML na fyzických displejoch ani vizuálny prechod loading overlay. Projekcia stredov fyzických zrkadiel je matematicky testovaná pri zameraní; v extrémne úzkom portréte nemusí byť celý kokpit vrátane oboch zrkadiel viditeľný naraz, ale 3/4 umožnia pozrieť na každé. 
Skontroluj v Edge/iPadOS: normálny pohľad a 3/4, či zrkadlá ukazujú vlastnú bočnicu a cestu; po odtrhnutí, či zmizne správne teleso a odraz. Pozri palubovku, dvere, stierače a svetlá Urbanwaya, grafiku loadingu, odozvu menu a výkon v centre. Kĺb AI používa zjednodušené sledovanie trasy, kolízny obrys AI zostáva aproximovaný jedným obrysom. Nejde o nový editor ani overenie celej mapy. GitHub nebol menený ani publikovaný automaticky.
