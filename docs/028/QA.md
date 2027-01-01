# Martin SIM 0.11.002 – Route Variants & Qualification Update

Základ: 0.11.001. Nezasahuje do geometrie pruhov, ukladania mapy, vozidiel, zrkadiel ani ovládania.

## Editor

- Linky majú textové označenie, napr. X51, N1, 10A (1–16 znakov, písmená/číslice; povolené aj - a _). Veľkosť písmen sa zachováva.
- Vo vrstve Linkové vedenia vyber skupinu a konkrétny variant. Tlačidlo Pridať variant do tejto skupiny vytvorí novú reláciu s jedinečným ID. Každý variant má vlastný názov, zastávky, vedenie a možnosť vypnutia.
- Skupina už nemá limit dvoch variantov. Na preradenie variantu slúži ID skupiny. Nové varianty sa vo všeobecnosti vytvárajú cez Nový prvok alebo tlačidlo v skupine; zadanie toho istého označenia pri vytváraní zaraďuje do rovnakej predvolenej skupiny.
- Ulož mapu a obnov hru na rovnakej adrese. Využíva existujúce mapové revízie a formát projektu, bez resetu lokálnych údajov.

## Kampaň a samostatná jazda

1. Na začiatku je dostupný Urbanway a pôvodná skúšobná jazda.
2. Úspešná skúšobná jazda odomkne zácviky všetkých dostupných variantov. Už sa nevyžaduje najprv dokončiť oba smery 10.
3. Úspešný zácvik odomkne výhradne absolvovaný variant. Neúspešný zácvik ho neodomkne.
4. Výber Linka v hlavnom menu aj samostatná linka v kampani vyžadujú úspešný zácvik zvoleného variantu. Zamknuté možnosti sú viditeľné, štart je zablokovaný aj na úrovni hernej logiky.
5. Palubný počítač v kampani ponúkne pri neabsolvovanom variante iba zácvik; mimo kampane samostatné linky iba po absolvovanom zácviku. Nemôže obísť zámok z Voľnej jazdy ani pri pridelení výkonu cez služobný prejazd.
6. Voľná jazda mimo kampane ostáva dostupná s vlastneným autobusom. Vývojové testovacie štúdio zachováva výnimku bez váženia kariéry.
7. Odmena 100 € za celú skupinu zostáva jednorazová, po splnení všetkých variantov; nové varianty nevygenerujú opakovanú odmenu už odmenenej skupiny. Odmeny za jednotlivé jazdy ostávajú.
8. Odomknutie ukladá kombináciu ID skupiny a ID relácie (odlíšená skrátená trasa). Staré kvalifikácie forward/reverse sa migrujú podľa pôvodného katalógu; pri ručných skupinách z 0.11.001 podľa vtedy najviac dvojprvkovej aktuálne dostupnej skupiny. Nové varianty nemajú zdediť oprávnenie iného smeru.

## Rozhodnutia a hranice

- Existujúci katalóg osobitných skrátených alebo okružných liniek je zachovaný, vrátane odvodeného 24short. Ďalšie varianty možno vytvárať cez vlastné relácie a skupiny. Skúšobná jazda stále využíva pôvodný východiskový bod, takže pôvodné dve relácie 10 sú naďalej chránené pred odstránením.
- Pri úprave zastávok alebo geometrie tej istej relácie zostane jej kvalifikácia zachovaná; nový variant vytvára nové ID a vyžaduje vlastný zácvik. Preradenie do inej skupiny mení kvalifikačný kľúč. Staré ručné skupiny, ktoré boli pred migráciou odstránené alebo premenované, nemajú spoľahlivo rekonštruovateľné pôvodné poradie.
- Po ukončení variantu ostáva manuálny výber ďalšieho výkonu v palubnom PC, nie povinný opačný smer. Nový systém automatických nadväzností/jazdných poriadkov nie je predmetom vydania.
- Žiadne úpravy mapovej geometrie. Testovacie X51 relácie sú len vo fixture testu, nie v dodanej základnej mape.
- Skutočný vizuálny WebGL test ani iPad/Windows jazda neboli dostupné. Testy používajú reálny JS kód hry/editora, náhradný DOM a canvas, a simulované dokončenie jázd, nie hodiny reálnej jazdy.

## Testy

- npm test – základná fyzika, dvere, brzdy, ekonomika.
- npm run test:project – schéma projektu, import, export, prenos kariéry.
- node tools/test_editor28.mjs – reálne ovládanie editora cez testovací DOM: založenie X51 a štyroch variantov cez tlačidlo, odlišné zastávky a geometria, ukladanie a načítanie, predchádzajúce mapové regresie.
- QA_MAP z editora + node tools/test28.cjs --modular – načítanie editovaných trasových relácií v hre, neúspešný/úspešný zácvik, odomykanie konkrétneho variantu, blokovanie iného, kontrola štartu v menu a palubnom PC, výber 3. variantu, migrácia vrátane krátkej varianty, uloženie, vozidlá a izolácia testovacieho štúdia.
- node tools/test28.cjs dist/Martin_SIM_0.11.002.html – rovnaké smoke kontroly bez dodatočnej testovacej mapy.
