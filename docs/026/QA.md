# Martin SIM 0.11.000 — Map Editor 2.0

Základ: GitHub projekt 0.10.025 zo schválenej aktualizácie SOR NSG 12 R2. Cieľ: editovať mapové dáta bez úprav zdrojového kódu. Existujúce vozidlá a dátové súbory pôvodnej mapy neboli premodelované.

## Používanie
- Otvor `/editor/` z vývojového štúdia alebo priamo. Mapa je celoplošná, palety sú nad mapou.
- Vyber vrstvu; klikni na prvok. Koleso myši približuje; nástroj posunu presúva mapu. Body a vybrané objekty presúvaj ťahaním. Na cestách sa spoločné uzly pohybujú spoločne; dostupné je spojenie/odpojenie, vloženie/mazanie bodu, rozdelenie cesty, zaoblenie rohu.
- Na detailnom zoome sú viditeľné jednotlivé pruhy, deliace čiary a smer jazdy. Vyber pruh, zmeň šírku, značenie alebo povolený smer. Šírka sa dá upravovať aj žltou hranicou. Hodnoty vpravo sa dajú editovať.
- Vrstvy: cesty, linky, zastávky, značky, semafory, priechody, budovy, vegetácia, lampy a mobiliár, koľajnice, ploty, plochy, železničné priecestia, GLB objekty a štartovacie body. Pri orientovaných objektoch je dostupná smerová šípka.
- V linkovej vrstve uprav usporiadaný zoznam zastávok, pridaj alebo odober linku/variant. Trasovanie môže využiť existujúci cestný graf alebo ručne vybrané cesty. Náhľad používa herný výpočet trasy. Linka 10 potrebná pre zácvik je chránená proti odstráneniu.
- Inšpektor poskytuje ponuky známych typov a hodnoty, súradnice, parametre. Vlastné hodnoty majú význam iba pri podpore v hernom generátore.
- Uložiť zapisuje projekt do IndexedDB daného webového originu. Po novom načítaní hry sa použijú zmeny. Undo/redo je v aktuálnej relácii. Záloha JSON je prenositeľná; ZIP export obsahuje publikovateľný projekt a importované GLB. Obnovenie publikovanej konfigurácie nemá mazať kariéru. Lokálny projekt s vlastnými zmenami je nadradený publikovanému.
- Štartovacie body sa používajú vo voľnej jazde; ulož ich s platnou orientáciou a vhodnou polohou na vozovke.

## Technické zmeny
- Spoločný výpočet profilov vozovky pre editor a herný generátor; vlastné šírky a deliace čiary sú uložené v tagoch studio. Automatická normalizácia zastávkových zálivov neprepisuje explicitné šírky.
- Rozšírená schéma mapových editácií vrátane trás, mobiliáru, vegetácie, štartov a vrstiev krajiny.
- Herný graf podporuje trasovanie medzi upravenými zastávkami. Upravené skupiny a fázy semaforov, dopravné značky, lampy, profil pruhov a orientácia štartov sa spracúvajú v runtime.
- Verzia, manifest skriptov a URL cache aktualizované na 0.11.000.

## Vykonané kontroly
| Test | Výsledok |
|---|---|
| npm test | PASS – fyzika, dvere, ekonomika, kolízie, reset |
| npm run test:project | PASS – schéma, GLB, ZIP, kariéra |
| tools/test_editor26.mjs | PASS – inicializácia s reálnymi mapovými dátami, presun spoločného uzla, undo/redo, nové objekty, schéma uloženia a trasa cez graf |
| EDITOR_QA=1 tools/test26.cjs --modular | PASS – herný svet s upraveným pruhom/čiarou, skupinou a fázou signálu, lampou a štartom |
| module a offline smoke | PASS – existujúce vozidlá, zrkadlá, ovládanie a uložený postup v Node + Three.js/Canvas |
| manifest a reprodukcia aktualizačného ZIP | Overenie pri zostavení |
| reálny WebGL, FPS, vizuálne ovládanie myšou/dotykom na Windows/iPadOS | NEVYKONANÉ – prostredie nemalo funkčný grafický prehliadač; Node harness neoveruje pixely ani UX |

## Známe hranice
- Ide o 2D dátový editor, nie 3D render editora ani úpravu výšok terénu. Náhľad pruhov vychádza z rovnakého profilu, nie z presnej výslednej triangulácie všetkých križovatiek a zálivov.
- Pruhy zdieľajú stredovú geometriu cesty; nezávislé splajny, explicitné spojnice lane-to-lane a samostatné tvarovanie zúžení na ľubovoľných bodoch nie sú hotové. Na zmenu profilu v časti cesty ju rozdeľ. Automatické spojenia a prechody naďalej dopočítava hra.
- Značky, priechody, zastávky a semafory môžu byť pri vykreslení zarovnané na vozovku podľa existujúceho generátora. Nie je to úplná slovenská databáza všetkých značiek ani ručný editor každého aspektu svetelnej signalizácie.
- Niektoré procedurálne objekty nie sú samostatnými prvkami zdrojovej mapy (napr. automatické stromy a lampy); využiteľné sú vylučovacie plochy vegetácie, nastavenie osvetlenia úseku a explicitne umiestnené prvky.
- Nie všetky kombinácie nových trás sú priechodné; skontroluj trasu a zastávky v hre. Varianty, ktoré zdieľajú pôvodnú reláciu, nie sú úplne oddelené.
- Offline HTML je iba hra, bez modulárneho editora a lokálne rozpracovaného projektu. Pre editor používaj GitHub Pages alebo lokálny HTTP server. Publikované mapové úpravy možno zahrnúť do nového offline buildu.
- Žiadne nasadenie na GitHub nebolo vykonané.

