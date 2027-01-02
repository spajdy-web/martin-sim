# Martin SIM 0.11.003 · Traffic Control & Lane Tools Update

[Linkové varianty, zácvik a QA](docs/028/QA.md) · [Predchádzajúce úpravy mapy](docs/027/QA.md)

Po uložení mapy v editore obnov /game/ na rovnakej adrese; skontroluj rovnakú revíziu v menu. Záložný JSON možno importovať aj do samostatného offline buildu cez menu hry. Pred vymazaním dát prehliadača exportuj zálohu.

Samostatný statický webový projekt pre simulátor MHD Martin a Vrútky. Navrhovaný názov repozitára: **martin-sim**.

## Spustenie na GitHub Pages

1. Vytvor repozitár `martin-sim` a rozbaľ celý dodaný ZIP.
2. Nahraj obsah priečinka (vrátane súboru `.nojekyll`) do koreňa repozitára na vetvu `main`. Nevkladaj ZIP ako jediný súbor.
3. Na GitHube otvor Settings → Pages → Build and deployment → Deploy from a branch → `main` → `/ (root)` → Save.
4. Po úspešnom publikovaní otvor adresu `https://<pouzivatel>.github.io/martin-sim/`. Všetky cesty sú relatívne, takže funguje aj iný názov repozitára.
5. Pre väčšie zmeny odporúčame GitHub Desktop alebo Git. Žiadny povinný Node server, CDN, externé API ani API kľúč. Na chod verejnej stránky netreba inštalovať npm závislosti.

Lokálne: z koreňa spusti `python3 -m http.server 8000` (Windows alternatíva `py -m http.server 8000`) a otvor `http://localhost:8000/`. Modulárnu verziu neotváraj dvojklikom ako file://; ES moduly, načítavanie dát a IndexedDB potrebujú stabilný webový origin. Pre priame offline hranie spusti `python3 build.py` — v dist/ vznikne jedno HTML s pôvodnými 3D modelmi a mapou.

## Stránky

- `/` – automatické presmerovanie do hry.
- `/studio/` – samostatný rozcestník projektu, export/import konfigurácie a obnovenie publikovanej konfigurácie. V hre nie je odkaz späť do štúdia.
- `/game/` – pôvodná hra, kampaň, voľná jazda, zácvik a diagnostika. Dve fyzické zrkadlá; drž 3/4 na pohľad doľava/doprava. Pri podržanom 3/4 použi Ctrl + šípky na jemné nastavenie, Ctrl + Home vráti výrobný uhol bez opravy poškodenia. Nastavenie „Vypnuté“ vypne odrazy, nie fyzické telesá. Počas pauzy → Nastaviť spätné zrkadlá: vyber stranu a šípkami uprav odraz aj na dotykovej obrazovke. Nastavenie sa ukladá samostatne pre každý typ a stranu; štúdio má izolované optické preferencie.
- `/editor/` – Celoplošná mapa z rovnakých dát ako hra. Výber vrstvy, hľadanie, presun a spájanie uzlov, úprava profilov a značenia pruhov, tvorba kriviek, trasy a zastávky, značky, semafory, priechody, budovy, lampy, vegetácia, koľajnice, štartovacie body, GLB objekty, undo/redo a zálohy.
- `/vehicles/` – šesť vozidiel, zapnutie/vypnutie dostupnosti pre hráča v kampani, revízia, okamžité otvorenie testovacieho menu konkrétneho vozidla. Všetkých šesť vozidiel je predvolene povolených v každom hernom režime, ale vlastníctvo a odomknutie závisí od postupu hráča. Explicitné lokálne nastavenia správcu majú prednosť. Testovací režim sa otvára zo stránky vozidiel. AI výprava používa generáciu hráčovho vozidla.
- `/import/` – import GLB, náhľad s rotáciou a zoomom, kontrola rozmerov a počtu trojuholníkov, aktualizácia uloženého GLB. Importovaný objekt možno umiestniť na mapu; importované vozidlo možno skúšať ako vizuálnu náhradu nekĺbového vozidla s existujúcimi systémami.

## Začiatok kampane

Nový hráč vlastní od začiatku Iveco Urbanway CNG. Skúšobná jazda sa vykoná na tomto autobuse; po jej skončení hráč pokračuje so svojím Urbanwayom. Ostatné vozidlá sa kupujú za existujúcich podmienok (peniaze, kilometre, cestujúci), ŠM 11 má novú cenu 350 € / 10 km / 40 cestujúcich. Pri migrácii sa zachovajú existujúce nákupy a dosiahnutý postup. Len úplne nedotknutý starý profil s bezplatne pridelenou ŠM 11 sa napraví na Urbanway.

Po skúšobnej jazde sú dostupné zácviky všetkých variantov. Úspešný zácvik odomyká iba konkrétny variant aj pre režim Linka. Staršie kvalifikácie sa migrujú podľa ID trás. V editore možno vytvárať alfanumerické linky a viac než dva varianty v skupine.

## Uloženie a zdieľanie

Hra naďalej automaticky ukladá postup v localStorage. Tlačidlá **Uložiť kariéru z menu/počas pauzy** a **Načítať kariéru** v menu pracujú s prenosným JSON. Súbor obsahuje peniaze, kvalifikácie, flotilu, technický stav a ďalšie dosiahnuté kariérne údaje, nie rozpracovanú polohu/čas jazdy. Načítanie nahradí uloženú kampaň po potvrdení. Testovacia jazda, samostatná linka a voľná jazda mimo kampane nezaúčtujú odmenu do skutočnej kampane. Zmeny režimu cez palubný počítač v rámci kampane zachovajú vozidlo a jeho technický stav.

Kariéra sa z offline HTML do GitHub Pages sama neprenesie, pretože web má iný origin. Použi export/import kariéry, ak ho starší build ponúka; pri prechode zo staršej verzie bez exportu je potrebné získať pôvodné údaje prehliadača.

Úpravy štúdia sa ukladajú v IndexedDB na rovnakom webe; po uložení a novom otvorení hry sa aplikujú. Nie sú tým automaticky zapísané na GitHub. Stiahni **Export ZIP**, rozbaľ `data/project.json` a `assets/imported/` do koreňa repozitára, nahraď súbory a commitni. Na inom zariadení bude publikovaná verzia dostupná po redeployi. Na zariadení, kde existuje lokálna konfigurácia, použi „Obnoviť publikovanú konfiguráciu“; vymaže sa lokálna konfigurácia, nie kariéra. GLB súbory sa ukladajú podľa revízie; pri prenose mimo GitHubu treba preniesť aj ich, nie len JSON. Verejné Pages neobsahujú prihlásenie ani serverový upload; editor každého návštevníka mení len jeho lokálne dáta.

## Blender

Export: File → Export → glTF 2.0 → **GLB**, metre, +Y hore, -Z dopredu, aplikovať transformácie, textúry vložené v súbore, bez Draco/meshopt, bez kostry. Vizuálny test vozidla je statický import v základnej polohe, využi základný rozmer a existujúci podvozok/kolízie. Pri náhrade exteriéru neexportuj vonkajšie zrkadlá; simulátor spravuje vlastné dve. Dvere, budíky, kolesá, animácie, pohyblivý kĺb a LOD sa z ľubovoľného Blenderu automaticky neprevezmú. Podporované sú základné mesh/PBR materiály, vložené obrázky a transformácie. Vstavané modely, dynamický mech, historické kabíny a animácie zostávajú v existujúcom generátore.
Nové GLB objekty na mape sú zatiaľ dekorácie. Editor upravuje profil pruhov a značenie, spoločné uzly, zastávky a trasy. Hra zmeny spracuje cez existujúci generátor; jednotlivé pruhy nie sú samostatné ľubovoľné 3D splajny.

## Organizácia

| Cesta | Obsah |
|---|---|
| index.html, studio/, app/home.js | Presmerovanie do hry, samostatný rozcestník a správa konfigurácie |
| game/, app/bootstrap.js | Herné HTML, CSS a spustenie |
| src/engine/ | Fyzika, kamera, AI, mapa, terén, trasy, fázy hry |
| src/vehicles/ | Vozidlá, zrkadlá, kabíny, historický adaptér |
| src/buildings/ | Procedurálne budovy, priemysel, dominanty |
| src/sounds/ | Zvuková logika |
| data/map/ | Samostatné JSON: cesty, budovy, zastávky, linky, vegetácia, značenie atď. |
| data/terrain.json | Výškové dáta |
| data/scripts.json | Poradie existujúcich runtime modulov |
| data/project.json | Verzionovateľné nastavenia a lokálne korekcie |
| assets/vehicles/, assets/sounds/ | Binárne GLB a WAV |
| assets/imported/, assets/buildings/ | Importované alebo budúce samostatné modely |
| historical/ik/, historical/sm/ | Zdrojové generátory, exporty GLB a pôvodné kontroly |
| shared/, editor/, vehicles/, import/ | Zdieľané služby a samostatné stránky |
| vendor/ | Lokálna knižnica Three.js a licencia |
| docs/, tools/ | QA, dokumentácia, vývojové nástroje |

Existujúce herné skripty sú oddelené podľa domény, no stále zdieľajú závislosti v explicitnom poradí `data/scripts.json`. Kompletný prepis všetkých globálnych väzieb na ES moduly nie je súčasťou tejto migrácie. `bootstrap.js` je ES modul. `build.py` je voliteľný export jednej HTML hry z rovnakých súborov; nepoužíva lokálne rozpracované štúdio ani importované GLB náhrady.

## Testy

`npm test`: čistá fyzika, dvere, ekonomika a reset. `npm run test:project`: schéma, GLB, editácia mapy, ZIP a kariéra. Pre smoke testy nainštaluj vývojový balík cez `npm install` a spusti `npm run test:smoke` alebo `npm run test:offline`. Smoke test používa Node + Canvas a reálnu Three.js scénu bez GPU. Staršie číslované testy a nástroje na extrakciu dát sú archivované pre spätnú kompatibilitu dokumentácie; niektoré očakávajú starý jednotný JSON alebo cesty pred migráciou. Aktuálne podporované testy sú vyššie.

- [QA a zmeny 0.10.025](docs/025/QA.md)
- [QA a zmeny 0.10.024](docs/024/QA.md)
- [QA a zmeny 0.10.023](docs/023/QA.md)
- [QA a zmeny 0.10.022](docs/022/QA.md)
- [QA a zmeny 0.10.021](docs/021/QA.md)
- [QA a zmeny 0.10.020](docs/020/QA.md)
- [Predchádzajúci build](docs/019/QA.md)
- [História starších buildov](docs/README_legacy.md)

Mapové podklady: © OpenStreetMap contributors (ODbL, https://www.openstreetmap.org/copyright), Copernicus DEM GLO-30. Zachované pôvodné atribúcie aj licencia Three.js v vendor/.

## Aktualizácia a cache (0.11.003)

Nahraj všetky súbory aktualizačného ZIP-u naraz, vrátane data/build-manifest.json. Po dokončení Pages deploymentu otvor /game/?v=0.11.003. Pri prvom prechode zo starej cache môže byť potrebné raz obnoviť stránku; nemaž uloženú kampaň. Herné skripty majú verziované URL aj SRI SHA-256 podľa manifestu. Pri zmene herných skriptov na vývojovej vetve regeneruj manifest príkazom python3 tools/manifest29.py a skontroluj ho cez --check. Pri ďalšom vydaní aktualizuj aj verziu v generátore, načítavači, HTML a v spoločných importoch.

## 0.11.003 — Semafory a pruhy
Podrobný postup editácie radičov, fázovania, nočného blikania, priradenia pruhov, priechodov, automatických značiek a vyhradených BUS pruhov: [QA a návod](docs/029/QA.md).
Automatické značky: na novej mapovej revízii najprv spusti hru, následne obnov editor, ktorý načíta aktuálny inventár.
