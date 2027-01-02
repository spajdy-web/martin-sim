# Martin SIM 0.11.003 — Traffic Control & Lane Tools
Východisková verzia 0.11.002. Dátum 2. januára 2027.

## Práca v editore

### Semafory
1. Vrstva **Semafory** → vybrať existujúci bod alebo Pridať prvok.
2. Vybrať typ, uchytenie, výšku, orientáciu, šípku a odpočtový displej (červená, zelená, oboje alebo bez neho).
3. **Priradiť pruh kliknutím**: kliknúť na konkrétny pruh v mieste stopčiary. Zopakovať pre ďalšie pruhy; priradenie zobrazuje farebnú os a stopčiaru. Fyzická poloha stĺpika nie je platnosť signálu.
4. **Nový radič** alebo existujúci radič → zadať identifikátor signálnej skupiny (A, B, P1 atď.). Viac fyzických hláv tej istej skupiny na tom istom radiči má spoločný stav.
5. Vo fázovom pláne sa dá pridávať, odoberať a meniť poradie 2–24 fáz. V každej zadať trvanie zelenej a názvy skupín, ktoré majú v tejto fáze voľno (oddelené čiarkou). Nastaviť žltú, medzičas všetky červené, červenú + žltú, posun cyklu.
6. Nočný režim: **Od 22:00, Do 06:00** (alebo iný interval). Funguje aj cez polnoc; po vypnutí vozidlové signály blikajú na žlto, pešie/cyklistické sú zhasnuté, odpočty sú prázdne. Prázdne obe polia znamenajú nepretržitú prevádzku. Čas náhľadu sa dá zvoliť ručne.
7. Pre pešie signály: vrstva Priechody → typ traffic_signals → rovnaký radič a pešia skupina. Vytvára dve protiľahlé hlavy jedného stavu. Samostatné hlavy možno vytvoriť i vo vrstve Semafory a priradiť tej istej skupine. Pri samostatných hlavách vypni nepotrebné automatické hlavy vo vrstve automatických prvkov.
8. Uložiť projekt, obnoviť hru. Zmeny fungujú na rovnakej adrese GitHub Pages; pri offline HTML použiť export zálohy JSON a import mapy.

### Pruhy
- V režime úpravy pruhov sú na vybranej ceste viditeľné uzly **všetkých pruhov**, klik na uzol priamo zvolí pruh a jeho vlastný bod. Geometria využíva nezávislé polohy a šírky v normalizovanej dĺžke cesty. Biela os cesty zostáva samostatným základom.
- Nový BUS pruh v smere/proti smeru pridá krajný 3,5 m pruh bez prepisu existujúcich uzlov. Existujúci sa dá prepnúť na BUS. BUS pruh je označený na mape a vozovke, generuje informačnú značku; bežná AI nepoužíva vyhradené pruhy v plánovaní a spawne. Pridanie na ľavý okraj aktualizuje vyššie indexy referovaných pruhov.
- Samostatný rýchlostný limit pruhu (dediť cestu / vlastná hodnota) sa použije v AI aj v HUD a vyhodnotení rýchlosti hráča, kde sa vyhodnotenie používalo už predtým.
- Existujúce ručné spojenie koncových uzlov pruhov, zánik šírkou 0, šípky, povolené smery a úpravy čiar zostali. Napojenia sú viazané na spoločný topologický uzol cesty rovnakej úrovne, nie na voľnú Bézierovu krivku medzi nespojenými cestami.

### Automatické prvky a značky
- Vrstva **Automatické značky / semafory** fialovou: skutočné pozície z generátora hry (publikovaný inventár 2078 prvkov). Sivý prvok je vypnutý. Fyzické umiestnenie možno presunúť, otočiť alebo deaktivovať, bez posunu riadenej stopčiary. K dispozícii obnovenie automatiky; vozidlový automatický semafor možno nahradiť ručnou hlavou.
- Pri zmenenej mape prvýkrát spusti aktualizovanú hru, potom obnov editor. Hra ukladá svoj inventár do lokálneho úložiska. Editor označí staršiu revíziu inventára; bez tohto kroku sa nové automaticky generované prvky po zmene geometrie nezobrazia okamžite. ID generovaných prvkov je odvodene z cesty a zaokrúhlenej pozdĺžnej polohy: veľké zmeny geometrie môžu vytvoriť nové ID.
- Rozšírený výber zvislých značiek (zákaz vjazdu, vyhradený BUS, parkovanie, jednosmerka, nebezpečenstvo, práce, zúženie, deti, cyklistická cesta, kruhový objazd, zákaz predchádzania, koniec obmedzenia) a konfigurovateľná biela smerová tabuľa s čiernymi šípkami, 1–8 pruhov, kombinované smery, protismer, zbiehanie, BUS. Ide o herné schematické grafiky, nie o certifikovaný úplný katalóg značiek. Nové informačné značky samy osebe nezavádzajú všetky právne pravidlá AI; prístup do BUS pruhu a rýchlosť sú konfigurované priamo na pruhu.

### AI
- Rozdelené interné segmenty majú identitu cesty, aby sa neprepojili pri náhodnom prekrytí súradníc.
- Na nadjazdoch a rampách zakázané núdzové otočenie na tom istom segmente a predbiehanie; výška sa pre vyvýšený segment určuje z vlastnej nivelety. Vizuálny prechod používa spoločný socket a nevytvára opakovaný blend na každom krátkom segmente toho istého úseku.
- Pri náraze autá dostanú krátku prestávku, výstražné svetlá a zisťovanie trvalého zablokovania. Po opakovaných kontaktoch sa vozidlo odstráni po 10 s mimo veľmi blízkeho okolia, najneskôr po 30 s; bežné čakanie na červenú nie je dôvod na odstránenie. Podobné časové odstránenie AI MHD po kontakte. Ide o opatrenie proti zablokovaniu, nie o plnú simuláciu nehody/odťahovej služby.
- Pri blikajúcom signále AI nezastavuje ako pri červenej, spomaľuje a reaguje na konfliktnú premávku. Prednosť je orientačná herná logika.

## Kontrola
- PASS — syntaktická kontrola zmenených JS modulov a SHA-256 manifest 35 skriptov.
- PASS — test_signals29.mjs: viac fáz, čas 22:00–06:00 cez polnoc, zhasnutie peších, žltá on/off, výlučné skupiny, schéma, serializácia.
- PASS — test_editor29.mjs: skutočné event handlery editora v Node + Canvas, nezávislé uzly, ručné spojenia, X51 a 4 varianty, pridanie BUS pruhu a limitu, radič s treťou fázou, zadanie nočných časov, výber pruhu kliknutím, uloženie, deaktivácia/aktivácia automatickej značky.
- PASS — test29.cjs s mapovou fixture: dva nezávisle priradené pruhy jednej fyzickej hlavy, kontrola správneho pruhu pri jazde, vypnutie reálne generovanej značky, zhodné stavy oboch peších hláv, model semafora s displejom a žltým svetlom on/off v Three.js scéne (bez GPU).
- PASS — čistá fyzika, dvere, pneumatika, ekonomika, kolízie, vozidlá a perzistencia; modulárny aj offline smoke vrátane kampane, variantov, vlastníctva, všetkých 6 autobusov a zrkadiel.
- PASS — offline export z totožného modulárneho stromu; overlay ZIP-u na 0.11.002 reprodukuje kompletný ZIP.

## Známe obmedzenia a otvorená vizuálna QA
- Chromium executable / WebGL2 v dostupnom prostredí chýba. Testovaný bol skutočný JS, Canvas, mapa, Three.js geometria a materiály, nie GPU render alebo herný prejazd. FPS, vzhľad nových značiek a konkrétny problém skákania áut na Košútoch je potrebné potvrdiť v reálnej hre. 
- Fázový plán umožňuje zadať ľubovoľné skupiny; editor nemá automatické detailné geometrické vyhodnotenie konfliktov jednotlivých pohybov. Náhľad je podľa zvoleného času, nie animovaný režim prehrávania plánu. Nie je implementovaný samostatný dynamický doplnkový zelený šípový signál v rámci tej istej hlavy; dá sa vytvoriť vlastná smerová hlava s vlastnou skupinou.
- MHD semafor má schematické biele bodky, nie automatické generovanie v Martine. Uchytenie nad cestou je rameno, nie úplný voľne modelovateľný portál.
- Pri viacpruhovom pláne treba ručne nastaviť správne prepojenia, zelené skupiny, fázy a stopčiary; nejde o automatickú katastrálnu rekonštrukciu križovatiek.
- Žiadne úpravy publikovaných surových mapových dát, terénu, existujúcich autobusových modelov ani kampane. Predchádzajúce lokálne úpravy sú zachované a nové polia majú kompatibilné predvolené hodnoty.

## Reprodukcia
`node tools/test_signals29.mjs`, `node tools/test_editor29.mjs`, `npm test`, `npm run test:smoke`, `npm run test:offline`. Scene fixture: `QA_SIGNAL_MAP=/tmp/qa-signal-map.json node tools/test_signals29.mjs`, potom `SIGNALS_QA=1 QA_MAP=/tmp/qa-signal-map.json node tools/test29.cjs --modular`. Pre inventár: `INVENTORY=data/control-inventory.json node tools/test29.cjs --modular`.
