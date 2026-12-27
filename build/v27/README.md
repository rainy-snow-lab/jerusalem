# Версия 27: трамвай Citadis 302 и крайние случаи

- `tram/`: генератор вагона с салоном. `defs.mjs` размеры, `mesh.mjs` геометрия секций tram_a, tram_b, tram_c, tram_j, `tex.py` текстура и табло (нужны pip fonttools brotli), `pack.sh` собирает и сжимает в `game/veh`. Прежние tram_cab, tram_small, tram_link, tram_mid удалены.
- `snd/`: `tram.py` (вызывает `tram2.py`) режет записи из `src/` (номера Freesound) и дописывает звуки в `game/snd/s.b64.json`. Папку с записями задаёт переменная FS. Авторы и лицензии: `game/js/credits.js`. Записи из Иерусалима под открытой лицензией не нашлось, взяты такие же вагоны в Ле-Мане, Роттердаме, Барселоне и Дублине.
- `olivet/`: `plan.py` выбирает контуры домов и дорог Overture за смотровой Масличной горы (итог `plan.json`), `olivet.py` делает из него `game/data/olivet.json`. Рисует `game/js/olivet.js`.
- `walk/`: пересчёт клеток, куда можно дойти (`walk.js`, `walkpack.py`), и проверка переносов (`tele.js`).
- `test/`: `ride.js` поездка, `edge2.js` крайние случаи, `sim.js` 40 минут движения, `near.js` остановки у Яффо-Центр, `snd.js` звуки, `rnd.js` случайные улицы, `tm.mjs` поездка на телефоне, `ctl.mjs` управление, `lang.mjs` переводы.

После любой замены файлов в data, tex, people, veh, js запустить `manifest.mjs` из `build/v13`.
