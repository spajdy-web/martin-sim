# 0.10.019 · Zrkadlá
3 a 4 vrátane numerickej klávesnice zväčšia ľavé a pravé zrkadlo počas držania. Uvoľnenie obnoví bežné rozloženie. Ctrl s číslom zostáva pre dvere. Vypnuté zrkadlá vyvolajú upozornenie pri pokuse o detail. Pri odtrhnutí ostane úchyt.

Rámy a obraz majú vlastnú ortografickú kameru nezávislú od náklonu, priblíženia a geometrie kabíny. Zrkadlové kamery stále používajú polohu a orientáciu skla. Canvas využíva rovnaké umiestnenie a zväčšenie, s jednoduchším obrazom.

Test po zostavení cez python3 build.py index.html spusti cez node tools/test19.cjs index.html s balíkom @napi-rs/canvas. Test prešiel pre ŠM 11, 280.08, 280.10, SOR, Urbanway a Crossway. Kontroluje udalosti klávesnice, viditeľnosť oboch plôch v scéne, projekciu ich štyroch rohov do obrazu a stred detailu pri 4:3, 16:9 a 9:16. Prebehla vizuálna kontrola Canvas na 280.08 pred a počas detailu ľavého zrkadla. WebGL 2 nebol dostupný. Testy projekcie a simulovaných volaní kamier nenahrádzajú vizuálnu kontrolu živých odrazov na GPU. Fyzické zariadenia ani výkon neboli testované.
