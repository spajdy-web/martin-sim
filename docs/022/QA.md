# Martin SIM 0.10.022 — Cockpit & Mirrors Hotfix

## Východisko a audit
- Zdroj: kompletný modulárny ZIP 0.10.021, zachovaný ako záloha. Porovnané aj súbory 0.10.020 v staršom zdrojovom strome.
- V 0.10.020 sa moderná kabína kreslila ako samostatná scéna s kamerovo viazanou palubovkou. V 0.10.021 sa geometria tejto palubovky zmenšila na 40 % a FOV sa rozširovalo až na 112° kvôli dvom zrkadlám. Súčasne sa pri pohľade z kabíny SOR a Crossway schovávala celá karoséria; umelé stĺpiky neboli prepojené so skutočným vozidlom. Urbanway R4 už mal fyzickú montáž palubovky.
- 0.10.022 ruší druhý vykresľovací prechod kabíny s čistením hĺbky. Zachováva existujúce modely, prístroje, ovládače a obrazovky. SOR a Crossway používajú svoje skutočné škrupiny, podlahy, okná a sedadlá, palubovka je pevne namontovaná do nich. R4 používa schválený model, kalibrované umiestnenie existujúcej palubovky a Martinteku; jeho zdrojový model a GLB sa nezmenili. SOR a Crossway majú menej tmavé presklenie hráčovho vozidla, bez zmeny materiálov AI.
- Historické vozidlá používajú pôvodné analógové palubovky. Ich existujúca navigačná karta HUD je dostupná aj v kabíne (P skryje/zobrazí), bez vkladania nehistorického digitálneho prístroja.
- Opravené priradenie klikateľnej plochy Martinteku pri moderných palubovkách; zachované ovládače a pôvodné rozhranie výkonov.
- Žiadne nové vozidlá, žiadna zmena mapy, ciest, terénu, editoru, dopravného značenia, zvukov, ekonomických cien alebo generovania prostredia. Pôvodný loading screen, AI generácie a architektúra zostali.

## Individuálna kalibrácia
Všetky súradnice v metroch voči hnacej/zadnej náprave vozidla, +X vpravo, +Y hore, -Z vpred; hodnoty sú herná kalibrácia existujúcich modelov, nie meranie reálnych vozidiel. Zdroj: `src/vehicles/cockpit-profile.js`.

| Vozidlo | Oči vodiča (x, y, z) | Základný vertikálny FOV | Ľavý úchyt (x,y,z) | Pravý úchyt (x,y,z) |
|---|---|---:|---|---|
| Urbanway R4 | -0.65, 1.94, -7.72 | 57° | -1.20, 2.72, -8.46 | 1.21, 2.72, -8.42 |
| SOR NSG 12 | -0.67, 2.04, -7.43 | 61° | -1.24, 2.76, -8.10 | 1.15, 2.76, -8.20 |
| Crossway LE | -0.67, 1.98, -7.62 | 58° | -1.25, 2.76, -8.32 | 1.24, 2.68, -8.52 |
| ŠM 11 | -0.66, 2.13, -6.49 | 65° | -1.17, 2.56, -7.32 | 1.17, 2.56, -7.43 |
| Ikarus 280.08 | -0.69, 2.16, -6.30 | 61° | -1.19, 2.72, -7.24 | 1.16, 2.68, -7.65 |
| Ikarus 280.10 | -0.69, 2.16, -6.30 | 61° | -1.19, 2.72, -7.24 | 1.16, 2.68, -7.65 |

Ikarusy majú samostatné konfiguračné záznamy, rovnakú polohu očí a základné rozmery predného článku. Pri portréte sa mení iba projekcia, nie miesto očí ani mierka geometrie. Dve zrkadlá nemusia byť naraz v zornom poli. Ľavé a pravé rameno Ikarusu má individuálny úchyt, nie polohu odvodenú len z celkovej dĺžky. Na všetkých 12 úchytoch bolo vzorkovaním overené, že úchyt fyzicky siaha ku geometrii karosérie (odchýlka stredu pod 5,25 cm, teda v rámci šírky montážnej platne).

## Zrkadlá a ovládanie
- 3 / 4 podržať: plynulý pohľad na konkrétne fyzické sklo bez posunu očí.
- Počas podržania 3 / 4: Ctrl + šípky — jemná korekcia po 0,0045 rad (~0,26°), rozsah ±0,10 rad (~5,7°) na os.
- Ctrl + Home pri zameranom zrkadle: reset iba korekcie vodiča, neodstráni poškodenie.
- Ctrl + 1 až 4 pri dverách ostáva pôvodná skratka. Pri nastavovaní treba najprv podržať 3 alebo 4, až potom Ctrl. Šípky sa odstránia zo vstupu jazdy.
- Výrobný uhol, uhol vodiča (career.mirrorAdjustments[id][side]) a deformácia nárazom zostávajú nezávislé. Nastavenie sa ukladá per typ vozidla do existujúcej kariéry vrátane exportu/importu uloženého súboru. Staré savy bez poľa používajú výchozí nulový offset. Testovacia relácia používa izolovanú kópiu. Odtrhnuté zrkadlo nastaviť nemožno.
- Zachovaná fyzická kolízia, poškodený držiak, ohnutie, praskliny, krátkodobý odpadnutý objekt, vypnutie odrazu po odtrhnutí. Rozlíšenie 292 px (normálne) / 192 px (znížené) na výšku, zrkadlá vykresľované každý frame, vzdialenosť 50 % / 25 %, nezmenené. Nastavenie Off vypína odraz, nie teleso.
- Odraz získava obraz reálnej 3D scény vrátane vozidla pomocou pôvodnej asymetrickej reflexnej kamery; UV sú zrkadlovo otočené správnym smerom.

## Vozový park
Jediná funkcia availableVehicle kontroluje existenciu, povolenie správcom a skutočné vlastníctvo v kampani, na linke aj voľnej jazde. Zamknuté položky sú viditeľné a neaktívne, aj historické. ŠM 11 je štartovací voz; existujúce vlastníctvo a postup zachované. Testovacia relácia otvorená z /vehicles/ je jedinou výnimkou; zmeny testu sa neukladajú do kariéry. Pôvodný režim voľnej/riadnej samostatnej jazdy mimo kampane naďalej nepripisuje jej ekonomiku.

## Vykonané testy
Smoke harness `tools/test22.cjs` používa Node, Canvas a skutočné Three.js geometrie a matice, nie vykresľovanie WebGL. Rovnaký test modulárneho zdroja a finálneho samostatného HTML:
- Všetkých 6 autobusov: spustenie, montáž moderných paluboviek s existujúcimi ovládačmi (3 moderné), súradnice očí, projekcia stredu a rohov displeja/PC pri 4:3, 16:9, 21:9, 9:16; geometrická kontrola línie pohľadu na oba moderné displeje. Historické: projekcia stredov analógových budíkov. Pri všetkých pomeroch strán 3/4 zameria stred skla, oko zostane v pôvodnom bode.
- 12 zrkadiel: priamy lúč z očí ku stredu skla bez nepriehľadnej prekážky, uhol pohľadu na čelo skla, prienik montážnej platne s karosériou, geometrická kontrola smeru odrazu.
- Pre každý odraz 100 vzorkovaných lúčov (20 × 5), prienik so skutočnou geometriou autobusu z virtuálnej kamery. Výsledok vo forme počtu zásahov, nie presného pixelového pokrytia; ráta iba zadnú časť karosérie za lokálnym z=-1 m, správny vnútorný okraj po prevrátení UV.
| Vozidlo | Ľavý / 100 | Pravý / 100 |
|---|---:|---:|
| Urbanway R4 | 10 | 15 |
| SOR NSG 12 | 10 | 15 |
| Crossway LE | 12 | 19 |
| ŠM 11 | 9 | 15 |
| Ikarus 280.08 | 11 | 14 |
| Ikarus 280.10 | 11 | 11 |

- Ikarus 280.08 aj 280.10: pri zalomení -0,32 a +0,32 rad test zaznamenal prieniky s geometriou skutočného zadného článku v jednej alebo oboch zrkadlových projekciách (42 a 39 zásahov z 96 vzoriek).
- Ručná korekcia oboch zrkadiel, zachovanie poškodenia po prepnutí kamery a historickej LOD 0/1, Ctrl+Home bez opravy, odtrhnutie, zákaz nastavovania odtrhnutého, reset poškodenia, dva/ jeden render pass za frame na základe stavu. Kontrola vstupu šípok bez riadenia počas korekcie.
- Bez zmeny vlastníctva po šiestich vývojových testoch, otvorenie kampane/linky/voľnej jazdy s vlastneným a zamknutým vozidlom, trojpodmienkový nákup, prepnutie výkonu bez výmeny vozidla, import/export kariéry s uloženou korekciou, AI generácie a pomer vzdialeností zrkadiel.
- `npm test`: PASS fyzika, prevodovky, retarder, dvere, vzduch, kolízie, odmeny, palivo a servis.
- `node tools/test_project21.mjs`: PASS schéma, GLB, mapové korekcie v testovacej kópii, konfigurácia vozového parku, uloženie kariéry, ZIP. Žiadne zmeny dodanej mapy.
- Offline export obsahuje identické runtime skripty, lokálnu Three.js, herné dáta a zvuky; test načítal zabalené skripty, bez HTTP a CDN. Kontrola ZIP: aktualizačný archív obsahuje presne nové a zmenené súbory oproti pôvodnému 0.10.021; aplikácia na pôvodný archív rekonštruuje kompletný strom 0.10.022 bajt po bajte.

## Čo nebolo možné vizuálne otestovať
V dostupnom prostredí nebol funkčný Chromium/WebGL2; test hlásil “THREE.WebGLRenderer: webgl2 is not supported”. Neboli vytvorené reálne screenshoty ani merané FPS na Windows, Androide alebo iPade. Geometrické projekcie a raycast nie sú dôkazom vizuálnej čitateľnosti textu, skutočných shaderov, odrazov premávky, kolízií pri hraní či správneho obrazu pri každom náklone. Preto treba reálne prejsť kabíny so zapnutými batériami, zrkadlá 3/4, ľahký aj silný kontakt s objektom a prechod cez deň/noc. Testovanie klávesu s Ctrl je vykonané syntetickými udalosťami, nie fyzickou klávesnicou. Kompletné premodelovanie kabín SOR a Crossway zostáva mimo rozsahu. Statická importovaná náhrada vozidla nemusí mať zodpovedajúce uchytenia; kalibrácie platia pre šesť vstavaných modelov. Pôvodné textúry a GLB modely ostali bez zmeny. Žiadna záruka konkrétnych FPS; odstránil sa jeden samostatný render kabíny, ale namiesto skrytej karosérie sa teraz v kabíne kreslí skutočný interiér a karoséria.

## Inštalácia
- Offline HTML otvor lokálne; uloženie je kompatibilné s pôvodným formátom exportu kariéry.
- GitHub: rozbaľ aktualizačný ZIP do koreňa čistého 0.10.021 a povoľ prepísanie existujúcich súborov. Alternatívne nahraď celý strom kompletným ZIP-om. Ak máš vlastné lokálne úpravy týchto súborov, najprv ich zálohuj alebo zlúč v Gite.
