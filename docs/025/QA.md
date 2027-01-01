# Martin SIM 0.10.025 · SOR NSG 12 DPMM R2

## Nasadenie

Na čistý projekt 0.10.024 rozbaľ obsah update.zip so zachovaním ciest alebo použi celý GitHub.zip. Po nasadení otvor game/?v=0.10.025. Offline HTML obsahuje hru so vstavanou R2 a funguje samostatne. Štúdio patrí k modulárnemu webu.

V štúdiu otvor Import modelov → SOR NSG 12 → vyber SOR_NSG12_R2.vehicle.zip → Aktualizovať vozidlo → Skúšobná jazda. R2 už je vstavaná. Tento postup slúži aj na ďalšie kompatibilné revízie. Pri výmene sa odstráni prípadné priradenie statického testovacieho GLB k SOR-u. Návrat k vstavanému R2 je v tej istej sekcii.

Lokálna zmena sa ukladá do IndexedDB prehliadača. Už spustenú hru načítaj znova. Na publikovanie zmien exportuj projekt a nahraj obsah exportu vrátane assets/imported do repozitára. Pri nečitateľnom balíku hra použije vstavaný model a vypíše varovanie v konzole. Samostatný offline export používa vstavané GLB, lokálne úpravy štúdia sa doň automaticky neprenášajú.

## Rozsah

- Nová karoséria R2 s oblým čelom, čelným sklom, bočnými oknami pri vodičovi a profilovanou strechou. Zachovaný identifikátor sor, fyzika, zvuky, kampaň a pôvodná kapacita hry 90. Model má vlastné sedadlá, kapacita simulácie sa tým nemení.
- Palubovka a volant z hry. Oči [-0.67, 2.04, -7.43], základné FOV 61°, sklon −0.20 rad a montáž palubovky zhodné s 0.10.024. LOD 0 má živé zrkadlá pripojené hrou. AI používa pevné zrkadlá. V statickom náhľade LOD 0 preto tieto diely chýbajú.
- Animované krídla D1 až D3, riadenie a rotácia kolies, dynamické tabule, svetlá a osvetlenie salónu. Vypnutá dodatočná generická sada stropných lámp pre R2.
- Import podporuje profil sor-nsg12-v1 s vehicle.json a štyrmi samostatnými GLB v ZIP STORE. Použi vlastný exportér, bežný ZIP s GLB nestačí. Balík neobsahuje spustiteľný kód. Po npm install vytvor balík príkazom `node tools/vehicle25.mjs` a over ho cez `node tools/package25.mjs`.

## Merania a testy

| LOD | Trojuholníky GLB | Použitie |
|---|---:|---|
| 0 | 68 362 | hráč bez runtime dielov |
| 1 | 23 312 | blízka AI |
| 2 | 3 412 | stredná AI |
| 3 | 1 886 | vzdialená AI |

- Prešli npm test, npm run test:project, kontrola integrity 33 skriptov a testy tools/test25.cjs pre modulárnu aj offline hru. Použité skutočné geometrie Three.js so simulovaným DOM a plátnom.
- Všetky štyri LOD prešli skúškou pohybu D1 pri zatvorených D2, návratu D1, riadenia predných kolies a brzdových svetiel. Pre LOD 0 a 1 aj prítomnosť tabúľ a zapnutie stretávacích svetiel. Nešlo o úplný kolízny test každého krídla.
- Testy kabín šiestich typov zahŕňali 4:3, 16:9, 21:9 a 9:16. Pre SOR bolo geometricky viditeľných 9/9 bodov každej plochy pri zameraní. Odchýlka kotiev od bočného povrchu vyšla 3 mm vľavo a 9 mm vpravo. Lúče odrazu zasahovali bok pri okraji. Testovaný aj kontakt a zachovanie nastavenia.
- Balík prešiel načítaním všetkých GLB aj porovnaním bajtov s hrou. Poškodený a skrátený ZIP boli odmietnuté. Ovládanie importu, uloženie, načítanie a obnovenie vstavaného modelu prešli v simulovanom DOM a úložisku.
- Aktualizačný archív bol porovnaný po súboroch s úplným projektom nad vydaním 0.10.024.

## Čo zostáva overiť

Chýbal funkčný WebGL prehliadač. Nebolo možné potvrdiť vizuálnu kvalitu odrazov, čitateľnosť tabúľ, nočné osvetlenie, FPS, zvuk ani správanie skutočného IndexedDB na PC a iPade. Pred nasadením odporúčam skúšobnú jazdu, kontrolu zrkadiel cez 3 a 4 a jazdu po zotmení. Žiadne nasadenie na GitHub neprebehlo.
