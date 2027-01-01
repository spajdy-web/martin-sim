# Martin SIM 0.10.023 — Physical Mirror Calibration

## Východisko a rozsah
Zdroj: 0.10.022; archív repozitára, ktorý používateľ poslal, bol zhodný v spoločných aplikačných súboroch. Cache bola používateľom potvrdená ako príčina starého zobrazenia zámkov vozidiel. Vlastníctvo a kampaň preto neprepisujeme. Geometria modelov, kamery vodiča, zorné polia kabín, palubovky, mapové a dopravné dáta, vozidlové GLB, fyzika jazdy, ekonomika a konfigurácia editora zostali zachované. Nevykonané premodelovanie kabín nie je súčasťou tohto hotfixu.

## Čo sa opravilo
- Šesť individuálnych konfigurácií zrkadiel v src/vehicles/cockpit-profile.js (MIRROR23, chassis-local metre: +X doprava, +Y hore, -Z dopredu).
- Ikarus: ľavý úchyt z okolia strechy na pevný stĺpik pri vodičovi (x=-1,25; y=2,08; z=-6,60), zrkadlo nižšie a bližšie k vodičovi. Pravé na pevný strešný lem (1,13; 2,88; -7,65), rameno vystupuje dopredu tak, aby bola plocha za/cez predné sklo viditeľná a nebola za stĺpikom.
- ŠM 11: obe platničky na pevnom krémovom prednom rohovom paneli pri y=2,08, z=-7,45. Žiadny úchyt na skle ani pohyblivom krídle dverí.
- Urbanway: ľavý úchyt v pevnej hornej časti A-stĺpika, kratší presah k vodičovi. Pravý jemne doladený. Crossway pevný strešný lem. SOR pevná predná maska; pravá hlava mierne znížená.
- Každá platnička, dve ramená a spojovacia časť sú spojené, spolu s krytom a reflexnou plochou. Pôvodné duplicity sú naďalej skryté. Systém nárazov používa aktualizované fyzické časti a horizontálnu projekciu dĺžky ramena.
- Konvexná optika: jeden živý render na každé neodtrhnuté zrkadlo, každý vykreslený snímok. Stredný odrazový lúč vychádza z aktuálnej normály fyzického skla, polohy očí a zákona odrazu. Jednokamerová širokouhlá aproximácia konvexity, nie plnohodnotný ray tracing s odrazom na zakrivenej ploche. Horizontálny optický uhol sa kalibruje samostatne pre každé vozidlo a stranu. Textúra sa zobrazuje na skutočnom fyzickom telese (prevrátené UV na správnu stranu odrazu). Žiadne HUD zrkadlo.
- Zachovaná pôvodná kvalita render targetov 292/192 px na výšku, vzdialenosť 50 % / 25 %, najviac dva zrkadlové rendery na frame, pri odtrhnutí sa príslušný render preskočí.
- Kamera 3/4 drží pôvodnú polohu očí a pozerá na plochu, nie na zadný kryt. Základný pohľad vodiča a palubovky sú nezmenené.

## Ovládanie a ukladanie
- Drž 3 (ľavé) alebo 4 (pravé). Ctrl + šípky menia uhol po 0,0045 rad (~0,26°); v tomto režime šípky nejazdia.
- Ctrl + Home vráti manuálny uhol na nulu. Fyzické poškodenie sa tým neopravia.
- Pauza → Nastaviť spätné zrkadlá: samostatný malý ovládací panel bez obrazovky odrazu. Počas nastavovania stojí herný čas; vyberieš stranu, použiješ šípky či dotyk a Hotovo sa vráti do pauzy. 3/4 prepínajú stranu aj v paneli.
- Úpravy v hre sa ukladajú v martinskej kariére podľa ID typu a strany zrkadla; fungujú v kampani, na linke aj voľnej jazde, sú súčasťou uloženého JSON kariéry. Štúdio má vlastné preferencie v lokálnom nastavení prehliadača, neovplyvňuje kampaň, peniaze ani vlastníctvo.
- Limit ±0,10 rad (~5,7°) na os; odtrhnuté zrkadlo sa nedá manuálne nastavovať. Manuálny uhol a deformácia sa aplikujú samostatne. Ak bol odraz vypnutý, panel ponúka Zapnúť odrazy.

## Geometrické výsledky (všetky vozidlá)
| Vozidlo | Optika Ľ / P, horizontálne | Podiel lúčov zasahujúcich vlastnú karosériu Ľ / P | Odchýlka kotvy od pevného povrchu | Priechod lúčov z očí na plochu Ľ / P |
|---|---:|---:|---:|---:|
| Iveco Urbanway R4 | 19° / 25° | 11% / 11% | 0.001 / 0.002 m | 9/9 / 9/9 |
| SOR NSG 12 | 22° / 27° | 11% / 10% | 0.008 / 0.002 m | 9/9 / 9/9 |
| Irisbus Crossway LE | 21° / 25° | 14% / 14% | 0.000 / 0.000 m | 9/9 / 9/9 |
| Karosa ŠM 11 | 17° / 23° | 12% / 14% | 0.003 / 0.003 m | 9/9 / 9/9 |
| Ikarus 280.08 | 19° / 25° | 14% / 14% | 0.000 / 0.017 m | 9/9 / 9/9 |
| Ikarus 280.10 | 19° / 25° | 14% / 14% | 0.000 / 0.017 m | 9/9 / 9/9 |

Metodika: reálne Three.js objekty a matice, raycasting na skutočnú geometriu. Samostatne odskúšaných 12 úchytov; čiara od oka k stredu aj deviatim vzorkám plochy (mriežka cez vnútorných 70 % zrkadla) bez nepriehľadnej prekážky. 100 odrazových lúčov na stranu v strednej oblasti projekcie, nie plošné meranie fotografie; centrálne stĺpce odrazu bez vlastnej karosérie, jej lúče pri vnútornom kraji (pred horizontálnym UV prevrátením na opačnej strane). Reálny odraz môže obsahovať presklenie, pohyb vozidiel a viditeľnú časť interiéru za oknom pri kraji. Pri zalomení ±0,32 rad Ikarusu raycasting zasiahol aj zadný článok v oboch smeroch; merané konfigurácie v rovine, pri iných uhloch sa prirodzene mení pokrytie.

## QA (vykonané)
- test23.cjs --modular a spustenie vložených modulov z offline HTML cez DOM/Canvas harness: všetkých šesť vozidiel, 4 pomery strán, 12 fyzických úchytov a viditeľnosť odrazových plôch, smer centrálneho odrazového lúča, rozsah odrazu, bok na okraji, stred čistý, článok Ikarusu pri ±0,32 rad, ovládanie a reset bez opravy poškodenia, odtrhnutie a preskočený render, zachovanie poškodenia pri kamere a LOD, vlastníctvo v troch režimoch, prenosný save. Samostatný panel vrátane izolovaného uloženia a znovunačítania preferencie štúdia.
- Skutočné kontaktné testy s existujúcim označníkom/značkou mapy cez physical17 (sweep na 12 zrkadlách), zistené poškodenie, bez per-frame opakovania a bez neprirodzeného zastavenia, prenos do technického stavu.
- test_bootstrap23.mjs: lokálne simulované načítanie, kontrola správneho manifestu a poradia 33 modulov; odmietnutý nesprávny manifest, poškodený JS a stará značka HTML. SRI overené kryptograficky a testovaným stubom script elementu, nie reálnym sieťovým prehliadačom.
- test_project21.mjs, test_glb20.mjs, src/test.mjs: úspešné. Mapa/asset a save kontrakt, GLB parser, jadro jazdnej fyziky a dverí, servis/odmeny.
- Vygenerovaný offline build s vloženými skriptmi a zdrojmi. SHA kontrola manifestu a kontrola presnej rekonštrukcie dodaného GitHub ZIP-u aplikovaním update archívu na používateľov martin-sim-main.zip.

## Obmedzenia
- V tomto prostredí nie je funkčné WebGL 2 pre vizuálny browser test (lokálny Chromium má chýbajúcu binárku; fallback Canvas nie je dôkaz skutočného zobrazenia odrazov). Geometrické výsledky sú analytické; reálnu kvalitu vyobrazenia, FPS, WebGL/SRI na iPade a vizuálnu správnosť hardvérového odrazu treba overiť na zariadení. Špecificky ešte nebol overený nočný render, všetky natočenia poškodenia, krajné rohy tvárí a vysoko detailný pohľad v reálnom WebGL.
- Je to optická aproximácia širšieho zrkadla. Nie fyzikálne presné zakrivené odrazové lúče pre každý pixel; pri malej vzdialenosti sa veľkosť objektov môže odlišovať od reálu.
- Pri prvom načítaní zo 022 musí prehliadač dostať nové HTML. Verzia URL a hash chránia nové načítanie pred zmiešaním buildov, ale nemôžu zmeniť už úplne staré HTML uložené v cache. Raz treba obnoviť po dokončení nasadenia (bez mazania kariéry).
- Testovaná poloha očí je existujúca; nejde o premodelovanie kabín. Lokálne nastavenie prehliadača neputuje automaticky na iné zariadenie. Kariérne nastavenia sa prenášajú exportom/importom uloženia.

## Nasadenie
1. Rozbaľ aktualizačný ZIP priamo do koreňa repozitára, súbory prepíš. Pridaj aj nový data/build-manifest.json a .nojekyll.
2. Commitni naraz, vyčkaj na dokončenie GitHub Pages deploymentu. Otvor /game/?v=0.10.023 a skontroluj verziu v menu. Hru možno otvoriť aj cez koreňový index.
3. Na nasadenie od nuly použi kompletný GitHub ZIP. Na offline test je samostatný HTML. GitHub repozitár nebol priamo zmenený.
