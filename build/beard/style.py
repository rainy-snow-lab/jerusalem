"""Какая борода у кого: длины в метрах (chin подбородок, cheek щёки, mus усы), side доля длины на скулах, puff пышность, wave волнистость, taper сужение книзу, grey доля седых волос, c цвет."""
B=lambda chin,cheek,mus,c,**k:dict(chin=chin,cheek=cheek,mus=mus,c=c,**{'side':.6,**k})
DK,BR='#1b1512','#3a2719'
STYLE={
 'haredi1':B(.056,.012,.015,'#1f1713',side=.5,wave=1.1),'haredi2':B(.105,.016,.018,'#4b2e1b',side=.55,puff=.04,wave=1.3),'haredi3':B(.036,.010,.014,'#2b1f17',side=.5),
 'dati1':B(.015,.009,.010,BR,q=1.1),'dati3':B(.038,.012,.014,'#70452a',wave=1.2),'dati4':B(.032,.011,.012,'#3a251a',wave=1.2),'dati5':B(.012,.007,.009,'#241812',side=.5),'dati6':B(.042,.012,.014,'#8d867d',grey=.35),
 'tallit':B(.13,.018,.020,'#5b5148',puff=.10,wave=1.1,grey=.35),'tallit2':B(.057,.014,.016,DK,grey=.06),'local1':B(.011,.007,.013,DK,side=.5),
 'rabbi1':B(.155,.022,.024,'#cbc5ba',side=.62,puff=.12,wave=1.2,grey=.3),'rabbi2':B(.180,.024,.025,'#b6aea0',side=.62,puff=.10,wave=1.3,grey=.4),'rabbi3':B(.150,.022,.022,'#8d857a',side=.62,puff=.12,wave=1.,grey=.45),
 'breslov1':B(.105,.018,.018,'#2c1d14',puff=.06,wave=1.5),'breslov2':B(.125,.020,.020,'#7a4526',side=.62,puff=.10,wave=1.6),'breslov3':B(.070,.016,.016,'#a97c48',wave=1.4),
 'habad1':B(.085,.018,.017,'#3b2417',puff=.05,wave=1.2),'habad2':B(.140,.022,.024,'#bdb6ab',side=.62,puff=.12,wave=1.1,grey=.3),'habad3':B(.042,.013,.013,'#5a3a22',wave=1.2),
 'yem1':B(.074,.013,.014,'#d6d1c6',puff=.03,wave=1.2,grey=.2),'yem2':B(.042,.011,.012,'#17110e',wave=1.5),'arab1':B(.027,.010,.013,'#c4beb2',grey=.25),'arab4':B(.042,.012,.014,'#bdb7ab',grey=.25),
 'franc1':B(.036,.012,.013,BR,grey=.08),'greek1':B(.150,.022,.024,'#b9b2a6',side=.62,puff=.12,wave=1.2,grey=.4),'armen1':B(.054,.014,.015,'#1d1613',grey=.10),'ethio1':B(.060,.012,.013,'#6d6a66',wave=1.3,grey=.4),
 'old1':B(.012,.006,.019,'#cfcac0',must=1,grey=.3),'sell2':B(.012,.006,.021,'#4a4440',must=1,grey=.25),'pil1':B(.010,.006,.010,BR,side=.5)}
