# v25: незавершённые стены
Порядок сборки данных (исходники: city.z.json и buildings.z.json версии 24):
1. test/ev.mjs + test/thru.js -> /tmp/thru.json (улицы внутри домов), затем cut25.py go
2. thin25.py go (дома тоньше 1,1 м становятся оградами, хвосты срезаются)
3. test/ev.mjs + test/dump.js -> /tmp/dump.json, test/infill.py, city25.py (дворовые стены дотянуты до домов, столбы)
4. manifest.mjs
Проверка: test/back.mjs обходит улицы и ищет изнанку односторонних стен (запуск run1.sh, отчёт top.py);
two.sh сравнивает обычный вид и вид, где изнанка пурпурная; air.sh вид сверху; wv.sh случайные виды с улиц.
