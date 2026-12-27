# Сборка
build.py и av.mjs пишут .bin; игра читает их как base64 в `<имя>.b64.json` (json.dump(base64)). Пути в скриптах: /root/work/{osm,dem,game,av,tex}.
shot.mjs — снимки без экрана (нужен three 0.180 локально), ui.mjs — интерфейс.
