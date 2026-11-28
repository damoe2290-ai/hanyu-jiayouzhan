# Extracts the 17 images from the lesson's source PPTX, crops the ones with watermarks, resizes to <=800px wide and
# writes WebP under lab-culture/img/ (target < 100 KB each). Also writes tools/lab-culture/images.json.
# Usage: python3 tools/lab-culture/img_prep.py path/to/lesson.pptx
import sys,os,re,io,json,zipfile
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT=os.path.join(ROOT,'lab-culture','img')
z=zipfile.ZipFile(sys.argv[1])
slide_of={}
for n in z.namelist():
  m=re.match(r'ppt/slides/_rels/slide(\d+)\.xml\.rels',n)
  if m:
    for t in re.findall(r'media/([^"]+)',z.read(n).decode()):slide_of[t]=int(m.group(1))
# id, source file, crop box (l,t,r,b) or None, group, dimension, Chinese alt, caption, source note, verdict
IM=[
 ('m56','image1.jpeg',None,'all','总览','中华民族：五十六个民族的人物组成的中国地图插画','中华民族（插画）','课件插图，出处未标注','as-is'),
 ('kor-dress','image2.jpeg',None,'朝鲜族','服饰','朝鲜族妇女穿着红、绿、蓝色传统服装手持花束跳舞','朝鲜族传统服装','出处未标注','as-is'),
 ('kor-elder','image3.png',(0,0,363,505),'朝鲜族','服饰','一位朝鲜族老人穿着白色长袍、戴黑色帽子站在木廊里','白衣','原图右下角有微信公众号水印，已裁掉；出处待确认','crop'),
 ('kor-ricecake','image4.png',None,'朝鲜族','饮食','一名男子在街边用木槌捶打石臼里的糯米团','捶打年糕（打糕）','出处未标注；街景似在韩国，只用于辨认“打糕”这一动作','as-is*'),
 ('kor-grain','image5.jpeg',None,'朝鲜族','节日','金属碗里的红豆杂粮饭，旁边的盘里有各种谷物','杂粮饭','出处未标注','as-is'),
 ('man-history','image6.jpeg',None,'满族','历史','三名清代八旗兵：一人骑马，两人持弓和长枪，背后是城楼','八旗兵（插画）','课件插图，出处未标注','as-is'),
 ('man-dress','image7.jpeg',None,'满族','服饰','一队满族女子穿着旗装、戴着大头饰在宫院里行走','旗装','出处未标注','as-is'),
 ('man-sweet','image8.jpeg',None,'满族','饮食','一块块金黄色的条状甜点，上面撒着黑芝麻','一种满族甜点','出处未标注','as-is'),
 ('man-sport','image9.jpeg',None,'满族','节日','两个男孩在抢高处的球，一人举着带网兜的球拍','珍珠球比赛','出处未标注','as-is'),
 ('mon-wrestle','image10.jpeg',None,'蒙古族','节日','草原上穿着彩色摔跤服的蒙古族摔跤手列队跑步','摔跤手','出处未标注','as-is'),
 ('mon-rider','image11.jpeg',(215,0,658,625),'蒙古族','服饰','一名蒙古族男子穿着棕红色长袍、戴帽子，骑在马上，手臂上站着一只猎鹰','蒙古袍','原图有大面积品牌标志和微博水印，已裁掉（马头被裁去一部分）；出处：Khuyag 官方微博，待确认','crop'),
 ('mon-meat','image12.jpeg',(22,22,478,342),'蒙古族','饮食','木盘里的大块手抓羊肉，旁边有几碟蘸料和一瓶酒','手抓羊肉','原图黑框和水印（fuxin.gov.cn）已裁掉；出处待确认','crop'),
 ('mon-nadam','image13.jpeg',None,'蒙古族','节日','草原上骑手们策马奔跑，周围站着穿传统服装的观众','那达慕大会上的赛马','出处未标注','as-is'),
 ('tib-potala','image14.jpeg',None,'藏族','历史','布达拉宫前的广场上，许多穿红色藏装的人在跳舞','布达拉宫前的舞蹈','出处未标注','as-is'),
 ('tib-hada','image15.png',None,'藏族','服饰','一男一女穿着藏族服装，双手托着长长的白色哈达','藏族服装和哈达','出处未标注','as-is'),
 ('tib-food','image16.jpeg',(0,0,401,470),'藏族','饮食','白盘里的一堆金黄色油炸点心，旁边有一碗红色蘸酱','藏族点心','原图右下角水印（中国藏族网）已裁掉；具体食品名称未知，只用于“描述”','crop'),
 ('tib-thangka','image17.png',None,'藏族','节日','山坡上展开一幅巨大的唐卡，人群聚集在周围','雪顿节展佛','出处未标注；画面是佛像唐卡，是否使用请你决定','as-is*'),
]
os.makedirs(OUT,exist_ok=True);man=[];tot=0
for iid,src,box,grp,dim,alt,cap,srcn,verdict in IM:
  im=Image.open(io.BytesIO(z.read('ppt/media/'+src))).convert('RGB')
  if box: im=im.crop(box)
  if im.width>800: im=im.resize((800,round(im.height*800/im.width)),Image.LANCZOS)
  for q in (80,74,68,62,56,50,44):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6)
    if b.tell()<100*1024:break
  open(os.path.join(OUT,iid+'.webp'),'wb').write(b.getvalue());tot+=b.tell()
  man.append({'id':iid,'file':'img/'+iid+'.webp','slide':slide_of[src],'src':src,'w':im.width,'h':im.height,'kb':round(b.tell()/1024,1),'q':q,'group':grp,'dim':dim,'alt':alt,'cap':cap,'note':srcn,'verdict':verdict,'orig_kb':round(len(z.read('ppt/media/'+src))/1024)})
json.dump(man,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'images.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
for m in man:print(m['id'],m['slide'],'%dx%d'%(m['w'],m['h']),m['kb'],'KB q',m['q'],'(orig',m['orig_kb'],'KB)')
print('total',round(tot/1024),'KB')
