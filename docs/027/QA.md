# Martin SIM 0.11.001 – Lane Editing & Map Persistence Hotfix

Základ: 0.11.000. Aktualizácia existujúceho projektu, bez zmeny modelov autobusov, kampane alebo podkladovej mapy.

## Použitie

1. V editore uprav potrebné cesty. Vyber vrstvu ciest a režim jednotlivých pruhov.
2. Vyber pruh, jeho uzol a potiahni ho. Vlastné body majú pozdĺžnu polohu, bočný posun a šírku. Nulová šírka koncového uzla vytvorí klin, ďalším bodom nastav začiatok/koniec rozšírenia. Neprekresľuje to automaticky celú cestu.
3. Na spoločnom koncovom uzle cesty vyber cieľový pruh cez zoznam alebo priamo kliknutím. Jeden pruh môže mať viaceré výstupy a viac pruhov môže ústiť do jedného. Možnosť automatického prepájania odstráni ručné obmedzenie; uzavretý koniec má prázdny zoznam povolených výstupov. Ak treba napojiť cestu v strede inej, najprv ju rozdeľ.
4. Výber povoleného smeru určuje pravidlá pre dopravu a navigáciu; samostatnou šípkou vyznač smer na asfalte. Šípku možno umiestniť na konkrétnej pozdĺžnej polohe, zmeniť typ a veľkosť.
5. Ulož projekt. Skontroluj zobrazenú revíziu mapy. Pri chybe ukladania editor zobrazí hlásenie. Exportuj záložný JSON projektu.
6. Hru otvor alebo obnov na rovnakej adrese (rovnaký protokol, hostiteľ a port, rovnaký profil prehliadača). V menu musí byť rovnaká revízia mapy. Už spustená jazda nepreberá zmeny za behu. Nové načítanie projektu obnoví mapu. Pri samostatnom offline HTML alebo inom prehliadači použi v menu import mapy zo záložného JSON a riaď sa hlásením o načítaní. Import mapy nemá meniť kariéru. Lokálnu mapu nemožno automaticky publikovať ostatným hráčom; na to treba preniesť/exportovať zmeny.
7. Pri aktualizácii GitHubu obnov stránku a over verziu 0.11.001. Nevymazávaj dáta prehliadača pred zálohou mapy.

## Zmeny

- Spoločné načítanie mapy pre editor a modulárnu hru. Záznam revízie, počtu úprav a umiestnených objektov v menu; kontrola uloženia spätným čítaním IndexedDB, záložné lokálne uloženie.
- Predtým mohla validácia starých linkových relácií zabrániť uloženiu aj čisto cestnej úpravy. Teraz sa validujú upravené relácie; zácviková linka zostáva chránená kontrolou.
- Ručne upravené vozovky majú prednosť pred vybranými automatickými korekciami, ktoré mohli spätne meniť ich šírku alebo napojenie.
- Samostatný profil každého jazdného pruhu, vlastné uzly, šírka aj bočný posun, manuálne prepojenia a šípky.
- Cestný renderer používa vlastné profily, AI graf a navigácia používajú povolené prepojenia. Zachované automatické správanie nenastavených ciest.
- Prenos mapového JSON do offline buildu, oddelený od kariéry.
- Nový release manifest a regresné testy.

## Vykonané kontroly

- npm test: základná jazdná fyzika, prevodovka, brzdy, dvere, hospodárstvo a servis – PASS.
- npm run test:project: schéma, mapové zmeny, konfigurácia vozidiel, GLB, kariéra, export zmien – PASS.
- node tools/test_editor27.mjs: inicializácia reálneho editora s testovacím DOM/canvas, presun uzlov, undo/redo, nové objekty, uloženie a znovunačítanie, upravená trasa, nezávislé pruhy, zbiehanie, explicitné napojenie a uzavretý výstup – PASS.
- QA_MAP z výsledku editora v tools/test27.cjs: načítanie uloženého projektu v hre, plynulý klin, explicitné napojenia a zablokovaný výstup cez reálny graf AI – PASS.
- Regresia vozidiel a ovládania v modulárnom a offline smoke teste; ide o test JS enginu s náhradným vykresľovacím prostredím, nie o vizuálny WebGL test.

## Hranice

- Uzly pruhov sú nezávislé, ale stále viazané na pozdĺžnu súradnicu ich cesty a bočný rozsah ±30 m. Ručné spoje sa zakladajú na spoločnom koncovom uzle rovnakej výškovej vrstvy. Nejde ešte o ľubovoľné 3D spliny medzi dvoma vzdialenými vozovkami.
- Križovatky používajú existujúce povrchy a interpoláciu AI, nie samostatnú detailnú sieť 3D spojovacích pásov. Extrémne prekrížené profily, medzery medzi pruhmi a zložité križovatky môžu vyžadovať manuálne doladenie.
- Povolené smery riadia AI a plánovanie trasy; nejde o nový systém pokutovania hráča za každé porušenie šípky. Spoločný obojsmerný jednoprúdový úsek nie je plne modelovaný ako dva samostatné smerové pruhy.
- Nie všetky automaticky generované objekty majú vlastný editovateľný zdrojový záznam. Niektoré značky a zastávky používajú existujúce pravidlá bezpečného umiestnenia.
- Úložisko závisí od prehliadača a adresy stránky. Staršie neuložené zmeny nie je možné dodatočne obnoviť bez zálohy. Pri offline importe treba povolené lokálne úložisko na uchovanie medzi spusteniami; na prenos použi JSON. Presný stav prehliadača používateľa nebol reprodukovaný.
- Skutočný WebGL prehliadač nebol v testovacom prostredí funkčný. Neboli vykonané vizuálne kontroly, merania FPS, ani fyzický test na iPade/Windows. Neuvádzajú sa ako úspešné.
- Snapping a skok z editora priamo do hry ostali bez novej implementácie podľa zadania.
