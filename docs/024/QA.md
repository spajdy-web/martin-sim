# Martin SIM 0.10.024 — Historic Mirror Mounts & Urbanway Starter
Východisko: 0.10.023, samostatný aktualizačný build (1. január 2027).

## Príčiny a opravy
- ŠM 11: pôvodný procedurálny generátor obsahoval stierače, nie funkčné vonkajšie zrkadlá. Hra dopĺňala samostatný pár podľa herných súradníc; exportér mal ďalšiu neprepojenú cestu tvorby zrkadiel.
- Ikarus 280: zdroj obsahoval staré pevné zrkadlá a hra ich skrývala a nahrádzala herným rigom s iným umiestnením. Exporty GLB a AI preto nereprezentovali rovnakú montáž ako hráčov autobus.
- Nový fyzický pár v zdrojových generátoroch ŠM 11 a Ikarus 280, na všetkých 4 LOD. Zrkadlá sú modelované v lokálnom systéme modelu (+Z vpred). Herný adaptér z rovnakých dát odvodí polohu a vytvorí jediný animovateľný pár; statické zrkadlá sa skryjú iba na hráčovom vozidle. AI a samostatný GLB používajú zodpovedajúce statické zrkadlá.
- ŠM: ľavý úchyt na pevnom rohovom paneli, nižšia a viac vonkajšia poloha skla. Pravé nemá nadmerné vysunutie pred čelo. Ľavé sklo má zameranie 3 a pri 16:9 je jeho stred v základnom zornom poli (blízko okraja; na úzkych displejoch môže byť mimo výrezu).
- Ikarus: ľavé sklo je nižšie vedľa vodiča, bližšie k stĺpiku a nie ďaleko pred ním. Pravý úchyt na pevnom bočnom rohovom paneli pred dverami; hlava je viac vyložená do strany, výrazne menej dopredu. Pri požadovanej nižšej polohe treba použiť 3/4 na detailný pohľad, najmä na úzkych obrazovkách.
- Živý odraz na fyzickej ploche, bez HUD okien. Na historickom hráčovom autobuse je v odrazovom priechode vlastné vonkajšie presklenie dočasne vykreslené nepriehľadnejším tónovaným materiálom (aproximácia pri šikmom pohľade na sklo, nie opticky presný Fresnel). V bežnom pohľade ostáva presklenie pôvodné. Geometria, pohyblivý zadný článok, premávka a okolie ostávajú živé. Jemne konvexné zrkadlo naďalej aproximuje širšia zorná výseč virtuálnej kamery; nie je to raytracing.
- Zachované: dve zrkadlá, fyzické kolízne zóny, päť stupňov poškodenia, zameranie 3/4 bez posunu očí, ručné nastavenie Ctrl+šípky a panel, Ctrl+Home/reset, uloženie nastavenia po vozidlách, zrkadlá v reálnom čase. Manuálne korekcie a existujúce poškodenie sa pri aktualizácii nemažú. Ak je uložená korekcia zo starej kalibrácie nevhodná, použiť reset zrkadla; manuálnym nastavením sa poškodenie neanuluje.
- Nové GLB (24 súborov = 3 varianty × 4 LOD × 2 lakovania), exportéry aktualizované vrátane IK exportu stupňov poškodenia. Staršie referenčné obrázky sú archivované, nereprezentujú novú montáž.
- Moderné autobusy, kabíny, cestná sieť, editor, fyzika jazdy, AI generácie a zvuky obsahovo nezmenené. Verziované cache odkazy aktualizované aj v štúdiu.

## Rozmery (herné súradnice: +X vpravo, +Y hore, -Z vpred, metre)
| Typ / strana | Úchyt x,y,z | Stred hlavy x,y,z | Horizontálne FOV |
|---|---|---|---|
| ŠM 11 L | -1.211, 2.08, -7.44 | -1.55, 2.14, -7.43 | 20° |
| ŠM 11 P | 1.205, 2.16, -7.40 | 1.51, 2.18, -7.40 | 24° |
| IK 280 L | -1.25, 2.00, -6.60 | -1.59, 1.98, -6.61 | 22° |
| IK 280 P | 1.25, 2.16, -7.44 | 1.78, 2.19, -7.57 | 28° |

## Kampaň
- Urbanway CNG hráč vlastní od štartu. Skúšobná jazda používa Urbanway. Po nej ho hráč nestráca a pokračuje so svojím autobusom. Ostatných päť vozidiel je zamknutých do skutočného zakúpenia (spoločný katalóg, aj voľná jazda/linka).
- ŠM 11 cena 350 €, 10 km, 40 prepravených cestujúcich (nová vyvážená hodnota zvolená pre tento build; ostatné platené vozidlá majú pôvodné podmienky). Urbanway má štartovaciu cenu 0. Neudeľuje sa náhradný náhodný autobus pri deaktivácii štartovacieho vozidla v štúdiu.
- Migrácia: zachováva odjazdené kilometre, peniaze, kvalifikácie, vozidlá a technické stavy existujúcich kampaní; pridá Urbanway. Len nedotknutý profil 021–023, ktorý nemá nijaký postup, nákup ani stav flotily a mal pôvodné štartovacie peniaze, sa napraví zo ŠM na Urbanway. Rozjazdenému hráčovi sa ŠM neodoberie.

## Vykonané kontroly
| Test | Výsledok |
|---|---|
| Node/Three.js modulárna hra, všetkých 6 vozidiel | PASS, tools/test24.cjs |
| Offline HTML – vykonané vložené skripty, všetkých 6 vozidiel | PASS, tools/test24.cjs |
| Premietnutie paluboviek a zameranie 3/4 pri 4:3, 16:9, 21:9, 9:16 | PASS |
| Vzdialenosť úchytov od nepriehľadnej skutočnej geometrie ŠM a IK | pod 0,002 m pri vzorkovaní stredov montážnych platní; PASS |
| Výhľad na každú fyzickú odrazovú plochu, 9 vzorkovaných lúčov | 9/9 bez nepriehľadnej prekážky pre všetky vozidlá; PASS |
| Historické statické a live montáže | identické svetové polohy stredov úchytu a hlavy, statický pár skrytý pre hráča; PASS |
| Stred ľavého zrkadla ŠM v základnom zobrazení | 16:9 x=-0.919; 21:9 x=-0.700 (NDC), oboje v zornom poli; PASS |
| Odrazové lúče: vlastná bočnica pri vnútornom kraji, stred voľný | ŠM približne 11–13 %; IK približne 10–13 % skúšaných lúčov; PASS |
| IK zalomenie ±0,32 rad: lúče zasiahnu zadný článok v oboch smeroch | PASS pre .08 aj .10 |
| Zmena materiálu skla počas simulovaného render passu a obnova | PASS; testovaný model skutočne obsahuje vonkajšie sklo |
| Náraz do skutočnej mapovej značky, detekcia oboch strán, bez zastavenia autobusu, úrovne poškodenia a zachovanie po prepnutí LOD/kamery | PASS |
| Nová kampaň, migrácia nehranej a existujúcej kampane, dostupnosť vo všetkých režimoch, kúpa len po splnení podmienok | PASS |
| Nastavovanie zrkadiel, trvalosť v kariére a testovacom režime, export/import | PASS |
| Jednotkové testy fyziky, dverí, ekonomiky | PASS (node src/test.mjs) |
| Projektová schéma, GLB import/export, mapové korekcie a uložený postup | PASS (node tools/test_project21.mjs) |
| GLB 2.0 – 24 modelov, jedinečné dva fyzické držiaky, rovnaké súradnice, vnorené komponenty | PASS (python tools/test_glb24.py) |
| Historické validátory geometrie, LOD, dverí a GLB | PASS (historical/sm/tests/validate.mjs, historical/ik/tests/validate.mjs) |
| Release manifest, načítavač a SRI simulácia (zlá verzia, poškodený skript, staré HTML) | PASS |
| Aktualizačný ZIP aplikovaný na 0.10.023, porovnanie obsahu s 0.10.024 | PASS, SHA-256 všetkých súborov |

## Obmedzenia
- V tomto prostredí sa nepodarilo spustiť skutočný WebGL2 prehliadač (chromium nemá binárku, testovací DOM hlási nepodporované webgl2). Overenie je založené na reálnej Three.js geometrii, projekcii, raycastoch, dátach, simulácii vykresľovacích volaní a fyzike. **Nové reálne GPU screenshoty, vizuálna kontrola v Edge/Opera/iPadOS, výkon FPS na hráčovom zariadení ani osobná jazda neboli vykonané.** Predchádzajúce regresie preto neoznačujeme za nezávisle vizuálne potvrdené.
- Tónovanie skla v odrazovom priechode je vizuálna aproximácia. Nastaviteľný živý odraz má jednu perspektívnu kameru na zrkadlo, nie fyzikálne presné zakrivené odrazy.
- Nový kvalitný model SOR NSG 12 a drobná korekcia jeho ľavého zrkadla sú odložené.
- GitHub publikácia nebola vykonaná. Nahrať obsah aktualizačného ZIP-u do koreňa repozitára verzie 023, po deploy otvor /game/?v=0.10.024. Nie je potrebné mazať uloženú kampaň; pri prechode z cache stačí obnova stránky.
