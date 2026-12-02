from pathlib import Path
import json, math, sys
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageOps
P=Path(__file__).parent
dest=Path(sys.argv[1]); W,H=840,650
c=Canvas(str(dest/'Polylepis forest illustrated guide.pdf'),pagesize=(W,H))
c.setTitle('How a Polylepis forest is drawn');c.setAuthor('Taller del Páramo • Visual learning notes')
ink='#203D32';muted='#52665C';paper='#FAF9F3';line='#CCD4C9';rust='#AD5530';green='#315D43'
def rect(x,y,w,h,color):
 c.setFillColor(HexColor(color));c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def rule(x,y,x2,y2,color=line,width=.8,dash=None):
 c.saveState();c.setStrokeColor(HexColor(color));c.setLineWidth(width)
 if dash: c.setDash(dash)
 c.line(x,H-y,x2,H-y2);c.restoreState()
def label(x,y,s,size=10,font='Helvetica',color=ink):
 c.setFont(font,size);c.setFillColor(HexColor(color));c.drawString(x,H-y-size,s)
def para(x,y,w,s,size=12,leading=16,color=ink):
 p=Paragraph(s,ParagraphStyle('p',fontName='Helvetica',fontSize=size,leading=leading,textColor=HexColor(color)));pw,ph=p.wrap(w,H);p.drawOn(c,x,H-y-ph)
def img(name,x,y,w,h,fit='cover'):
 im=Image.open(P/(name+'.jpg'))
 if fit=='cover': im=ImageOps.fit(im,(round(w*2.2),round(h*2.2)))
 else:
  bg=Image.new('RGB',(round(w*2.2),round(h*2.2)),im.getpixel((0,0)));im.thumbnail(bg.size);bg.paste(im,((bg.width-im.width)//2,(bg.height-im.height)//2));im=bg
 c.drawImage(ImageReader(im),x,H-y-h,w,h)
def dot(x,y,r,color):
 c.setFillColor(HexColor(color));c.circle(x,H-y,r,fill=1,stroke=0)
def header(section,title,sub):
 rect(0,0,W,H,paper);label(32,20,'TALLER DEL PÁRAMO   /   POLYLEPIS FIELD WORKSHOP',9,'Helvetica-Bold',green);label(680,20,section,9,'Helvetica',muted)
 label(32,44,title,32,'Times-Bold');para(33,90,774,sub,12.2,16)
def foot(n,title,url):
 rule(32,615,808,615);label(32,625,title,10,'Helvetica-Bold',green);c.linkURL(url,(32,H-643,310,H-620),relative=0);label(730,625,f'FIELD NOTES   {n}/3',8,'Helvetica',muted);c.showPage()
url='http://127.0.0.1:8789/lab/'
opts='?stage=34&seed=405879763&habit=leaning&age=.83&exposure=.55&yaw=17'
header('TREE FORM','Follow the fork','Find the low fork in both screenshots. The seed, maturity, wind exposure and viewing angle are identical.')
img('structure',32,127,382,201,'contain');img('tree',426,127,382,201,'contain')
label(32,337,'Structure',16,'Times-Bold');label(426,337,'Finished tree',16,'Times-Bold')
para(32,360,374,'The generator grows each woody branch as a line of points. Each point has a radius. Joining rings at these points gives a bent, tapering limb.')
para(426,360,374,'Leafy shoots grow along the fine branches. Their clusters leave windows in the crown. You can still trace the same fork through those openings.')
img('bark',32,428,185,119);img('foliage',426,428,185,119)
para(229,431,177,'<b>Moss stays put.</b><br/>Its position is measured along and around the branch. Turning the camera shows another side of that surface.',11.5,15)
para(623,431,179,'<b>Leaves have two jobs.</b><br/>The workshop shows leaflets in close-up. During a forest walk, textured polygons stand in for whole sprays.',11.5,15)
para(32,570,774,'<b>Try it.</b> Switch between Structure and Tree without moving the camera. Then change only the seed and watch which forks move.',12,16)
foot(1,'Open this specimen in Structure view',url+'polylepis.html'+opts+'&view=structure')
header('DRAWING THE FOREST','Which trees get drawn?','The screenshot and overhead map show the same instant at the entrance of the 1,000-tree forest.')
img('1000',32,132,459,263)
data=json.loads((P/'1000.json').read_text()); trees=data['trees']; x0,y0=514,132;size=263;scale=size/68
def screen(x,z):return x0+size/2+x*scale,y0+size/2+z*scale
rect(x0,y0,size,size,'#EEF0E7')
# Render ground-plane footprint of camera's horizontal angle. Tree bounds can overlap its edge.
cx,cy=screen(data['x'],data['z']);side=math.tan(math.radians(data['cameraFov']/2))*data['cameraAspect'];half=min((cy-y0)*side,size/2)
top=cy-half/side
cg=c.beginPath();cg.moveTo(cx,H-cy);cg.lineTo(cx-half,H-top);cg.lineTo(cx+half,H-top);cg.close();c.setFillColor(HexColor('#DFE7D6'));c.drawPath(cg,fill=1,stroke=0)
for key,col,r in [('culled','#A6B1AA',1.35),('far','#437658',1.65),('near','#AD5530',2.1)]:
 for x,z,state in trees:
  if state==key:dot(*screen(x,z),r,col)
c.setLineWidth(1);c.setStrokeColor(HexColor('#1C3028'));c.setFillColor(HexColor('#FFFDF2'));cg=c.beginPath();cg.moveTo(cx,H-cy+6);cg.lineTo(cx-4,H-cy-5);cg.lineTo(cx+4,H-cy-5);cg.close();c.drawPath(cg,stroke=1,fill=1)
label(32,403,'Eye-level screenshot',12,'Helvetica-Bold');label(x0,403,'Overhead • triangle marks your position',11,'Helvetica-Bold')
para(32,430,459,'The forest starts with <b>12 different tree shapes</b>. Each placement stores a shape number, a position, a turn and a size. The GPU can draw many placements that share the same wood or foliage mesh together. That is <b>instancing</b>.',12.2,16.5)
for i,(kind,s,col) in enumerate([('near',' nearby, detailed','#AD5530'),('far',' farther away, simplified','#437658'),('culled',' outside the camera view','#A6B1AA')]):
 yy=430+i*23;dot(x0+5,yy+6,4,col);label(x0+17,yy,str(sum(t[2]==kind for t in trees))+s,12,'Helvetica',ink)
para(32,517,775,'<b>Why do some green dots sit just outside the viewing angle?</b> Each dot marks a trunk base. The renderer tests a sphere enclosing the whole tree. A crown can reach into view even when its trunk base is offscreen.',12,16)
para(32,568,775,'<b>Try it.</b> Walk away from a tree. Beyond roughly 10 m it uses simpler wood and fewer leaf sprays. On the way back it regains detail inside about 8 m. The two distances keep the branches from flickering between versions.',11.8,15)
foot(2,'Walk this 1,000-tree forest',url+'polylepis-forest.html?seed=405879763&count=1000')
header('WALKING PERFORMANCE','Where does the walk slow down?','These entrance screenshots have the same camera and plot size. Higher counts put more wood and foliage into view.')
img('1000',32,126,382,163);img('3750',426,126,382,163)
label(32,299,'1,000 planted',16,'Times-Bold');label(426,299,'3,750 planted',16,'Times-Bold')
label(32,324,'468 trees selected in this entrance view',11,'Helvetica',muted);label(426,324,'1,743 trees selected in this entrance view',11,'Helvetica',muted)
rule(32,353,808,353)
label(32,371,'Time between frames while walking',18,'Times-Bold')
para(32,401,340,'At <b>60 frames per second</b>, a new view arrives every <b>16.7 milliseconds</b>. On the denser walk, the typical gap grew to about 18 ms. Across two runs at 3,750 trees the average fell to <b>55–57 FPS</b>.',12,16)
label(414,374,'Trees',10,'Helvetica-Bold');label(477,374,'Typical frame interval • milliseconds',10,'Helvetica-Bold')
base=478;factor=12.8
for i,(n,lo,hi) in enumerate([('1,000',16.7,16.7),('3,500',16.7,16.7),('3,750',17.2,18.3),('4,000',18.5,18.8)]):
 yy=398+24*i; label(416,yy-3,n,11,'Helvetica');rect(base,yy,lo*factor,8,green if i<2 else rust)
 if hi>lo:rect(base+lo*factor,yy,(hi-lo)*factor,8,'#D79F7E')
 label(base+hi*factor+6,yy-4,str(lo) if hi==lo else f'{lo}–{hi}',10)
rule(base+16.7*factor,393,base+16.7*factor,487,'#223E33',.8,[2,2])
para(32,505,776,'<b>What the test establishes.</b> For this seed on an Apple M1 in Chrome at 1280 × 702 pixels, 3,750 was the first repeated slowdown on the off-trail walk. The short entrance walk and the deeper walk produced different rates. Obstacles can change your route as density increases.',12,16)
para(32,570,776,'<b>Try it.</b> Choose 1,000 trees, hold W and turn into the canopy. Reset your position and repeat at 3,750. Read the FPS counter while you are moving.',12,16)
foot(3,'Try the 3,750-tree setting',url+'polylepis-forest.html?seed=405879763&count=3750')
c.save()
