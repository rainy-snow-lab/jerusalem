# Типичные жители Иерусалима

19 фигур: franc1 (францисканец), greek1, armen1, ethio1 (священники), nun1, beta1 и beta2 (эфиопские евреи), old1, old2, mag1, mag2 (пограничники), cour1 (курьер), sell1, sell2 (продавцы рынка), arab4, arab5 (платье с вышивкой), pil1, pil2, gid1 (паломники и гид).

- `people/folkdef.mjs`: модели и одежда. `people/folk.mjs`: накидки, покрывала, камилавка, передник, жилет, кепка, флажок. `people/av30.mjs`: сборка только этих фигур, движения и people.json берёт готовые из игры.
- Исходные модели: huggingface.co/datasets/codepawl/rocketbox-avatars-glb, objects/<имя>/<имя>.glb в /root/work/av/full.
- Порядок: `run.sh id,id` (сборка), `sheet.sh` (снимок), build/v24/people/pack15.py, затем `install.py откуда куда`: добавляет фигуры в чужой свежий каталог игры, не затирая правок.
- Кто где бывает: `js/folk.js` (ADD по районам, placeFolk для стоящих и сидящих, FOLK_SUB замены на телефоне).
