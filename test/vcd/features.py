import json, re, statistics as st, sys
V=json.load(open(sys.argv[1]))
FW=set("a an the of to in on at for with by from and or but that which who whom whose this these those it its is are was were be been being have has had do did does i my me we our they them their he she his her as if then than so because since while when where how what also only just more most some any each other such into about over after before through".split())
def sents(t): return [s for s in re.split(r'(?<=[.!?])\s+(?=[A-Z"])',t.strip()) if s]
rows=[]
for k,v in V.items():
    t=v['text']; ss=sents(t); L=[len(s.split()) for s in ss]
    w=re.findall(r"[A-Za-z']+",t.lower())
    rows.append(dict(k=k,z=v['zerogpt'],
      mean=round(st.mean(L),1),
      fw=round(sum(x in FW for x in w)/len(w),3),
      wlen=round(st.mean(len(x) for x in w),2),
      colon=t.count(':'),
      because=len(re.findall(r'\bbecause\b|\bin order to\b',t)),
      passive=len(re.findall(r'\b(was|were|is|are|been)\s+\w+(ed|en)\b',t)),
      that_rel=len(re.findall(r'\b(papers?|model|ideas?|ones?|query|work)\s+that\b',t)),
      zero_rel=len(re.findall(r'\b(papers?|model|ideas?|the \d+ \w+)\s+(I|it|they|we)\s+\w+',t)),
      paren=t.count('('),
    ))
rows.sort(key=lambda r:-r['z'])
keys=['z','mean','fw','wlen','colon','because','passive','that_rel','zero_rel','paren']
print('variant'.ljust(24)+''.join(x.rjust(9) for x in keys))
for r in rows: print(r['k'].ljust(24)+''.join(str(r[x]).rjust(9) for x in keys))
