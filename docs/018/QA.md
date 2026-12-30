# Martin SIM 0.10.018 · Opravy po verzii 0.10.017

## Ovládanie
Počas jazdy stlač Ctrl + D alebo Backspace. Na dotykovej obrazovke otvor Funkcie → Vrátiť na cestu. Ak prehliadač zachytí Ctrl + D pre záložky, použi druhú možnosť.

Hra hľadá voľný pruh do 220 m s ohľadom na smer, výšku, prekážky a premávku. Kontroluje priestor pre celý autobus. Pri úspechu zastaví, vyrovná články a zatiahne parkovaciu brzdu. Zachová jazdu aj poškodenie. Ak miesto nenájde, autobus nepremiestni. V kariére mimo testu zostáva postih 18 bodov bezpečnosti a záznam kolízie.

## Zmeny
- Obraz z kamier sa pripája k zrkadlám v kabíne. Smer kamery reaguje na polohu skla. Po odtrhnutí zostane úchyt a vypne sa obraz príslušnej strany. Rozlíšenie ani interval normálneho režimu sa neznižovali.
- Pri načítaní hráčovho SOR NSG sa odstránia pôvodné pevné časti zrkadiel zo zdieľanej geometrie masky a kovania na kópii pre hráča. Zdrojové GLB a AI modely ostali zachované.
- Zadná žiara oboch Ikarusov preberá transformáciu zadného článku. Predné svetlá majú posunutý zdroj a upravené jasové špičky proti farebným bodkám.
- Historické vozidlá majú upravené ciferníky, ručičky, symboly spínačov a pohľad vodiča. Osvetlenie salónu zosvetľuje aj vybrané vnútorné materiály. Ide o simuláciu odrazeného svetla bez ďalších dynamických zdrojov.
- Smerové semafory používajú čierny obrys s priehľadným vnútrom.

## Vykonané kontroly
- node src/test.mjs a node tools/test_scene116.mjs úspešne overili logiku jazdy, pneumatiku, dvere, kolízie, ekonomiku a konštrukciu scény.
- node tools/test18.cjs index.html po zostavení cez python3 build.py index.html s dostupným @napi-rs/canvas. Prešli ŠM 11, 280.08, 280.10, Urbanway, SOR aj Crossway. Kontroly zahŕňali väzbu textúr, zmenu uhla kamery, odtrhnutie, zmenu pohľadu a LOD, kontakt so značkou, osvetlenie, symboly a obrys šípok. Pre oba Ikarusy sa kontrolovala poloha zadnej žiary pri uhloch −0,54, 0 a +0,54 radiánu. Návrat historických vozidiel overil zastavenie, brzdu, zachovanie poškodenia a odmietnutie obsadeného bodu.
- node tools/test_ui114.cjs index.html preveril spustenie, voľnú jazdu, ponuku liniek a zmenu služby, nastavenia zrkadiel a napájanie displeja SOR. Test prebehol pred poslednou úpravou poradia kreslenia zrkadiel. Po nej sa zopakoval test18.
- Protokoly sú v docs/018 zdrojového archívu.

## Rozsah overenia
Testy používajú Node, náhradu DOM, Canvas a dátové objekty Three.js. Hlásenie o nedostupnom WebGL 2 v protokoloch zodpovedá tomuto režimu. Vykresľovanie kamier sa kontrolovalo so simulovaným rendererom. Nebol vykonaný vizuálny test WebGL, meranie FPS ani jazda na fyzickom iPade alebo Windows. Finálny vzhľad odrazov, čitateľnosť budíkov, jas salónu a vymiznutie farebných bodiek treba potvrdiť na zariadení. Vyhľadanie voľného pruhu používa vzorky, nebolo preskúšané na každom moste a križovatke.
