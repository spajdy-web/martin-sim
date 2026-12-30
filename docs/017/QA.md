# Martin SIM 0.10.017 · QA a zmeny

## Zmeny voči 0.10.016

- Pridaný izolovaný test historických vozidiel so šiestimi kombináciami typu a náteru, voľbou linky alebo voľnej jazdy, časom, obsadením a asistentom radenia.
- Podlaha Ikarusu má pri oboch čelách orezaný profil. Pôvodná maska, svetlomety, nárazník a bočné lišty ostali. Nové sú papierové tabule, pripojenie mechanických prístrojov a kĺbu k simulácii.
- Pridané samostatné poškodenie a servis zrkadiel hráča, diagnostika pod tlačidlom Test, kontrola stĺpov podľa fyzickej polohy, nie stredov križovatiek.
- Po prvom teste sa zmenšilo vytočenie ohnutého ramena, aby sa teleso nedostalo do bočnice. Opravené spracovanie prázdnych položiek AI dopravy. Predchádzajúce súbory ostali bez zmien.

## Vykonané kontroly

- Node, Three.js a náhradný DOM s Canvasom. Skript tools/test17.cjs načítal finálny vložený kód HTML a spustil hernú slučku. Overil tri modely, počty dverí, prepnutie oboch lakovaní a LOD 0 až 3, zmenu tabuľovej textúry a jej opakované použitie, jazdu vpred, cúvanie, počet kolíznych častí, manuálne preradenie a návrat k pôvodnej kariére. Zmena náteru sa vykonala programovo. Pri štarte testu je zapnutá jazda bez ľudí. S cestujúcimi sa overila príprava dopytu, nie celá linka.
- Obe strany každého z troch autobusov prešli sekvenciou poškodenia 0 až 4 a resetom. Presun cez stĺpik vybraný zo skutočných máp na x −1218,30 a z 1451,20 aktivoval poškodenie bez zmeny rýchlosti. Test použil pripravené súradnice pred a po kontakte. Ďalší výpočet toho istého kontaktu nezvýšil poškodenie. Kontrolovalo sa uloženie do stavu vozidla, zmena kamery a LOD, prenos do ďalšej jazdy, zmena kvaterniónu kamery a počet volaní náhradného vykresľovača po odtrhnutí.
- Pre každý historický voz sa vzorkovala výška na 13 bodoch jedného oblúka kruhového objazdu a na 13 bodoch jedného mostného segmentu. Nešlo o kompletnú jazdu po kruhovom objazde a nadjazde.
- tools/test_ui114.cjs overil voľnú jazdu Crosswayom, ponuku 51 možností v palubnom počítači, prechod na ďalší výkon bez výmeny vozidla, zrkadlá a cyklus displeja SOR. V tools/test17.cjs prešli aj krátke štarty Urbanway, SOR a Crossway. src/test.mjs prešiel pre vozidlové systémy, brzdenie, vzduch, kontakt prívesu, hospodárenie a odmeny. tools/test_scene116.mjs overil zostavenie scény, svetlá, radar, priechody a cestné profily. Podrobné výpisy sú v docs/017.
- Generátory a GLB prešli 56 kontrolami pre Ikarus a 43 pre Karosu vrátane kontrol dverí voči schodom, normál, animácií a vložených údajov. Protokoly sú v historical/ik/tests a historical/sm/tests. Blender Cycles vyrenderoval predné a zadné čelo 280.08 a päť póz pravého zrkadla. Na renderoch nie je viditeľný pôvodný presah podlahy cez svetlá. Póza 4 ukazuje stav po odpadnutí. Rendery sú kontrolné pohľady mimo hry.

## Výkon a známe obmedzenia

Počet trojuholníkov základnej geometrie podľa generátora pred pridaním modulov hry.

| Typ | LOD 0 | LOD 1 | LOD 2 | LOD 3 |
|---|---:|---:|---:|---:|
| ŠM 11 | 71 238 | 22 854 | 5 978 | 1 208 |
| 280.08 | 72 414 | 26 184 | 6 228 | 2 082 |
| 280.10 | 77 136 | 25 030 | 5 978 | 1 836 |

V prostredí nebol dostupný funkčný Chromium/WebGL 2. Konzola testu preto hlási prechod na náhradný Canvas. Modely 3D a poškodenie vyžadujú WebGL 2 pre plnohodnotné zobrazenie. FPS, pamäť GPU, reálne draw calls, obraz vodiča a odrazy cez deň aj v noci, dotykové ovládanie a dlhšia jazda na Windows, Androide a iPadOS sú neoverené. Kontrola exportu nenahrádza test všetkých pohľadov v hre. Komplexná kontrola tesnosti všetkých plôch a všetkých statických a pohyblivých prekážok sa nevykonala. Na všetkých linkách a službách sa neodjazdili celé spoje.

Simulácia využíva aproximácie uvedené v Integracia.md. Zrkadlá používajú spoločnú náhradnú geometriu uchytenia. Neprebehla vizuálna kontrola prípadného prekrytia so zabudovanými dielmi SOR. Herná kamera zrkadla používa kalibrovaný základný výhľad, praskliny v kabíne sú prekrytie obrazu. Kontakty s detailmi menšími ako vzorkovací krok, s mostmi a pri úplne tesných manévroch môžu byť nepresné. Pri prvom prepnutí modelu alebo LOD môže generovanie krátko pozastaviť snímku. Už načítané úrovne sa držia v pamäti.

## Opakovanie

Použi Node s dostupným @napi-rs/canvas. Spusti python3 build.py index.html, node src/test.mjs, node tools/test17.cjs index.html, node tools/test_ui114.cjs index.html a node tools/test_scene116.mjs. Kontroly GLB sú popísané v Integracia.md.
