# Martin SIM 0.10.020 — QA a zmeny

Základ: zdrojový archív 0.10.019. Predchádzajúci archív ostal nezmenený. Nové sú samostatné moduly a štúdio; hra naďalej používa pôvodné mapové dáta, výškovú mapu, linky, ekonomiku, vozidlá, AI a LOD logiku. Žiadne nové automatické úpravy terénu či ciest.

## Zrkadlá

- Každé hráčovo vozidlo má dve fyzické vonkajšie zrkadlá. Kabína neobsahuje separátne obrazovky. Pri vonkajšom pohľade sa používajú tie isté telesá. Moderné kabíny majú samostatnú pôvodnú palubovku, ale odraz je na 3D ploche zrkadla.
- Zameranie 3/4 (aj numpad) je podržaním: hlava interpoluje pohľad na nominálnu alebo skutočnú poškodenú plochu, po uvoľnení sa vracia. Po odtrhnutí zostane poškodený držiak; pohľad sa nasmeruje na obvyklé miesto zrkadla, bez fiktívnej plochy.
- Odrazový frustum vychádza z aktuálnej polohy očí a roviny skla, vrátane vychýlenia zrkadla. Renderovacia textúra je zrkadlovo orientovaná podľa geometrie skla. Obe pripojené zrkadlá sa aktualizujú každý renderovaný snímok v režime Normal/Reduced, ak sa majú odrazy vykresľovať a je dostupné WebGL. Bez umelého limitu FPS.
- Dosah Normálne = 50 % dosahu hry, Znížené = 25 %. Znížené využíva aj menší render target. Vypnuté zachová telesá a ovládanie pohľadu, bez odrazového render passu. Pri jednorazovej migrácii nastavení starý uložený stav Off z predchádzajúcich problematických buildov obnoví Normal; ďalšie explicitné voľby sa zachovajú.
- Poškodenie naďalej samostatne pre obe strany a vozidlo. Odtrhnuté zrkadlo nespúšťa mirror kameru, odpadnutý objekt na chvíľu zostane vo svete. Vychýlenie, ohyb a praskliny vizuálne ovplyvňujú fyzický komponent.
- Fyzičná pozícia zrkadiel je prispôsobená vozidlu a existujúcim kabínam; na výšku veľmi úzky mobilný viewport nemôže garantovať obe zrkadlá naraz bez zamerania.

## Vykonané kontroly

| Kontrola | Výsledok |
|---|---|
| Čisté herné testy: jazda, brzdy, prevody, vzduch, dvere, odmena, stav a reset | PASS |
| Modulárne načítanie reálneho Three.js a všetkých klasických runtime skriptov v samostatných kontextoch | PASS (Node VM/Canvas) |
| ŠM 11, Ikarus .08, .10, Urbanway, SOR, Crossway: fyzické zrkadlá, zameranie 3/4 aj numpad, návrat, režim Off | PASS |
| Proj. stredov oboch zrkadiel v normálnom pohľade 4:3 a 16:9; zameranie aj 9:16 | PASS |
| Raycast z očí ku sklu: kontrola nepriehľadnej škrupiny alebo kabíny pri zameraní 4:3 | PASS |
| Matematika odrazu, konečné projekčné matice, pomer dosahu 2:1, render volania pri simulovanom renderer-i a odtrhnutie | PASS |
| Poškodenie oboch strán, reset, fyzický kontakt o mapovú značku, stav pri zmene LOD/kamery, historické tabule a svetlá | PASS |
| Historické dvere a LOD, jazda dopredu a vzad, kĺb a výšková vzorka mosta/kruhového objazdu | PASS |
| SOR geometria, osvetlenie, obnova na cestu, semaforové textúry | PASS |
| Kampanové prepínače a izolácia testu; načítanie kariéry z Blob JSON, odmietnutie neplatnej kariéry | PASS |
| Statický GLB: syntetická sieť s accessor 0, pôvodný SOR, Karosa a Ikarus; poškodený súbor a cyklická hierarchia odmietnuté | PASS |
| Schéma projektu, editácia cesty/zastávky/budovy, konfigurácia flotily, ZIP s GLB, kontrola CRC unzip | PASS |
| Importovaný objekt v hernej scéne, testovacia náhrada exteriéru, návrat k vstavanému vozidlu | PASS |
| Relatívne cesty pri lokálnom HTTP pod /martin-sim/ (63 súborov a indexov, HTTP 200, JS MIME) | PASS |
| Samostatný offline export, Node/Canvas regresia všetkých šiestich vozidiel | PASS |

## Obmedzenia a ďalšie overenie

Testovacie prostredie nemalo spustiteľný Chromium/WebGL 2 (binárka prehliadača chýbala). Overenie fyzických zrkadiel je geometrické, nie GPU render screenshot. Reálne zobrazenie živých odrazov, FPS, IndexedDB a dotykové ovládanie štúdia treba overiť na Windows/iPadOS/Androide. Výkon nebude identický s 0.10.019: každosnímkové odrazy znamenajú až dva ďalšie render passy; znížením dosahu sa šetrí vykresľovanie, nie garantovaný počet FPS. Nezverejnené na GitHube.

Editor štúdia je základný 2D nástroj. Uložené korekcie a nové GLB majú reálny runtime prenos cez projektový manifest; nejde o plný mapový editor s editáciou výškového profilu a liniek. Import GLB je úmyselne statický a jeho materiály nepokrývajú všetky rozšírenia glTF. Morfovacie ciele a animácie sa v tomto importe zobrazia v základnej polohe; kostry/kompresia nie sú podporované. Vstavané historické modely naďalej využívajú plnú vlastnú artikuláciu. Vlastné objekty nemajú automatické kolízie. Pri výmene vizuálu vozidla používame pôvodnú fyziku, kabínu a zrkadlá; nejde o samostatne vytvorené plnohodnotné nové vozidlo.

Prenositeľný save je kariéra, nie snapshot rozjazdenej jazdy. Zmeny štúdia sa nepíšu na GitHub bez manuálneho exportu a commitu. Pôvodný build a exporty historických modelov sú zachované; exportované GLB samy neobsahujú nový herný mirror render systém. 
