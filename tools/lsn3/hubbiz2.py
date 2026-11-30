"""One-off patch of tools/hub.html for Business lessons 7-10: appends their vocabulary to VOCAB_BIZ (field l = lesson number,
same order as the existing biz entries) and extends the lesson filter buttons. Run once from tools/lsn3:  python3 hubbiz2.py
(re-running skips words already present)."""
import sys,json,importlib
sys.path.insert(0,'.')
import core2
H='../hub.html'
h=open(H,encoding='utf8').read()
k='var VOCAB_BIZ=';i=h.index(k);j=h.index('];',i)+1
cur=json.loads(h[i+len(k):j]);have={w['zh'] for w in cur};new=[];skipped=[]
for n in (7,8,9,10):
    m=importlib.import_module('b%d'%n);core2.addw([t['zh'] for t in m.L['terms']])
    for t in m.L['terms']:
        if t['zh'] in have: skipped.append((n,t['zh']));continue
        have.add(t['zh']);ex=t['ex']
        if isinstance(ex,str):
            z,a=ex.split('｜',1);ex=[z,core2.py(z),a]
        elif ex: ex=list(ex)
        new.append({"zh":t['zh'],"py":t['py'],"ar":t['ar'],"note":"","ex":ex or None,"sup":0,"l":n})
print(len(new),'new; skipped (already in the dictionary):',skipped)
h=h[:i]+k+json.dumps(cur+new,ensure_ascii=False)+h[j:]
old="(crs==='biz')?[0,4,5,6]"
if h.count(old)==1: h=h.replace(old,"(crs==='biz')?[0,4,5,6,7,8,9,10]")
open(H,'w',encoding='utf8').write(h)
