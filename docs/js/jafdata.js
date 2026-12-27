// Улица Яффо, разметка фасадов по снимкам Mapillary (2023). Метры: вдоль фасада слева направо, вверх от тротуара.
// = от до высота камень тон …        часть фасада (sc — пояски, cor — карниз, tile — черепица, gm — камень первого этажа)
// A/R/V/N x ширина верх товар флаги | иврит | латиница | цвет вывески | цвет маркизы    A арка, R прямой проём, V рольставня, N колоннада
// D/d x ширина верх                  дверь прямая / арочная;  B x ширина верх низ — окно с решёткой
// w x низ верх ширина вид            окна;  b от-до пол вид вынос маркиза — балконы
export const FACES = `
@1184_2
= 0 18 16 dress warm sc5.2 cor
R 3 3 3 gift | מזכרות | Souvenirs | r | r
A 7.2 2 3.6 food | | | k | R
R 13 5.6 3.6 gift | | AHAVA | n | R
w 1,3.9,7.2 5.4 7.2 1 sSB
w 11.3,13.2,16 5.8 7.8 .8 rn
w 3,7.4,11.3,13.2,16 9.2 11.8 .85 aSF
w 3,7.4,11.3,13.2,16 12.8 14.9 .85 rS
= 18 95 11.2 dress cream sc5.3,10.2 cor
A 24 2.5 4.5 book seg blue in shut | החברה לכתבי הקודש בישראל | The Bible Society in Israel | b
A 29.2 2.5 4.5 book seg blue in shut | חווית התנ״ך | The Bible Experience | b
A 34.4 2.5 4.6 book seg
A 39.6 2.4 4.6 cafe seg
A 44.2 2.4 4.6 gift seg
R 49 2.2 2.8 home
A 53.4 2.4 4.6 gift seg
V 58.2 2.4 4.4 dark seg
A 63.4 2.5 4.5 cafe seg
R 68 2.4 3.3 cafe | | Ofix | r | r
A 73 2.4 4.4 cafe seg in | | cofix | k
A 77.2 1.7 4.3 bread seg | | | k
A 81 2.5 4.3 art seg white | הגלריה העירונית | Municipal Art Gallery | w
d 87.2 1.4 3.6 d_light
A 91 2.4 4.4 gift seg
w 24.4,29.4,35,40,44.5,48.8,53.4,58.6,64.2,68.9,74,77.9,82.2,87,91.4 6.8 9.1 1.05 aSw
b 32.6-38.6,47-52.3,61.9-67.6,76.4-81.5 6.1 white 1.1
@2892_0
= 0 72 14.4 dress cream sc4.9,9.4,13.6 cor
A 4.5 2.4 4.2 bank seg | | | n
A 9.5 2.4 4.2 gift seg | | | k
d 14.4 1.6 3.8 d_double
A 19.2 2.4 4.2 book seg | | | g
A 24.3 2.4 4.2 wear seg | | | k
A 29.3 2.4 4.2 optic seg | | | n
A 34.2 2.4 4.2 cafe seg | | | B | R
A 39.4 2.4 4.2 gift seg | | | k
A 44.5 2.4 4.2 home seg | | | w
d 49.6 1.6 3.8 d_carved
A 54.8 2.2 4.2 gift seg | | | k
R 61 7.2 3.1 tech big wide | סופרגרף | | n
B 68.5,71 .8 3 1.4
w 4.5:59.5:5 5.8 8.3 1.15 rSw
w 62.6,67.5,69.6,71.2 5.9 8 .95 rSw
w 4.5:59.5:5 10.2 12.6 1.15 rSw
w 62.6,67.5,69.6,71.2 10.2 12.3 .95 rSw
b 7.5-11.6,17.2-21.2,37.4-41.4,46.6-57.4 5.1 iron 1.1
b 17.2-21.2,47.6-51.6 9.6 iron 1.05
@2956_3
= 0 24 16.4 sawn cream new sc4.3
K 2.2:21.8:3.25 1.9 3.2 1.1
D 12 1.8 2.6 d_dark
w 2.2:21.8:3.25 5.4 7.2 1.7 rG
w 2.2:21.8:3.25 8.9 10.7 1.7 rG
w 2.2:21.8:3.25 12.4 14.2 1.7 rG
@2955_4
= 0 11 16 dress warm new gmdress sc1.3
B 2.4,5.5,8.6 1.3 3.5 1.8
w 2.4,5.5,8.6 6 7.6 .9 rn
w 2.4,5.5,8.6 9.6 11.1 .8 rn
w 2.4,5.5,8.6 12.7 14 .8 rn
@2955_6
= 0 5 16 dress warm new sc1.3
d 4 1.5 5.4 d_carved
w 3.4 9.4 10.9 .8 rn
w 2.4,4.1 12.6 13.9 .75 rn
@2955_8
= 0 38 16 dress warm new sc1.3 cor
w 5.2:37:4.6 2.2 6.3 1.75 aSBh
w 4.4:36.5:2.3 9.3 10.8 .72 rn
w 4.4:36.5:2.3 12.6 13.9 .72 rn
box 0 38 -.2 1.35 .12 4a4a4c paint
txt 19 7.3 6 .62 | דואר ישראל | Israel Post | r
@2955_10
= 0 6 16 dress warm new sc1.3
w 3 9.3 10.8 .75 rn
@2955_12
= 0 6 16 dress warm new sc1.3
w 3 9.3 10.8 .75 rn
@2953_0
= 0 13 18.6 rock warm sc5,8.8,12.4 cor
R 3.6 2.6 3 gift big | | L'NATURA | k
R 8.2 2.8 3 food big | | SWISS | r
R 11.7 1.8 3 bank | | | k
w 2,5,8,11 5.7 7.2 1 rSw
w 2,5,8,11 9.4 10.9 1 rSw
w 2,5,8,11 13 14.6 1 rSw
w 2:11.6:2.4 15.4 17.6 1.5 aw
= 13 19 17 sawn warm sc4.6 cor
R 14 2.2 3.1 food big | | THAI | o
R 17.4 1.9 3.1 food big | | THAILANDI | k
w 14.4,17.4 5.6 7.2 1 rSw
w 14.4,17.4 9.3 10.9 1 rSw
w 14.4,17.4 13 14.6 1 rSw
= 19 47 17 sawn warm gmrock sc4.9 cor
A 21.6 2.6 3.9 wear | | | k
A 25.5 2.6 3.9 gift in | | | r
A 29.4 2.6 3.9 wear in | | | n
A 33.3 2.6 3.9 food in | | | r
A 37.2 2.6 3.9 bank in | | | b
A 41.1 2.6 3.9 gift in | | | t
A 45 2.6 3.9 food in | | TOP MARKET | n
w 20.8:46:1.75 5.7 7.3 1.05 rw
w 20.8:46:1.75 9.2 11.3 1.35 rnD
w 20.8:46:1.75 12.9 15 1.35 rnD
box 19.6 46.6 8.3 .7 .22 e9e2d2 dress
box 19.6 46.6 12 .7 .22 e9e2d2 dress
@2953_1
= 0 10.5 17.6 sawn warm gmrock sc4.9 cor
R 5.2 3.6 3.6 food big wide | | TOP MARKET | n
B 1.6 .9 3.2 1.4
B 8.9 .9 3.2 1.4
w 5.2 5.6 7.6 3.2 rnG
w 5.2 9 11.2 3.2 rnG
w 5.2 12.6 14.8 3.2 rnG
w 1.3,9.2 5.8 7.3 .9 rw
w 1.3,9.2 9.3 10.9 .9 rw
w 1.3,9.2 13 14.6 .9 rw
box 3.2 7.2 7.9 .7 .3 e9e2d2 dress
box 3.2 7.2 11.6 .7 .3 e9e2d2 dress
box 2.6 7.8 17.5 1 .9
lion 5.2 1.25
@2953_2
= 0 18.8 17 sawn warm gmrock sc4.9 cor
A 2.4 2.6 3.9 bank in | | | n
A 6.6 2.6 3.9 gift in | | | k
A 10.8 2.6 3.9 cafe in | | | R | R
A 15 2.6 3.9 book in | | | g
w 1.6:18:1.75 5.7 7.3 1.05 rw
w 1.6:18:1.75 9.2 11.3 1.35 rn
w 1.6:18:1.75 12.9 15 1.35 rn
box .6 18.2 8.3 .7 .22 e9e2d2 dress
box .6 18.2 12 .7 .22 e9e2d2 dress
@2945_9
= 0 9 14 sawn warm new sc4.1
R 2.2 3 3 food | | | w
R 6.2 3 3 food | | | w
w 2,6.4 5.2 6.6 2.4 rGw
w 2,6.4 8.4 9.8 2.4 rGw
w 2,6.4 11.6 13 2.4 rGw
@2945_10
= 0 13 14 sawn warm new sc4.1
R 2.6 3 3 gift | | | w
R 7.2 3.2 3 pharm big | סופר־פארם | | w
D 11 1.4 2.6 d_arm
w 2,6,10.2 5.2 6.6 2.4 rGw
w 2,6,10.2 8.4 9.8 2.4 rGw
w 2,6,10.2 11.6 13 2.4 rGw
@2945_0
= 0 5 14 sawn warm new sc4.1
R 2.5 2.8 3 bank | בנק הדואר | | r
w 2.5 5.2 6.6 2.4 rGw
w 2.5 8.4 9.8 2.4 rGw
w 2.5 11.6 13 2.4 rGw
@2935_13
= 0 44.5 9.8 dress cream tile sc5
A 3.6 2 4.1 gift low | | | k
A 9.8 1.9 4.1 wear in | | | r
A 14 2 4.1 wear in | | carter's | l
R 16.6 1.2 2.6 home | | | w
A 19 2 4.1 dark shut
A 23.6 2 4.1 jewel in | | | t
A 28.6 1.9 4.1 gift in | | | t
A 32.4 1.5 4.1 art in | | | k
A 36.6 2.4 4.1 jewel in | לב הזהב | Heart of Gold | k
A 41 2.5 4.1 food in big | | Mozes | r
w 3,6.2,10.2,14.6 5.8 7.9 1 aS
w 18.4,20.8,22.8,25.2 5.9 8 .95 aS
w 27.6,29.6,32.2 5.6 8 .95 aSw
w 35,38.2,41.4,43.4 5.9 8 .95 aS
b 5.6-11.5 5.2 iron 1.25
b 12.6-17.4 5.3 green 1.2
b 18.4-22.6 5.2 iron 1.2
@2926_3
= 0 17.7 14.4 dress cream sc4.3,7.3
R 2.7 3.4 2.9 home big | | | w | w
R 7 3.4 3 gift big | | APRIL | k
R 12 4 3 wear big | | Crazy Line | k
w 2.5,5,9,11,15,16.6 4.5 6.3 .85 aS
w 7 4.6 6.4 1.4 rn
w 3,13 8 10 .95 aS
w 6.4,9.8 7.5 9.8 2 rnG
w 13,15.8 10.8 12.8 .95 aS
w 3,6.4,9.8 10.8 13 1.5 rnG
b 5-9.2,10.4-14.6 3.95 iron .9
b 4.6-8,8.2-11.6 7.15 iron 1.1
b 4.6-8,8.2-11.6 10.5 iron 1.1
@2925_3
= 0 17.3 14.6 dress cream sc4.2
R 1.4 2.4 3 wear | | Crazy Line | k
A 5.4 2.5 3.6 wear low in | | FOX | r
A 8.8 2.5 3.6 wear low in | | FOX home | s
A 12 2.6 3.6 wear low in | | FOX | r
R 15.8 1.8 2.8 bank | | | b
w 1.8,16.2 4.8 6.7 .85 aS
w 4.6,6.3,8.8,12.6 5 7.1 .95 rn
w 1.6 8.2 10 .85 aS
w 5.6,12.2 8 10.2 1.9 rn
w 1.6 11.4 13.2 .85 aS
w 5.6,12.2 11.2 13.4 1.9 rn
b 3.6-7.4,10-15 7.7 iron 1.15
b 3.6-7.4,10-15 10.9 iron 1.15
b 13.8-17 4.3 iron .95
@3009_5
= 0 22.4 19 sawn white new sc4.4
R 3 3.6 3.2 wear | המשביר לצרכן | | w
R 8 4 3.2 wear
R 13.4 4 3.2 home
R 18.8 4 3.2 wear | | Hamashbir | w
w 2:21:3.1 4.9 6.2 .7 atn
w 2:21:3.1 7.8 10.4 1.5 rnG
w 2:21:3.1 12.2 15.4 1.5 rnG
w 2:21:3.1 16.4 18.2 1.5 rnG
@3009_6
= 0 8 19 sawn white new
R 4 6 3.2 wear | | HAMASHBIR | k
w 2.2,5.8 7.8 10.4 1.7 rnG
w 2.2,5.8 12.2 15.4 1.7 rnG
w 2.2,5.8 16.4 18.2 1.7 rnG
txt 4 11 5 .8 | המשביר לצרכן | | k
@3040_3
= 0 11 8.6 rock warm sc4 cor
R 3 3.4 3 food big | | | r | r
R 6.8 2 3 food big | | | r | r
R 9.6 2 3 food | | | r
w 2.4,5.4,8.6 4.6 6.9 1.15 aS
b 6.8-10.4 4 iron 1
= 11 24.5 8.2 rock warm sc3.9 cor
R 14 3.4 3 food big | שווארמה | Shawarma | r
R 18.6 3 2.9 grocery | | | g | g
R 22.2 2.6 2.9 scarf | | | r
w 13.2,15.4 4.5 6.8 1 rS
w 18.6,20.4,22.8 4.5 6.5 1 rS
b 11.8-16.2 3.95 conc 1.1
= 24.5 41.3 8.2 rock warm sc3.9 cor
R 26.4 3 2.9 tech | סלקום | | v
R 30 3 2.9 gift | | | k
R 34 3 2.9 wear big | | TOXIC FASHION | k
R 37.4 2.6 2.9 wear big | | Rose FASHION | k
w 26,28.2,30.6,33 4.5 6.6 1 rS
w 36,39.2 4.5 6.8 1 aS
b 35-40.8 3.95 iron 1.1
slab 24.6 34.6 3.8 1 .2
@3039_7
= 0 18.4 7.7 rock grey sc3.6 cor
R 3.6 3 2.7 wear | | | w | g
R 8 3.6 2.7 wear big | | | r | r
R 12 2.4 2.7 dark | | | R
R 16 2.8 2.7 scarf | | Tiffany's | v
w 1.4,3,5 4.2 6.2 .95 rS
w 7.6,9.4,11.4,13.6,16.4 4.2 6.2 .95 rS
b 1.8-6.6,7-10.6,11.4-15.8 3.7 iron 1
= 18.4 28 8.4 plast paint raw
w 19.6 4 6 1 r
cat 21 28 4 7.6
old 18.8 27.6 .4 2.8
txt 20.4 5 2.8 1.2 | מלון | HOTEL | o
@3020_0
= 0 19 9.2 plast paint raw
cat .6 18.6 4.2 8.6
old .6 18.8 .5 3
= 19 30 10.5 plast paint raw
old 19.4 29.6 .5 3
txt 24.4 8.8 6 .9 | | HOTEL | w
cat 20.4 28.6 4.4 8.4
txt 24.4 3.4 7 .9 | מלון חדש ברחוב יפו | Opening soon | t
= 30 40.2 5.6 dress warm
R 32.6 3.4 2.9 wear big | | Holla | k
R 37.4 3.6 2.9 food
w 33,37.6 3.9 4.7 2.6 rG
@3027_0
= 0 9.6 7.5 dress warm tile sc3.6
R 2.4 4 2.7 dark shut
R 7 3.8 2.7 tech big | | HOME DIGITAL | k
w 1.2,2.7,4.2,5.7,7.2,8.7 4.1 5.8 .85 rSB
b .2-9.4 3.6 white 1.2
= 9.6 21 10.8 dress warm cor sc3.6
R 11.4 2.4 2.7 jewel | | | R | R
R 14.6 3.2 2.7 food | | | R | R
R 18.4 3.2 2.7 bread | | | R | R
w 11.2,14.8,18.6 4 6.1 1 rS
w 11.2,14.8,18.6 7.2 9.3 1 rS
w 13,16.7,20.2 7.4 9 .8 rS
b 10.2-12.4,13.6-16.2,17.4-20 3.75 iron .9
b 10-12.6,13.4-16.6,17.2-20.4 7 iron 1 R
= 21 30 10.4 dress warm cor sc3.6
R 23 3 2.7 wear | | | R | R
R 27 3 2.7 gift | | | k | R
w 22.6,25.4,28.2 4 6.1 1 rS
w 22.6,25.4,28.2 7.2 9.2 1 rS
b 21.8-26.6 6.9 iron 1 R
b 24.2-28.8 3.75 iron .9
= 30 46 5.4 dress warm sc3.7
R 32 2.8 2.7 wear | | | k
R 35.6 2.8 2.7 scarf | | | r | r
R 39.4 2.8 2.7 food | | | w
R 43.2 3 2.7 gift | | | k | R
= 46 58.6 5 dress warm tile
R 48.4 3 2.7 bread big wide | מאפה נאמן | Neeman | R
R 52.2 3 2.7 bread big wide | מאפה נאמן | Neeman | R
R 56 3 2.7 bread big wide | מאפה נאמן | | R
@3025_0
= 0 15.4 5 dress pink tile sc3.9
A 1.5 2.3 3.2 wear seg in | | Crazy Line | k
A 4.7 1.4 3.2 scarf seg
A 8.4 2.7 3.2 jewel seg in | | PANDORA | s
A 12.6 2.6 3.2 wear seg in | | | t
= 15.4 36 9.3 sawn pink sc4 dep10
A 17.7 2.7 3.2 scarf seg in | | TAMPA | r
A 21.8 2.6 3.2 home seg
A 25.3 1.3 3.2 dark seg shut
A 28.4 2.2 3.2 wear seg | | | g
A 32 2 3.2 wear seg | | adidas | k
w 17.6,22.4,28,31.4,34 5.7 7 1 rn
w 19.4,20.6 5.9 6.8 .5 rn
b 16.6-24.6,26.8-30.4 4.6 stone 1.4
slab 15.6 36 9.2 1.6 .18 5a4a3e
@3106_3
= 0 19.5 6 dress grey tile
A 1.4 1.6 3.4 wear seg | | NIKE | k
R 5.4 5 2.8 scarf big wide | פאנקי פאשן | | w
A 14.2 4 3.8 food seg big | פיצוציית ישראלי | | w | r
D 18 1.3 2.4 d_old
@144_3
= 0 16 11 dress grey sc4.6,8 cor
A 4.4 2.8 4.4 wear in | | SUPER | b
R 8.4 2 2.6 scarf | | | r | R
R 11.2 2.2 2.6 gift | | | k | R
R 14.2 2 2.6 wear | | | k | R
w 1.6,4.4,7.2,10,12.8,15 5.4 7.4 .9 aS
w 1.6,4.4,7.2,10,12.8,15 8.8 10.2 .85 aS
b 5.8-11.4 4.9 iron 1.1
= 16 26 7.6 dress grey sc4.4
A 21 7.6 4.3 wear low big | | S. Fashion | k
w 17.6,20,22.4,24.8 5.2 6.9 .9 aS
= 26 35.4 9 sawn grey sc4
V 28 3 2.9 dark | עולם הבד | | k
R 32.2 3.6 2.9 wear big | סול | PigAL | k | k
w 27.8,30.6,33.4 4.6 7.6 2 rG
@140_3
= 0 12 8.6 sawn grey sc3.8
V 2.6 3.4 2.7 dark | | | k
R 6.6 3.2 2.7 home
R 10.2 2.6 2.7 wear | | | s
w 2.4,6,9.8 4.5 6.4 2.8 rG
= 12 24.6 7.2 rubble grey sc3.8
R 14 3 2.7 grocery | | | y | R
R 18 3 2.7 jewel big | תכשיטי שרית | | R | R
R 22 3 2.7 food | | | r
w 13.6,16.4,19.6,22.6 4.5 6.4 .9 aS
= 24.6 30 9.6 plast dirty
R 25.6 2.6 2.7 food big | סברס | | g
R 28.6 1.8 2.4 wear | | | w
w 25.7,28.2 5.4 7.2 1.8 rB
= 30 39 12.6 conc dirty plast
R 31 2.6 2.7 wear big | | MASADA | s
D 33.4 1.2 2.6 d_old
R 36.6 3.6 2.7 bank | | | k | k
w 30.8,37 9 11.4 1.9 rn
bay 30 33 4.7 3.9 .9 b4aa98
bay 34.8 38.8 4.7 3.9 .9 b4aa98
b 30-33.2,34.6-38.9 8.75 iron .95
= 39 49 9.4 old warm sc3.6
R 41 2.6 2.7 wear | | | n | n
R 46.4 4 2.8 wear | | | w | n
w 40.4,43.4 6 8 .8 rS
w 42 5.4 8 .95 rgLS
w 45.6 5.4 7.9 .85 aqS
b 41-43.6 5.3 iron .9
b 44.4-48.8 5.2 iron 1
@141_5
= 0 3 9.6 plast paint
A 1.6 1.7 3.8 gift
w 1.4 5 6.6 1.6 rGw
= 3 21 9.2 old warm sc4.4
A 5.2 2 3 dark in
R 10.4 2.4 3 wear | מלצ'ין | | k
R 15.6 1.6 3 jewel big | | | r | r
R 19 2 2.9 gift | | | r | r
w 4.2,6,13.6,15.4,18,19.6 5.7 7.6 .85 aS
w 9.8 5.2 7.8 2 as
b 3.6-20 4.9 iron 1.15
= 21 31.4 8.4 old warm sc4.2
R 22.8 2.6 2.8 wear | | | k | r
A 27.4 1.8 3 gift | | | r
R 30 2 2.7 scarf | | | r | R
w 22.4,24.6,27,29.6 5 6.9 .85 aS
@133_0
= 0 12.3 6 paint blue
R 2 3.6 4.7 wear green big | כל תענית | | t
R 5.8 3.4 4.7 wear green
R 9.4 2.8 4.2 cafe green big | | SORENTO | k
R 11.4 1.2 2.6 dark shut
awn .2 12 5.9 t .8 .3
@134_5
= 0 9.3 7.8 rubble warm sc4.2
V 6.2 5 2.9 dark
w 4.2,5.7,7.2 4.5 6.4 .85 aSB
b 3.6-9.2 4.1 iron .9
awn 3.8 9.1 3.5 S .6 .2
@134_6
= 0 11 7.4 old warm sc3.8
R 2.6 2.6 2.6 dark | | | k
D 4.9 .9 2.4 d_old
R 8.8 3 2.6 gift | | | t
w 2,5.1,7.8,9.3,10.6 4.4 6.2 .8 aS
b 6.6-10.8 4 iron .9
@3728_3
= 0 19.5 13.4 dress rust new sc3.4
R 1.8 2.8 2.8 wear | | | k
V 6.2 3 2.8 dark big | | SEIKO | n
D 9 1.1 2.5 d_dark
V 12 3 2.8 dark big | ספרים וקודש | | y
V 15.6 2.8 2.8 dark | תכשיטי יעל | | w
D 18.3 1 2.4 d_arm
w 2.4,6.4,12.2,16 4.9 6.7 1.7 rRw
w 2.4,6.4,12.2,16 8.2 10 1.7 rRw
w 2.4,6.4,12.2,16 11.2 12.7 1.7 rRw
b 4.8-8,10.6-13.8,14.6-17.6,.6-3.6 4.7 conc 1.1
b 4.8-8.2,10.6-13.9 8 conc 1.1
b 4.8-8.2 11 conc 1.1
@3740_4
= 0 6 8.2 rubble grey
d 2.4 1.4 2.4 d_old
w 3.8 5 6.7 .95 agL
@3740_6
= 0 12.4 8.6 rubble grey sc4.1
B 7 .85 2.6 1.2
d 1.6 1.2 2.8 d_iron
w 1.4,7.2,8.9 4.7 6.8 1.05 agL
b .6-6.8 4.2 iron .9
@3740_0
= 0 4 8.4 rubble grey
w 2 4.7 6.6 .9 agL
@3739_3
= 0 6.4 8.8 plast paint
A 1.8 2 2.8 dark shut
A 4.8 1.5 3.2 cafe
box -.2 6.3 4.7 2 1.6 4a3226 sheet
@1185_19
= 0 24.4 9 sawn white new sc3.8
R 4,9,14.4,20 3.4 3 cafe
w 3:22:3.8 5 7.4 2 rG
@1185_17
= 0 19.7 9 sawn white new sc3.8
R 4,9.6,15 3.4 3 bank
w 3:18:3.8 5 7.4 2 rG
@2957_4
= 0 4.4 7.4 dress cream
B 2.2 1.1 3 1.2
@2958_3
= 0 10 7.6 dress cream cor
K 1.6,3.4 .9 3.6 1
R 7 2.4 2.8 bank
w 2.4,5,7.6 4.8 6.4 1 sS
@2958_2
= 0 18 7.6 dress cream cor
R 3.4 2.8 2.8 cafe | | | B | R
R 8.4 2.8 2.8 gift | | | k
R 13.4 2.8 2.8 book | | | g
w 2.6:16:3.1 4.8 6.4 1 sS
@2954_1
= 0 20 16.4 rock warm sc4.4 cor
R 3 3.2 3 wear | | | k | R
R 7.4 3 3 gift | | | w | R
R 13.2 3 3 dark | תכשיטים | | w | r
R 17.6 2.4 3 wear | | | R | r
w 2.4:19:3.4 5.6 7.3 1.2 rSCw
w 2.4:19:3.4 9.1 10.8 1.2 rSCw
w 2.4:19:3.4 12.6 14.3 1.2 rSCw
b 7.4-11 8.8 conc 1.1
b 7.4-11,14.2-17.8 12.3 conc 1.1
= 20 40 16.4 rock warm sc4.4 cor
R 22 3 3 tech big | | LG | w | S
R 27 3.4 3 tech | סלולר | | r | S
R 32 3.4 3 food | | | b
R 37.4 3 3 bank shut | | | w
w 22.4:39:3.4 5.6 7.3 1.2 rSCw
w 22.4:39:3.4 9.1 10.8 1.2 rSCw
w 22.4:39:3.4 12.6 14.3 1.2 rSCw
b 28-31.4 5.3 conc 1.1
b 28-31.4,34.8-38.2 8.8 conc 1.1
b 28-31.4 12.3 conc 1.1
= 40 62 16.4 rock warm sc4.4 cor
R 41.8 2.6 3 wear
R 45.4 3 3 bank big | | Daily Tours | b
R 50 3.4 3 wear big | | | k
R 54.6 2.6 3 wear | | | k | t
R 58.4 3 3 jewel big | | KOBY ATAR | k | S
w 42.4:61:3.4 5.6 7.3 1.2 rSCw
w 42.4:61:3.4 9.1 10.8 1.2 rSCw
w 42.4:61:3.4 12.6 14.3 1.2 rSCw
b 44.4-48,51.2-54.8 5.3 conc 1.1
b 51.2-54.8 8.8 conc 1.1
b 44.4-48,51.2-54.8 12.3 conc 1.1
= 62 102 16.4 rock warm sc4.4 cor
R 64.4 3 3 gift | | | k | R
R 69.4 3.4 3 home | | | w | R
R 75 3 3 wear big | פורמל | | k
R 79 2.8 3 wear | | | k | S
R 84 3.4 3 food big | | | g | S
R 88.6 2.6 3 bank | | | w
R 92.6 3 3 wear | | | w | p
R 97 2.6 3 grocery | | | r | R
R 100.4 2 3 food | | | r | R
w 64.4:101:3.4 5.6 7.3 1.2 rSCw
w 64.4:101:3.4 9.1 10.8 1.2 rSCw
w 64.4:101:3.4 12.6 14.3 1.2 rSCw
b 66.4-70,80-83.6 5.3 iron 1.1
b 66.4-70,80-83.6,93.6-97.2 8.8 conc 1.1
b 66.4-70,93.6-97.2 12.3 conc 1.1
@2964_2
= 0 5.5 17 rock cream sc5.2 cor
D 2 1 3.4 d_dark
w 1.8 6 9 1 rn
w 1.8 10.2 12.6 1 rn
w 1.8 13.6 15.4 1 rn
b .9-2.9 5.6 stone .8
b .9-2.9 9.8 iron .8
@2964_1
= 0 6.5 17 rock cream sc5.2 cor
A 3.2 2.2 3.8 cafe low | | | k
w 3.2 6 8.4 1.1 aS
w 3.2 10.2 12.4 1.1 rS
w 3.2 13.6 15.4 1.1 rS
b 1.8-4.6 9.8 iron 1
@2964_0
= 0 15 17 rock cream sc5.2 cor
B 2.6 2.2 4.2 1.6
B 6.6 1.8 4.2 1.6
A 11 2.6 3.8 bank low | | | n
w 2.6,6.6 6.4 9 .95 rS
w 10.4,13 6 8.6 .95 rS
w 2.6,6.6,10.4,13 10.4 12.6 .95 rS
w 2.6,6.6,10.4,13 13.6 15.4 .95 rS
b 5.6-7.8,9.4-14 5.6 iron 1
@2937_0
= 0 27 12.4 sawn warm new sc4,7
R 1.6 2.6 2.8 food | | GREEN | r | r
R 5.2 3.4 2.8 food | | | k | c
R 9.2 3.4 2.8 food big | | JERUSALEM | R | c
R 13.2 3.2 2.8 cafe | | | R | c
R 17 3.2 2.8 cafe big | המטבח של הרצל | | R | c
R 21 3.2 2.8 food | | | w | c
R 25 3 2.8 grocery | | | g | c
w 2:26:3.6 4.7 6 2.2 rGw
w 2:26:3.6 7.9 9.2 2.2 rGw
w 2:26:3.6 10.4 11.6 2.2 rGw
= 27 36.3 12.4 sawn cream sc5 cor
R 31 1.8 3.2 book | | | r
B 34.6 2 4.4 2
w 30,34.6 6.2 9 1 aS
b 33.6-36 5.7 stone .7
w 30,34.6 10.2 11.8 .95 rS
@2937_8
= 0 6 12.4 sawn warm new sc4
R 2 2.6 2.8 food | | | R
R 4.6 1.8 2.8 food | מיץ טבעי | | y | y
w 1.8,4.4 4.7 6 2 rGw
w 1.8,4.4 7.9 9.2 2 rGw
w 1.8,4.4 10.4 11.6 2 rGw
@2937_7
= 0 6 12.4 sawn warm new sc4
R 3 3.4 2.8 cafe big | | COFFEE & TEA | k
w 3 4.7 6 2.6 rGw
w 3 7.9 9.2 2.6 rGw
w 3 10.4 11.6 2.6 rGw
@3002_2
= 0 26.4 13.6 rock warm sc4.2 cor
R 1.4 1.2 2.8 d_dark
R 5 2.4 2.8 food big | | BURGERSBAR | y | k
R 9.4 2.6 2.9 food no | | | k | k
R 13.6 2.6 3 cafe | | | k | S
A 17.6 1.9 3.4 cafe seg | | | k | S
A 21.6 1.9 3.4 cafe seg | | | S | S
B 24.6 1.2 3 1.4
w 1.4,5.4,9.8,13.4,17.8,21.6,24.6 5.4 7.6 1.05 rS
w 1.4,5.4,9.8,13.4,17.8,21.6,24.6 9.6 11.9 1.05 rSB
b 3.4-7.6,15.4-20 5 iron 1.1
b 2.6-7.4,11.4-15.4,16-20 9.2 iron 1.1
@3008_3
= 0 12.3 11.4 rock pink cor
R 2.6 2.4 2.8 food green | | | g | g
R 7 4.6 2.8 food big wide | סביח | | R | R
R 10.8 1.6 2.8 food | | | y
w 2.4,5.4,8.4,11 4.8 6.8 1 rS
w 2.4,5.4,8.4,11 8.2 10.2 1 rS
b 1.4-6.4 4.5 iron 1
b 7.4-11.8 7.9 iron 1
@3003_0
= 0 22 14 dress cream sc4.4 cor
R 3 2.8 2.9 cafe | | | B | R
R 7.4 2.8 2.9 food | | | r
R 11.8 2.8 2.9 wear | | | k
R 16.2 2.8 2.9 gift | | | n | R
R 20 2 2.9 food
w 2.4:20:3.4 5.3 7.4 1 rS
w 2.4:20:3.4 9 11.2 1 rS
b 4.6-8,11.4-14.8 5 iron 1.1
b 8-11.4,14.8-18.2 8.7 iron 1.1
@3008_2
= 0 10 11.4 rock pink cor sc4.4
A 5.4 1.9 3.8 gift in | | | t
R 9 1.6 2.6 food | | | r | r
w 2.4,5.4,8.2 5.4 7.6 .95 aS
w 2.4,5.4,8.2 8.8 10.4 .9 aS
b 6.8-9.8 5 iron 1.1
b 1.2-4 5 iron 1.1
@3007_1
= 0 23.3 11.2 sawn pink cor sc4.7,8.3
A 3.6 2.8 4 cafe white in | | Aldo | n
A 7.8 2.6 4 cafe in | | | k
R 11.8 1.5 3 bank | | | k
A 15.4 2.7 4 wear big | | HAGARA | R | r
A 19.4 2.7 4 cafe big in | ארומה אספרסו בר | aroma | k
R 22.2 1.2 2.6 d_double
pil .8,5.7,9.9,13.4,17.4,21.4,22.9 .5
w 3.6,7.8,11.8,15.4,19.4 5.6 7.7 .95 atS
w 3.6,7.8,11.8,15.4,19.4 9 10.6 1 aS
b 2-9.4 5.2 iron 1.15
b 13.4-21.2 5.2 iron 1.15
@3006_2
= 0 18 14 sawn warm sc4.1,8.6 cor
R 1.6 1.6 2.8 jewel | | Kitsch | w
R 4.6 3 2.8 gift big | | Tissot | k | w
R 8 2.6 3 jewel big | מוריה תכשיטים | Moriah Jewellery | n
R 12.6 2.6 3 book
R 16.4 2.6 3 book white
w 3,8,11.9,15.9 4.9 7.1 1.1 rnS
w 3,7,11.4,15.9 9.4 11.7 1.1 rnS
b 2.4-5.4,6.6-9,10.8-13.2,14.8-17.2 4.7 iron 1.05
b 1.6-4.6,5.8-8.8,10-13,14.8-17.4 9.2 iron 1.05
= 18 26.4 14 sawn warm sc4.1 cor
R 22.4 3 2.8 wear
txt 20.2 6 2.4 .7 | האיחוד הארצי | | c
txt 20.2 5.2 2.4 .7 | לשמיעה | | c
w 24 4.9 7 1.1 rnS
w 24 9.4 11.4 1.1 rnS
b 21.6-26 4.7 iron 1.05
b 21.6-26 9.2 iron 1.05
@3010_1
= 0 19.2 10.6 sawn pink cor sc4.6
A 2.8 2.5 3.9 jewel in big | | Amour | n
A 6.6 1.9 3.9 hall in | אכסניית יפו | HOSTEL | B
A 10.6 2.4 3.9 wear in | | Fly Foot | w | c
A 15 2.6 3.9 wear in | | INTIMA | k
w 2.8,6.6,10.6,15 5.6 7.9 .85 atS
b 4.8-9.4,14-17.6 5.2 iron 1.1
awn 14.2 16.2 8.7 c .9 .7
pil 18.4 1.2
= 19.2 29 10.6 dress pink cor sc4.6
R 21.4 2.4 2.7 wear | | | k
R 26 3.4 2.7 food | | | r | r
w 21,24,27 5.6 7.8 .95 aS
b 22.8-28.2 5.2 iron 1.1
@3019_1
= 0 9.4 4.6 dress grey raw
R 2 3 2.6 wear big | | | r | r
R 6.8 3.6 2.6 wear big wide | תמנון | tamnoon | b | b
= 9.4 14.6 4.8 dress grey raw
R 12 4 2.6 scarf big | | | w | r
= 14.6 51 4.6 dress warm tile
R 17 3.6 2.6 wear big | כמעט חינם | | b | b
R 22.2 4 2.8 wear big in | | SCOOP | k | k
R 28.4 4.2 2.8 dark white
R 34.4 3.6 2.8 wear big wide | | TO GO | r
R 38 2 2.7 gift | | | w
R 42.2 3.4 2.7 wear big wide | | SKECHERS | b | b
R 46.8 4 2.9 wear big in | | LordKitsch | k | S
= 51 56 5 dress warm
R 53.4 3.2 2.6 wear | | KHALIFA | w | p
= 56 65.5 9.4 dress warm cor sc4.3
A 58.6 2.2 3.8 bank in | | | b
A 61.4 2.2 3.8 bank in | | | r
A 64 2 3.8 food in | | | t | r
w 57.6,59.6,62.4,64.4 5.4 7.4 .85 atS
b 57-60.4,61.4-65 5 iron 1.1 t
@3021_1
= 0 62 5.6 dress cream raw
N 4,12,20,28,36,44,52,59.6 6.9 4.9 wear | גבי מודל | | k | b | דניס | DENIS | t | b | פנינה | | k | b | | | w | b | | Naama | g | b | | טוקה | TOKA | k | b | | לי'ס | LEE'S | B | b | |  | | w | b
slab 0 62 5.2 .5 .45
= 62 74 5.4 plast paint
R 65 4.4 3 home big | מכשירי כתיבה | | r
R 70.6 3.6 3 wear | | | w
w 65,70.6 3.9 4.7 2.8 rG
= 74 91.4 5.2 dress warm tile
R 76.4 3 2.7 food | | | w | w
R 80.2 3 2.7 wear | | | w | w
R 84.6 3.6 2.7 food | | | R | R
R 89 2.8 2.7 food | | CHALA | R | R
@3024_3
= 0 4.4 5.6 dress cream raw
N 2.2 3.2 4.9 dark
= 4.4 10 5.8 rubble warm
A 7 2.2 3.4 bread | מאפה נאמן | | R
@147_2
= 0 14 5.4 dress pink tile sc3.9
R 3 2.6 3 wear big green | | | k
R 7 3 3 wear green
R 11.4 3 3 food | | | k
@146_3
= 0 25 14.6 sawn warm new sc4
R 2.4 3 2.7 food | | | r | r
R 6.6 3 2.7 food big | | Rolfizz | r | r
R 10.8 3 2.7 food | | | R | r
R 15 3 2.7 cafe | | | r | r
R 19.4 3 3 dark green
V 23 2.6 2.7 dark
w 2.6:24:3.6 5 6.8 1.7 rRw
w 2.6:24:3.6 8.2 10 1.7 rRw
w 2.6:24:3.6 11.4 13.2 1.7 rRw
b 1-4.4,8.2-11.6,15.4-18.8 4.6 conc 1.2
b 1-4.4,8.2-11.6,15.4-18.8 7.8 iron 1.2
b 1-4.4,8.2-11.6,15.4-18.8 11 iron 1.2
= 25 34 14.6 sawn pink new sc4
R 27 2.6 3.2 wear big white | | Delta | g
R 31.4 3.6 3.2 wear white
w 27,31.4 5 6.8 1.8 rRw
w 27,31.4 8.2 10 1.8 rRw
w 27,31.4 11.4 13.2 1.8 rRw
b 25.8-28.8 7.8 conc 1.2
@145_3
= 0 13 15.4 sawn grey new sc3.6
R 3 2.6 2.8 food | אמשיל | | k
R 6 2.2 2.8 wear | | basic | k
R 10.4 2.8 2.8 bank
w 4,9.4 5.4 7.4 1.8 rRwC
w 4,9.4 8.5 10.6 1.8 rRwC
w 4,9.4 11.8 13.8 1.8 rRwC
b 2-7,8-11 5.2 iron 1.2
b 2-7,8-11 8.3 conc 1.2
b 2-7,8-11 11.5 iron 1.2
@143_2
= 0 20 4 sheet blue raw
txt 5 1.4 6 1.4 | למכירה | 03-3736000 | n
txt 14.6 1.2 7.6 1.6 | כי הדרך אלינו קצרה | משרדים ומסחר | n
@132_28
= 0 9.2 6 sawn cream raw sc3.5
R 2.6 4 2.7 scarf wide | | | w | r
R 7 3.4 2.7 wear big wide | אותנטי | Authentic | w
w 6.8 3.6 5.2 3 rG
= 9.2 18.4 6 sawn white raw
R 11 2.6 2.7 wear | | Stella | k
R 15.4 4 2.7 jewel big wide | תכשיטי בן יהודה | Ben Yehuda | w
w 11,15.4 4 5.4 3 rG
= 18.4 46 6.6 sawn cream raw sc3.5
R 23 4.6 2.7 grocery wide | | | w | r
R 28 4 2.7 scarf wide | | | r | r
R 33 4.4 2.7 tech big wide | | SIEMENS | k | r
R 39 4.4 2.7 tech big wide | | PUNTEN | r
D 43 1.2 2.4 d_dark
w 21.6:44:1.9 4 5.8 1.4 rn
@132_27
= 0 8 17.4 sawn white new sc4
R 2.4 3 3 wear white
R 6 3 3 food | | | o
w 2.2,5.8 5.2 7 1.8 rRwG
w 2.2,5.8 8.6 10.4 1.8 rRwG
w 2.2,5.8 12 13.8 1.8 rRwG
w 2.2,5.8 15 16.6 1.8 rRwG
b 1.2-3.2,4.8-6.8 5 iron .3
b 1.2-3.2,4.8-6.8 8.4 iron .3
= 8 53.5 16 sawn warm new sc4.3
R 11 3 2.9 tech | | | k | w
R 15.4 3.6 2.9 home | | | w | w
R 19.6 3 2.9 wear | | Fashion City | k
R 23.8 3 2.9 wear | | | k
R 27.6 2.6 2.9 bank | | | g
R 31.8 3.4 2.9 wear big in | | Rachel | k
R 36 2.8 2.9 wear
R 40.4 3.4 2.9 tech big | סטוק הסלולר | | k
R 45 2.8 2.9 wear | | | w
R 49.4 4.4 3 dark
slab 8 56 3.9 1.5 .5 cfc6b4
box 8 56 4.4 .5 .16 cfc6b4 plast
w 13,21.4,29,37,44.2,51.6 7.8 9.2 1.4 rRw
w 16.4,24.6,32.8,40.6,48 7.2 9.6 2.6 rRw
w 13,21.4,29,37,44.2,51.6 11.2 12.6 1.4 rRw
w 16.4,24.6,32.8,40.6,48 10.6 13 2.6 rRw
w 12,17,23,28,33,39,45,50 4.7 5.9 2.6 rG
w 16.4,24.6,32.8,40.6,48 14 15.6 2.6 rRw
b 14.8-18.4,23-26.6,31-34.8,38.8-42.6,46.2-50 7 iron 1.3
b 14.8-18.4,23-26.6,31-34.8,38.8-42.6,46.2-50 10.4 conc 1.3
b 14.8-18.4,23-26.6,31-34.8,38.8-42.6,46.2-50 13.7 iron 1.3
= 53.5 57 16 sawn warm new
R 55.3 2.6 2.7 wear | | | k
w 55.2 4.7 6 1.8 rB
w 55.2 7.2 8.6 1.8 rRw
w 55.2 10.6 13 2 rRw
b 53.7-56.9 8.8 iron 1.3
b 53.7-56.9 12 iron 1.3
= 57 61.5 5.6 sawn cream raw
R 59.4 3.8 2.6 scarf wide | | | r | r
@132_25
= 0 22 17.4 sawn cream new
N 2.4,6.9,11.4,16 4 3.9 cafe | קפה גולי | | R | | קפה גולי | | R | | | OREN | k | | אורן נתנאל | Oren Natanel | k |
R 20 2.6 3.2 wear | | | k
slab 0 22 4.1 .5 .5 cfc6b4
w 3:20:4.2 5.4 7.2 1.8 rRwC
w 3:20:4.2 8.7 10.5 1.8 rRwC
w 3:20:4.2 12 13.8 1.8 rRwC
w 3:20:4.2 15 16.4 1.8 rRwC
b 2-4,10.4-12.4,18.6-21 5.1 iron .9
b 6-8.4,14.6-16.8 8.4 iron .9
b 2-4,10.4-12.4 11.7 iron .9
@132_23
= 0 36.6 8.2 sawn yellow new
N 2.6,7.7,12.8,17.9,23,28.1,33.2 4.2 5.2 dark
@3742_14
= 0 30 13.4 rock pink sc4.6,9 cor
A 3.4 2.4 3.8 home seg | | | w
A 7 2.4 3.8 wear seg | | SHUK | k
A 10.6 2.4 3.8 cafe seg
d 14 1.6 3.9 d_blue
A 17.6 2.4 3.8 gift seg
R 21.4 2.8 2.7 food | | | y
R 25 2.8 2.7 home white
D 28 1.2 2.6 d_grill
pil .5,5.2,8.8,12.4,15.6,19.4 .55
w 3.4,7,10.6,14,17.6 5.6 8.2 1.3 aSRw
w 22,25.4,28.4 5.6 7.8 1.2 rRwC
w 3.4,7,10.6,14,17.6,22,25.4,28.4 9.8 12 1.3 rRwC
b 1.8-5,5.6-8.6,9.2-12,12.6-19 4.9 iron 1.05
b 1.8-5,9.2-12,16-19.2 9.4 iron 1.05
= 30 37 14.6 sawn dirty new sc3.6
R 32 2.6 2.7 food | | | S | w
R 35 2.6 2.7 book green | | | k | w
w 32,35 4.6 6.4 1.9 rRwC
w 32,35 7.8 9.6 1.9 rRwC
w 32,35 11 12.8 1.9 rRwC
b 31-36.4 7.6 conc 1.2
= 37 46.4 14.6 sawn warm new sc3.6
R 39 3 2.7 gift green big | כלי כתיבה | | t | w
D 41.6 1 2.5 d_dark
R 43.4 2.2 2.7 art big | גלריה ומסגרות לתמונות | | y
R 45.6 1.4 2.5 book | | | w
w 39,42.6 4.4 6.4 2.6 rGw
w 39,42.6 7.7 9.7 2.6 rGw
w 39,42.6 11 13 2.6 rGw
w 45.4 4.6 6 1.4 rRwC
w 45.4 7.8 9.2 1.4 rRwC
w 45.4 11 12.4 1.4 rRwC
b 37.3-40.7,40.9-44.3 4.2 white 1.1
b 37.3-40.7,40.9-44.3 7.5 conc 1.1
b 37.3-40.7,40.9-44.3 10.8 white 1.1
= 46.4 93.3 14.6 dress dirty new sc3.4
R 48 2.6 2.7 art white big | האמנים | | w
R 51.4 2.8 2.7 tech green | | | S
R 55 2.6 2.7 tech big | | iPhone | k
R 58.6 2.4 2.7 dark
R 62 2.6 2.7 wear | | | r | r
R 65.6 2.6 2.7 gift | | | k
R 69.4 2.6 2.7 food | | | r
R 73 2.8 2.7 wear | | | n
V 77.8 3 2.7 dark
R 81.2 2.4 2.7 book | | | w
R 84.8 2.6 2.7 bread | | | y | y
R 88 2.6 2.7 food | | | y
V 91.4 2.6 2.7 dark
w 47.6,55.2,59.4,65.4,71,77.2,83.4,87 4.8 6 1.2 rRwC
w 47.6,55.2,59.4,65.4,71,77.2,83.4,87 8 9.2 1.2 rRwC
w 47.6,55.2,59.4,65.4,71,77.2,83.4,87 11.2 12.4 1.2 rRwC
w 51.4,63,68.4,74.2,80,90.4 4.2 6.2 2.2 rGw
w 51.4,63,68.4,74.2,80,90.4 7.4 9.5 2 rRw
w 51.4,63,68.4,74.2,80,90.4 10.6 12.7 2 rRw
b 61.6-64.4,78-81.8,88.6-92.4 4 iron 1.1
b 49.6-53.2,61.6-64.4,66.8-70,78-81.8,88.6-92.4 7.2 conc 1.1
b 49.6-53.2,66.8-70,72.6-75.8,78-81.8,88.6-92.4 10.4 iron 1.1
@3737_3
= 0 5.4 8.8 old pink tile sc3.4
R 2 3.6 2.6 jewel big wide | א.ד.מ תכשיטים | A.D.M | k | k
w 1.6,4 5.2 7.2 .9 r
b .4-4 4.3 green 1.1
@3736_3
= 0 10.6 7.6 old warm sc4.2 cor
A 2.2 2 3.3 cafe | | | k
A 5.2 2 3.3 cafe green
A 8.4 2.2 3.3 cafe | | | B
w 1.6,4,6.4,8.8 4.8 6.6 .85 aS
b .6-10 4.2 iron 1.05
= 10.6 16.6 5.4 rubble grey
D 11.8 1.1 2.4 d_green
A 14 2.2 3.1 gift | | | r
w 15.4 3.7 4.6 .8 r
= 16.6 26.4 4 old grey tile
V 18.6 3 2.7 dark plain
R 23.6 4.4 2.6 grocery
awn 15.8 21.2 3.3 c 1.8 .7
awn 21.4 26 3.3 c 1.8 .7
= 26.4 37.4 7.8 sheet brown tile
R 29 4.4 2.5 grocery
R 34 4.2 2.5 grocery | | | r
awn 26.6 31.8 3.2 c 2.2 .8
awn 32 37.2 3.2 c 2.2 .8
txt 29.4 5 4 .9 | טמבור | | B
bay 33 36 4.3 2.8 .5 d8d2c4
= 37.4 43.4 9 old warm
V 40.4 4.4 2.7 dark plain
awn 37.6 43.2 3.7 c 1.8 .7
bay 38.2 42.6 4.6 3.4 .7 d8d2c4
slab 37.4 43.4 8.9 .7 .16 5a4a3e
= 43.4 50 15.6 old warm sc4.4
B 45 1.1 2.8 1.3
D 47.6 1.6 2.6 d_double
txt 47.4 2.75 2.2 .7 | שער אבא לוי | | y
w 44.8,47.6 5.4 7.4 .95 rR
w 44.8,46.8,48.8 8.6 10.6 .85 rn
w 45.4,48.2 12 13.6 .9 rn
b 44-49.6 8.4 iron 1.2
b 44-49.6 5 conc .5
txt 47 5.3 4.4 1 | בית המדרש זוהרי חמה | ZOHAREI CHAMA | w
= 50 53.6 11 old dirty
R 51.6 3 2.8 wear white big wide | | Hadas | W
w 51.6 5 7 1.4 rw
w 51.6 8.2 10 2.4 rGw
b 50.4-53.4 7.9 white 1.1
@3796_3
= 0 10 7.6 dress pink sc3.7
R 2.4 3 2.6 food | | | r | w
R 6.4 3.6 2.6 food big | | | R | R
w 2.4,5,7.8 4.6 6.6 .9 aS
b 1-9 4.2 iron 1.1
= 10 20 7.8 old dirty sc3.7
V 13.4 3.8 2.9 dark
R 17.2 1.5 2.7 food big | | | o
V 19 1.6 2.7 dark
w 12.4,14.8 4.5 6.4 .85 atS
w 18 4.4 6.8 3 rG
b 11.4-17 4 iron 1.15
b 17.1-19.9 4 conc 1.2
= 20 31 7.6 old dirty tile sc3.6
V 21.8 2.8 2.7 dark | שיר שלום | | w
R 25 3 2.7 food | | | w
R 28.8 3 2.7 grocery | | | w
awn 23.4 30.8 3.7 c 1.9 .8
w 21.4,29.4 4.9 6.6 .9 rS
b 20.2-23.6 4.1 iron 1.1
= 31 39.2 7.6 old warm tile sc3.6
R 33 2.8 2.7 grocery | | | r
R 36.8 2.8 2.7 cafe
awn 31.2 38.8 3.6 c 1.9 .8
w 32.6,34.4,36.2,38 4.6 6.5 .85 aS
b 31.4-38.8 4.1 iron 1.1
@3734_0
= 0 8 12.6 sawn yellow new
A 3 1.8 3.4 dark shut
R 6.4 2.4 2.7 grocery | | | o | o
awn -.6 7.8 5.3 S 2.6 .7
w 4.6 7.6 8.9 2 rGw
w 4.6 10.4 11.7 2 rGw
@3703_6
= 0 17 17 dress warm new sc3.9
A 1.8 2.2 3.6 food in | | TRATTORIA | y
A 5 2.2 3.6 cafe
A 8.2 2.2 3.6 food in big | חצות | | y
A 12 2.4 3.6 cafe
A 15.4 2.2 3.6 food in | מסעדה | | y
rnd 4.8,8.2,11.6,15.2 5.2 .3
w 2.2,5,6.2,7.4,10,11.2,12.4,13.6,15,16.2 7.3 8.7 .65 rn
w 2.2,5,6.2,7.4,10,11.2,12.4,13.6,15,16.2 10.9 12.3 .65 rn
w 2.2,5,6.2,7.4,10,11.2,12.4,13.6,15,16.2 14.4 15.8 .65 rn
@3703_7
= 0 18.4 17 dress warm new sc3.9
A 2 2.2 3.6 cafe
A 5.2 2.4 3.6 food | | | k | R
A 9 2.2 3.6 grocery
R 13 3 2.7 grocery | | | r | R
R 16.6 2.6 2.7 food | | | o | R
rnd 1.8,5,8.6,12,15.6 5.2 .3
w 1.6,2.8,4,5.2,8,9.2,10.4,13,14.2,15.4,16.6 7.3 8.7 .65 rn
w 1.6,2.8,4,5.2,8,9.2,10.4,13,14.2,15.4,16.6 10.9 12.3 .65 rn
w 1.6,2.8,4,5.2,8,9.2,10.4,13,14.2,15.4,16.6 14.4 15.8 .65 rn
@3798_4
= 0 27 10.4 dress warm sc3.8
R 3 3 2.7 grocery | | | r | R
R 7.4 3 2.7 bread | | | y | R
R 12 3 2.7 food | | | g | c
R 16.6 3 2.7 gift | | | k | c
R 21 3 2.7 grocery | | | r | r
R 25 2.4 2.7 food | | | w
w 3:25:3.6 4.8 6.6 .95 aS
w 3:25:3.6 8 9.6 .95 rS
b 5-12,16-22.6 4.3 iron 1.05
`;
