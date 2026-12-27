# удар колокола, вагон Citadis в Дублине
put('trbell',fade(peak(hp(rd(239646,47.33,48.35,'afftdn=nr=20:nf=-60'),300)),.002,.45),72)
# двери и предупреждающий сигнал: Citadis 302 у остановки Glories в Барселоне. Сигнал выделен полосой 3,5-4,1 кГц из-под уличного шума
NR='afftdn=nr=22:nf=-34,equalizer=f=8000:t=q:w=20:g=-30'
put('tropen',fade(peak(hp(rd(186035,13.2,15.0,NR),90)),.05,.4),72)
put('trshut',fade(peak(hp(rd(186035,21.15,22.3,NR),90)),.06,.5),72)
b=bp(rd(186035,19.15,20.95),3500,4150);n=int(.012*SR);e=np.convolve(abs(b),np.ones(n)/n,'same');g=np.clip((e/e.max()-.16)/.12,0,1);put('trbeep',fade(peak(b*g,.6),.005,.1),64)
