# Builds the data of the culture-lesson prototypes from the REAL lesson 5 sources:
#   tools/lsn3/cl5.py (sections, terms, exercises, discussion prompts), ck.py (definitions), build3.py (pinyin/word segmentation)
# and tools/lab-culture/images.json (the 17 PPTX images). Writes tools/lab-culture/data.json.
import os,sys,json,re
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(H))
os.chdir(os.path.join(ROOT,'tools','lsn3'));sys.path.insert(0,'.')
import build3 as B,cl5,ck
cl5.setup()                                   # lesson-5-only pronunciation fixes (same as the generator)
L=cl5.L;C=ck.CK[5]
for t in L['terms']:B.ALLT.setdefault(t['zh'],t['ar'])
def sp(s):
    a=s.split('｜',1);return a[0].strip(),(a[1].strip() if len(a)>1 else '')
# Chinese glosses: the lesson's own definitions (ck.CK[5]['defs']) and the example sentences of the terms
ZHG={d['zh']:sp(d['def'])[0] for d in C['defs']}
for t in L['terms']:
    if t.get('ex') and t['zh'] not in ZHG:ZHG[t['zh']]=sp(t['ex'])[0]
def toks(zh):
    out=[]
    for x in B.pytok(zh):
        if len(x)==1:out.append([x[0]])
        else:
            w,p=x;ar=B.gloss(w);g=ZHG.get(w,'')
            out.append([w,p,ar,g] if (ar or g) else [w,p])
    return out
def chunk(s,label=''):
    zh,ar=sp(s);c={'t':toks(zh),'ar':ar,'zh':zh}
    if label:c['l']=label
    return c
GID=['kor','man','mon','tib'];NAME=['朝鲜族','满族','蒙古族','藏族'];SEAL=['朝','满','蒙','藏'];NICK=['白衣民族','建立清朝','成吉思汗','藏传佛教']
CARD={'分布':'region','人口':'region','在中国':'region','语言':'bg','价值观':'bg','历史':'bg','国家与历史':'bg','生活':'bg','宗教':'bg'}
UL={'服饰':'dress','饮食':'food','节日':'fest','宗教':'bg','马奶酒':'food','敖包':'bg'}
DIMS=[('region','地区与人口'),('dress','服饰'),('food','饮食'),('fest','节日'),('rite','礼仪与禁忌'),('bg','历史与信仰')]
secs=L['sections'];groups=[]
for gi in range(4):
    s=secs[gi+1];g={'id':GID[gi],'zh':NAME[gi],'seal':SEAL[gi],'nick':NICK[gi],'head':sp(s['ar'])[0] if False else s['ar'],'intro':None,'key':None,'tl':[],'cells':{d:[] for d,_ in DIMS}}
    rite=False
    for b in s['b']:
        k=list(b)[0];v=b[k]
        if k=='p':
            zh=sp(v)[0]
            if zh in('禁忌：','礼仪与禁忌：'):rite=True
            elif g['intro'] is None:g['intro']=chunk(v)
            else:g['intro']['more']=chunk(v)
        elif k=='cards':
            for c in v:
                g['cells'][CARD[c[0]]].append(chunk(c[2],c[0]))
        elif k=='tl':
            for y,txt in v:g['tl'].append({'y':y,**chunk(txt)})
        elif k=='ul':
            for it in v:
                zh,ar=sp(it)
                if rite:
                    zh=re.sub(r'^\d+\.\s*','',zh);ar=re.sub(r'^[٠-٩]+\.\s*','',ar)
                    g['cells']['rite'].append(chunk(zh+'｜'+ar))
                else:
                    lab,rest=zh.split('：',1);d=UL[lab]
                    a2=ar.split(':',1)[1].strip() if ':' in ar[:30] else ar
                    g['cells'][d].append(chunk(rest+'｜'+a2,lab if lab in('宗教','马奶酒','敖包') else ''))
        elif k=='key':
            g['key']=chunk(v)
    if gi==3:g['cells']['rite'].append(chunk(g['key']['zh']+'｜'+g['key']['ar'],'献哈达'))   # the 献哈达 etiquette line
    groups.append(g)
# overview section
ov={'intro':[],'cards':[],'key':None,'places':[]}
for b in secs[0]['b']:
    k=list(b)[0];v=b[k]
    if k=='p':ov['intro'].append(chunk(v))
    elif k=='cards':ov['cards']=[{'zh':c[0],'ar':c[1],**chunk(c[2])} for c in v]
    elif k=='key':ov['key']=chunk(v)
    elif k=='ul':ov['places']=[chunk(x) for x in v]
tb=secs[5]['b'][0]['table']
compare={'head':[sp(h)[0] for h in tb['head']],'rows':[[r[0]]+r[1:] for r in tb['rows']]}
terms=[]
for t in L['terms']:
    ex=sp(t['ex']) if t.get('ex') else None
    terms.append({'zh':t['zh'],'py':t['py'],'ar':t['ar'],'ex':{'t':toks(ex[0]),'ar':ex[1]} if ex else None,'zhg':ZHG.get(t['zh'],'')})
practice=[]
for p in L['practice']:
    q=dict(p);q['qt']=toks(p['q']);practice.append(q)
discuss=[{'q':d['q'],'qt':toks(d['q']),'ar':d['ar'],'frames':d['frames'],'use':d['use'],'model':chunk(d['model'])} for d in L['discuss']]
imgs=json.load(open(os.path.join(H,'images.json'),encoding='utf8'))
DATA={'meta':{'zh':L['title_zh'],'n':5,'ar':L['title_ar']},'dims':[{'id':a,'zh':b} for a,b in DIMS],'groups':groups,'overview':ov,'compare':compare,'terms':terms,'practice':practice,'discuss':discuss,'images':imgs}
out=json.dumps(DATA,ensure_ascii=False,separators=(',',':'))
open(os.path.join(H,'data.json'),'w',encoding='utf8').write(out)
print(len(out),'bytes;',sum(len(g['cells'][d]) for g in groups for d,_ in DIMS),'cell chunks;',len(terms),'terms;',len(practice),'exercises;',len(imgs),'images')
for g in groups:print(g['zh'],{d:len(g['cells'][d]) for d,_ in DIMS},'tl',len(g['tl']))
