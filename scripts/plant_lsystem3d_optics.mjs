// Optional observation surfaces for the original botanical walk. The
// production word, turtle frames, organ positions and phenology all come
// from the approved model. Only named surfaces at those frames change.
import { Mesh, hex, mix, patch, orient, random, local } from './plant_lsystem3d.mjs';
import { avoidFlowers } from './plant_lsystem3d_clearance.mjs';
import { PLANT_MODELS } from './plant_lsystem3d_plants.mjs';

import {tau,buff,ivory,amber,olive,straw,tint,arch,along,aim,polar,arc,shell,whorl,dart,kernel,pollen,blade} from './plant_lsystem3d_petals.mjs';
import {corollas} from './plant_lsystem3d_corollas.mjs';
const {sin,cos,PI}=Math;

function eryngium({o,c,roll}){
  return {
    leaf(mesh,f,[size],draws){
      const len=o.leafLength*size*(.85+.25*draws[0]);
      const line=arc(len,-.25,18);
      const cant=(size-.7)*.39;
      const bronze=mix(c.leaf,hex('#477439'),.47);
      patch(mesh,f,6,18,(s,t)=>{
        const u=s*2-1,tooth=Math.round(t*18)%2;
        const w=len*(.012+.192*arch(t)**.59)*(.84+.42*t);
        const [h,d]=line(t);
        const rim=Math.abs(u)===1;
        const p=[w*u*(1+.245*tooth*Math.abs(u)**5),h+.00149*u*u*tooth,
          d+w*(.24*u*u+.16*(1-Math.abs(u))+cant*u*t)];
        const vein=u===0?.22:rim&&tooth?.36:.045*u;
        return {p,c:tint(bronze,vein-.14*(1-t))};
      });
    },
    head(mesh,f,_,draws){
      for(let k=0;k<o.bracts;k++){
        const b=aim(f,k*360/o.bracts,79+9*(roll()-.5));
        const twist=roll()-.5,len=.012*(.85+.25*draws[k]);
        patch(mesh,b,6,13,(s,t)=>{
          const u=s*2-1,tooth=t<.88&&Math.round(13*t)%2?1:0,tip=Math.abs(u)**5;
          const w=.00214*(.018+arch(t)**.74);
          const p=[w*u*(1+.21*tooth*tip),t*len+.00048*tip*tooth,
            -.00117*arch(t)+w*(.31*u*u+twist*u*t)];
          return {p,c:tint(mix(olive,c.bract,.16+.84*t),u===0?.25:tooth&&tip?.115:-.056)};
        });
      }
      shell(mesh,f,[[-.001,.001,olive],[0,.0052,c.head],[.002,.0046,c.head],[.004,.003,c.head],[.005,.0001,c.head]],14);
      // Individual blue-grey florets over a single rounded receptacle.
      for(let j=0;j<66;j++){
        const tilt=84*Math.sqrt((j+.5)/66);
        const b=along(aim(f,j*137.51+4*roll(),tilt),.00396);
        const size=.0013+.00061*roll();
        const mouth=along(b,size);
        const dye=mix(hex('#6e7197'),hex('#a9adce'),roll());
        const pearl=mix(dye,ivory,.62),phase=cos(j*9.8)*.5;
        // A fluted cup gives five initially continuous segments. Curl
        // the distal edges inwards and alternate the smaller filaments.
        whorl(mesh,b,[5,10,15,20,20],(row,u)=>{
          const a=u*tau+phase+.042*row,lobe=arch((5*u)%1)**1.35;
          const h=[0,.82*size,size,size+.00012+.00036*lobe,size+.000088+.00061*lobe][row];
          const r=[.00076,.00053,.00066,.00059+.00038*lobe,.00051+.00027*lobe][row];
          const shade=[c.head,dye,tint(dye,.12),dye,pearl][row];
          return {p:[r*cos(a),h,r*sin(a)],c:tint(shade,.14*lobe-.074)};
        });
        shell(mesh,mouth,[[-.00023,.00062,c.head],[.00004,.00044,dye],[.00015,.00002,pearl]],7);
        const len=.00052+.00052*roll();
        for(const dir of [0,180]){
          const style=aim(mouth,dir+phase*180,18);
          dart(mesh,style,len,.000088,dye,buff,3);
          kernel(mesh,along(style,len),.00019,.000093,buff,ivory,3);
        }
        for(let k=0;k<5;k++){
          const angle=k*72+phase*180/PI;
          const offset=polar(mouth,angle,.0004,.00001);
          dart(mesh,aim(offset,0,18),len*.76,.000064,dye,pearl,3);
        }
      }
    }
  };
}

function gentian({o,c,roll}){
  return {
    leaf(mesh,f,[size],draws){
      const len=.014*size*(.85+.25*draws[0]);
      blade(mesh,f,len,len*.195,tint(c.leaf,-.23),c.leaf,{cup:.34,bend:.0013,twist:roll()-.5,rows:6});
    },
    flower(mesh,f){
      const turn=8*(roll()-.5);
      for(let k=0;k<5;k++){
        const sepal=polar(f,k*72+turn,.00108,0);
        blade(mesh,aim(sepal,0,24),.0061,.00127,olive,c.leaf,{rows:5,cols:2,bend:-.00024});
      }
      shell(mesh,f,[[0,.0011,olive],[.0016,.0017,mix(olive,c.throat,.52)],[.004,.0021,c.throat],
        [.006,.0035,tint(c.flower,.31)],[.0058,.0032,c.throat],[.0034,.0014,tint(c.throat,-.36)]],20,.044);
      shell(mesh,f,[[.0033,.00146,tint(c.throat,-.4)],[.00402,.00189,tint(c.throat,-.22)],
        [.00462,.00169,c.throat],[.00493,.00052,mix(c.throat,olive,.32)]],22,.06);
      for(let k=0;k<5;k++){
        const out=aim(f,k*72+turn+36,0);
        // Keep the distal tip on the canonical corolla while starting
        // each lobe at the bell wall instead of the central floral axis.
        const theta=(o.open-4+4*(roll()-.5))*PI/180;
        const shade=tint(c.flower,.1*roll());
        patch(mesh,out,16,16,(s,t)=>{
          const u=s*2-1,w=.00201*(1-t)+.00348*arch(t)**.64;
          const tone=mix(c.throat,shade,Math.min(1,1.55*t));
          const vein=.29*arch(t)**.54*Math.max(0,cos(12*u+.67*sin(4*t+u*k)))**3;
          const pigment=mix(tone,hex('#614a8c'),vein+.16*(1-t));
          const h=.00578+.011*t*cos(theta)-.00074*arch(t)+w*u*u*.19;
          const r=.00282*(1-t)+.011*t*sin(theta)-.19*w*u*u;
          return {p:[w*u,h,-r],c:tint(pigment,.084*u*u+.09*t)};
        });
        const stamen=polar(f,k*72+turn,.00153,.00453);
        const len=.00393+.00023*cos(k*4.85+turn);
        shell(mesh,stamen,[[0,.00023,straw],[.43*len,.00016,buff,-.00019],
          [.74*len,.00013,ivory,-.00014],[len,.00012,buff]],8);
        const face=aim(along(stamen,len),k*136+turn,19+5*sin(k));
        pollen(mesh,face,.00128,.00043,amber);
      }
      const green=mix(c.throat,olive,.55);
      shell(mesh,f,[[.003,.00021,c.throat],[.004,.00074,green],[.006,.00091,green],
        [.0073,.00067,c.throat],[.008,.00026,buff],[.00973,.00023,ivory]],14,.057);
      for(const a of [0,180]){
        const stigma=aim(along(f,.00941),a,43);
        shell(mesh,stigma,[[0,.00018,buff],[.00049,.00041,ivory],[.00079,.00038,ivory,.00006],
          [.00094,.00028,buff,.00014],[.001,.00001,ivory,.00021]],12,.06);
      }
    }
  };
}

function orthrosanthus({o,c,roll}){
  return {
    leaf(mesh,f,_,draws){
      const len=o.leafLength*(.4+.6*draws[0]),bend=-.2-.9*draws[1];
      const line=arc(len,bend,14);
      patch(mesh,f,6,14,(s,t)=>{
        const u=2*s-1,w=.0045*(1-t**3)+.0003;
        const [h,depth]=line(t);
        return {p:[w*u,h,depth+.36*w*u*u],c:tint(t>.94?c.spathe:c.leaf,-.19+.24*t+.085*cos(3*PI*u))};
      });
    },
    spathe(mesh,f){
      patch(mesh,f,4,6,(s,t)=>{
        const u=2*s-1,w=.004*(1-t)+.0004;
        return {p:[w*u,.035*t,-.0021*t*t+.67*w*(1-u*u)],c:tint(mix(c.leaf,c.spathe,t),u===0?.18:.02)};
      });
    },
    bud(mesh,f){
      const bud=aim(f,0,8);
      shell(mesh,bud,[[0,.00068,olive],[.004,.00232,c.spathe],[.009,.00288,c.bud],
        [.013,.0021,c.bud],[.016,.00007,c.flower]],9,.066);
    },
    flower(mesh,f){
      const throat=hex('#dedffa');
      for(let k=0;k<6;k++){
        const out=aim(f,k*60+(k%2)*6,68+5*roll());
        const shade=k%2?c.flower:mix(c.flower,c.bud,.19);
        patch(mesh,out,12,14,(s,t)=>{
          const u=2*s-1,w=.0057*arch(t)**.61*(.74+.46*t)+.00019;
          const depth=.00144*t*t+arch(t)*(.00052-.00125*u*u+.00022*sin(7*t+u*4));
          return {p:[w*u,.016*t,depth],c:tint(mix(throat,shade,Math.min(1,t*2.7)),.077*u*u+.11*cos(12*u)*arch(t))};
        });
      }
      kernel(mesh,along(f,.00038),.002,.00128,olive,ivory);
      for(let k=0;k<3;k++){
        const b=aim(f,k*120+30,19);
        dart(mesh,b,.0047,.00037,buff,ivory);
        pollen(mesh,along(b,.00564),.0028,.00069,c.stamen,false);
      }
    }
  };
}

// Genus-level reed orchid. Face stays on the original ovary. A dorsal
// sepal and pair of lateral sepals alternate with the smaller petals;
// the three-lobed labellum is continuous with the foot of the column.
function epidendrum({c,roll}){
  return {
    leaf(mesh,f,[size],draws){
      const len=.06*size*(.8+.3*draws[0]),line=arc(len,-.5,9),twist=.42*(roll()-.5);
      patch(mesh,f,6,9,(s,t)=>{
        const u=2*s-1,[h,d]=line(t),w=len*(.006+.16*arch(t)**.58);
        return {p:[w*u,h,d+w*(.33*(1-u*u)+twist*t*u)],c:tint(c.leaf,-.18+.19*t+(u===0?.14:.05*u))};
      });
    },
    bud(mesh,f){
      shell(mesh,f,[[0,.00052,c.stem],[.001,.00145,mix(c.flower,c.stem,.46)],
        [.00265,.00202,c.flower],[.00406,.00194,c.flower],[.00539,.00163,c.flower],
        [.00649,.00113,tint(c.flower,.21)],[.007,.00012,c.lip]],15,.069);
    },
    flower(mesh,f){
      const face=orient(f,[['&',60],['$']]);
      const pink=mix(c.flower,hex('#e53a72'),.35*roll()),wine=hex('#87295d');
      for(const angle of [60,180,300,122,238]){
        const petal=angle===122||angle===238;
        const a=angle+4*(roll()-.5);
        blade(mesh,aim(face,a,85+10*(roll()-.5)),petal?.0081:.009,petal?.00158:.00225,
          mix(pink,wine,.51),tint(pink,.29),{rows:9,cols:6,bend:petal?.00093:-.00091,cup:.39,twist:roll()-.5,vein:-.26});
      }
      shell(mesh,face,[[0,.0013,wine],[.001,.00086,mix(wine,c.lip,.5)],
        [.0021,.00079,c.lip],[.00281,.00089,ivory],[.00312,.00046,buff],[.00314,.00011,amber]],11);
      const lip=along(face,.0019);
      for(const angle of [-37,0,37]){
        const len=angle?.0059:.0078;
        patch(mesh,aim(lip,angle,64+7*roll()),8,11,(s,t)=>{
          const u=2*s-1;
          const w=.00015+.00235*arch(t)**.56+.00043*(.48+.52*cos(30*t+angle*.6))*arch(t);
          const pigment=mix(c.lip,pink,Math.min(1,1.65*t+.22*Math.abs(u)));
          const ridge=Math.max(0,cos(11*u))*Math.max(0,1-1.31*t);
          const tinting=mix(pigment,wine,.53*Math.max(0,sin(13*u+3*t))*t);
          return {p:[w*u,len*t+.00028*u*u,-.001*t*t+.37*w*u*u+.00038*ridge+.00013*sin(11*u+15*t)],
            c:tint(tinting,.33*ridge+(u===0&&t>.56?-.21:.055))};
        });
      }
      for(const a of [-39,39])kernel(mesh,polar(face,a,.00068,.003),.00107,.00043,buff,amber,7);
    }
  };
}

function pedicularis({o,c,roll}){
  const scarlet=hex('#bc3d4b');
  return {
    leaf(mesh,f,[height],draws){
      const len=.03*(1-.4*height)*(.85+.25*draws[0]);
      const leaf=mix(c.leaf,c.stem,height*.55), line=arc(len,-.4,10);
      patch(mesh,f,4,10,(s,t)=>{
        const [h,d]=line(t),u=s*2-1,w=.00021+.00144*(1-t);
        return {p:[w*u,h,d+.23*w*u*u],c:tint(leaf,u===0?.18:-.04)};
      });
      if(height<.3)return;
      for(let k=1;k<5;k++)for(const side of [-1,1]){
        const [h,d]=line(k/5);
        const b=orient(f,[['f',h],['^',90],['f',d],['&',90],['+',side*(52+7*roll())]]);
        blade(mesh,b,len*.3*(1-k/6),.00089,leaf,tint(leaf,.12),{rows:3,cols:2,bend:.00044});
      }
    },
    flower(mesh,f,[height]){
      const flower=orient(f,[['^',25]]),bright=mix(c.bract,scarlet,.42+.36*roll());
      const phase=sin(4.7*height+f.pos[1]*380);
      const rose=mix(c.flower,hex('#ff7a9f'),.32);
      patch(mesh,f,8,12,(s,t)=>{
        const u=s*2-1,w=.00348*arch(t)**.68+.00021;
        const edge=.00022*sin(13*t+phase)*u*u;
        const texture=.13*Math.max(0,cos(11*u-2*t))+.09*sin(t*5)*u*u;
        const mid=mix(c.flower,bright,.26+.74*t);
        return {p:[u*w+.00037*t*phase,.0094*t,.00131*arch(t)+w*(.42*u*u+.32*t*phase*u)+edge],
          c:tint(mid,u===0?.19:texture-.071)};
      });
      if(height>.8){
        shell(mesh,flower,[[0,.00079,c.leaf],[.0018,.00143,c.flower],[.0034,.00169,c.flower],
          [.00486,.00157,bright],[.00604,.00115,bright,.00024],[.00676,.00069,rose,.00053],
          [.00703,.00007,c.bract,.00079]],16,.06);
        return;
      }
      const curve=o.curve*(.43+roll()*.22),len=.0107,radius=len/curve;
      patch(mesh,flower,16,12,(u,t)=>{
        const a=t*curve,r=(.0012+.00069*arch(t)**2+.00038*t)*(1+.06*cos(5*tau*u+.51*t));
        const d=sin(u*tau)*r,ca=cos(a),sa=sin(a);
        return {p:[cos(u*tau)*r,(radius-d)*sa,radius*(1-ca)+ca*d],
          c:tint(mix(c.flower,bright,t),.09*sin(u*tau)+.075*cos(5*u*tau+.87*t))};
      });
      const mouth=orient(flower,[['f',radius*sin(curve)],['^',90],['f',radius*(1-cos(curve))],['&',90-curve*180/PI]]);
      // Upper hood hooks forward over a much shorter, paler three-part lip.
      patch(mesh,mouth,12,12,(u,t)=>{
        const a=(u-.5)*PI*(1+.27*arch(t)),r=.00164*(1-.92*t**1.65);
        const lip=1-arch(u);
        return {p:[sin(a)*r,t*.00382+.00014*lip,cos(a)*r-.00163*t*t-.00052*t**4],
          c:tint(mix(bright,rose,t),.18*arch(u)-.12*lip)};
      });
      for(const a of [-46,0,46]){
        const lip=aim(mouth,a,62+6*phase);
        patch(mesh,lip,6,7,(s,t)=>{
          const u=2*s-1,w=.00055*(1-t)+.00097*arch(t)**.55;
          const pigment=mix(rose,buff,.16+.44*t+.074*cos(u*12));
          return {p:[u*w,(a?.00235:.003)*t+.00011*u*u,-.00061*arch(t)+.00043*t*t+.31*w*u*u],
            c:tint(pigment,u===0?-.09:.13*u*u)};
        });
      }
      shell(mesh,mouth,[[0,.00013,c.stem],[.0018,.00012,buff,.00019],[.00271,.00011,buff,-.00006],
        [.00343,.0001,buff,-.00069],[.00381,.00009,buff,-.00109],[.00404,.000084,buff,-.00164]],7);
      kernel(mesh,polar(mouth,0,.00164,.00404),.00041,.00023,amber,buff);
    }
  };
}

function gaultheria({c,roll}){
  const wine=hex('#79403b');
  return {
    leaf(mesh,f,[size],draws){
      const len=.022*size*(.8+.3*draws[0]),line=arc(len,-.3,11);
      const twist=.34*(roll()-.5),bronze=roll()>.79;
      patch(mesh,f,4,11,(s,t)=>{
        const [h,d]=line(t),u=2*s-1;
        const tooth=Math.round(t*11)%2, w=.00018+len*.29*arch(t)**.64*(.96+.08*tooth);
        const leaf=mix(c.leaf,wine,bronze?t*t*.65:.025);
        return {p:[w*u,h+tooth*.00036*u*u,d+w*(.29*(1-u*u)+twist*t*u)],
          c:tint(leaf,u===0?.16:Math.abs(u)===1?-.17:.036*u)};
      });
    },
    urn(mesh,f){
      const pink=mix(c.flower,c.fruit,roll()*.71),pale=mix(c.fruit,ivory,.74);
      const lilac=hex('#a95c82');
      whorl(mesh,f,[8,12,18,20,20,20,20,20,20,25,30],(row,u)=>{
        const angle=tau*u,fold=Math.cos(5*angle+.18);
        const w=[.00033,.00184,.00253,.00294,.00316,.00308,
          .00276,.00211,.00147,.00119,.00023][row];
        const lobe=arch((5*u)%1)**1.33;
        const r=(row<=8?w:row===9?.00135+.00039*lobe:.00126+.00112*lobe)*(1+fold*.041);
        const h=[0,.00067,.00142,.00232,.00361,.00457,.00538,.00592,.00639,
          .00651+.00061*lobe,.00668+.00057*lobe][row];
        const dye=mix(pink,pale,Math.max(0,(row-4)/4));
        const vein=.18*Math.max(0,fold)**3+.11*Math.cos(angle*4);
        const stain=row<2?mix(olive,pink,.58):row<9?mix(dye,lilac,vein):mix(pale,ivory,lobe);
        return {p:[r*cos(angle),h,r*sin(angle)],c:tint(stain,.052*cos(2*angle))};
      });
      shell(mesh,f,[[.00634,.00142,pale],[.00614,.00131,c.flower],
        [.0052,.00113,wine],[.00499,.00009,wine]],13);
      dart(mesh,along(f,.0046),.0024,.00021,olive,buff);
      kernel(mesh,along(f,.007),.00043,.00026,buff,amber,4);
    },
    fruit(mesh,f){
      const phase=roll()*6,skin=mix(c.fruit,ivory,.28+.16*cos(phase));
      const rose=hex('#b34d6a');
      whorl(mesh,f,[6,12,15,19,20,20,20,20,20,15,10,5],(row,u,i)=>{
        const a=tau*u+.024*row,lobe=.5+.5*cos(5*a);
        const r=[.00031,.00196,.00292,.00351,.00385,.00396,.00382,
          .00344,.00286,.00197,.00121,.00003][row]*(1+.027*lobe);
        const h=[0,.00054,.00134,.00214,.00301,.00394,.00498,
          .00603,.00676,.00737,.00706,.00678][row]+.00024*lobe*(row/11)**2;
        const fleck=sin(i*37+row*17+phase)**18;
        const shade=mix(skin,rose,.069+.31*fleck+.21*lobe*(row/11)**3);
        const colour=row<10?tint(shade,.098*sin(a+phase)+.078*sin(row*.48)):wine;
        return {p:[r*cos(a),h,r*sin(a)],c:colour};
      });
      for(let k=0;k<5;k++){
        const crown=polar(f,k*72,.00191,.00725);
        blade(mesh,aim(crown,0,-45+8*cos(k*2+phase)),.00153,.00067,c.flower,wine,
          {bend:.00037,cup:.59,twist:.27*cos(k),rows:4,cols:3});
      }
    }
  };
}

function chuquiraga({o,c,roll}){
  const rust=hex('#b4491c'),pollen=hex('#ffce49');
  const leafRoll=random(o.seed+279413);
  return {
    leaf(mesh,f,[height],draws){
      const len=.011+.003*draws[0],old=height<.2;
      const bladeColor=old?mix(c.stem,c.bud,.44):mix(c.leaf,hex('#7d923b'),leafRoll()*.41+.17*height);
      const tip=old?c.bud:mix(bladeColor,straw,.66);
      const bend=(-.16+.21*(leafRoll()-.5))*len;
      const curl=leafRoll()-.5;
      patch(mesh,f,2,3,(s,t)=>{
        const u=2*s-1,w=len*(.021+.308*arch(t)**.64*(1-.36*t));
        const keel=w*(.34*(1-u*u)+.29*u*curl);
        const pigment=t===1?tip:tint(bladeColor,(u===0?.17:-.08)+.11*t-.08);
        return {p:[w*u+bend*curl*t*t,t*len,keel+bend*t*t*.72],c:pigment};
      });
    },
    head(mesh,f,[stage]){
      const open=stage>=2,len=open?.048:.036,r=open?.014:.011;
      const base=open?rust:c.bud,tip=open?hex('#ffad32'):c.head;
      const form=t=>r*(.18+.74*arch(t*(open?.91:1.07))**.63);
      shell(mesh,f,[[0,.00186,c.bud],[.2*len,form(.2),base],[.49*len,form(.49),base],
        [.74*len,form(.74),c.head],[.86*len,.003,c.head],[.9*len,.00012,tip]],9);
      for(let n=0;n<36;n++){
        const t=n/36,h=t*.8;
        const root=polar(f,n*137.51,form(h)*.92,h*len);
        const pitch=39-52*h+roll()*7-(open?0:8+24*h);
        const bract=aim(root,0,pitch);
        const L=(.012+.005*t)*(.95+.1*roll()),shade=tint(tip,.08*roll());
        patch(mesh,bract,2,6,(s,v)=>{
          const u=2*s-1,w=L*(.339*arch(.31+.69*v)**.84+.008);
          const fold=w*(.47+.13*sin(n*.47+v))*(1-u*u);
          const dye=mix(mix(base,rust,.63),shade,Math.min(1,.26*t+.96*v));
          return {p:[u*w+.00069*arch(v)*cos(n),v*L,.00189*arch(v)-fold+.00084*u*v*sin(n*3.74)],
            c:tint(dye,u===0?.16+.13*v:-.17+.22*v*v)};
        });
      }
      if(!open)return;
      const count=stage===2?22:36,top=along(f,len*.75);
      for(let k=0;k<count;k++){
        const r=Math.sqrt(k/count),s=stage===2?.76:1;
        const centre=polar(top,k*137.51,.0071*r*s,0);
        const floret=aim(centre,0,s*16*r),L=.0138+.002*roll();
        const phase=k*2.4;
        const bloom=mix(c.floret,hex('#ffbf23'),.43+.38*sin(phase));
        whorl(mesh,floret,[4,5,10,15],(row,u)=>{
          const a=tau*u+phase;
          const exposed=arch((5*u+.08)%1)**3;
          const len=[0,L-.0021,L-.00056,L+.00427*exposed][row];
          const w=[.00126,.00084,.00112,.00097+.00086*exposed][row];
          const pigment=[rust,c.head,bloom,mix(bloom,pollen,exposed)][row];
          return {p:[w*cos(a),len,w*sin(a)],c:tint(pigment,.12*sin(3*a)-.086+.19*exposed)};
        });
        const end=along(floret,L-.001);
        const style=aim(end,k*97,4+2.8*sin(k*5));
        const height=.0092+.0027*roll(),bend=.00064*cos(3*phase);
        const ochre=hex('#bc5423');
        shell(mesh,style,[[0,.00042,ochre],[.0022,.00053,amber,-bend*.13],
          [.0048,.00037,c.style,bend*.64],[height*.83,.00022,pollen,bend]],4);
        const fork={...style,pos:local(style,0,.83*height,bend)};
        for(const a of [0,180]){
          const prong=aim(fork,a+k*27,16+9*sin(k*4));
          shell(mesh,prong,[[0,.00022,pollen],[.00138,.00019,amber],[.002,.000041,buff,.00026]],3);
        }
      }
    }
  };
}

const models={...corollas,gaultheria,chuquiraga,epidendrum,pedicularis,eryngium,cerastioides:gentian,orthrosanthus};

// The turtle emits structural internodes between its named tissues. Keep
// their exact positions, ring counts and joins, colouring along the same
// generatrices as the parent stem. Tips transition to fresher wood.
function stemPigment(mesh,begin,end,young){
  for(let i=begin;i<end;){
    const first=mesh.idx[i],sides=mesh.idx[i+2]-first-1;
    if(sides<3||i+6*sides>end)throw Error('Expected an internode between two named organs');
    const y=mesh.pos[3*first+1],h=mesh.pos[3*(first+sides)+1];
    const shift=young?Math.min(.68,.12+Math.max(0,3.15*y)):.069;
    for(let side=0;side<sides;side++)for(const end of [0,1]){
      const j=3*(first+end*sides+side);
      const pigment=mesh.col.slice(j,j+3);
      const green=mix(pigment,hex('#829349'),shift);
      const rib=.063*cos(tau*side/sides-1.42)+.034*sin(8.87*side+12*y);
      const colour=tint(green,rib+(end?.046+.02*sin(47*h):-.063));
      for(let k=0;k<3;k++)mesh.col[j+k]=colour[k];
    }
    i+=6*sides;
  }
}

// The optional observer receives index ranges for one organ at a time.
// Bounds and collision reviews can inspect attached tissue independently.
export function growPlantDetailV1(model,options={},observe){
  if(!Object.hasOwn(models,model))throw new RangeError('No optical treatment for '+model);
  const organs=[],surfacesAt=[];
  const striate=['epidendrum','orthrosanthus'].includes(model);
  // 1 broad blade, 2 parallel, 3 glandular, 4 segment, 5 closed tube.
  const bladeClass=model==='pinguicula'?3:striate?2:1;
  let startOfStem=0;
  const result=PLANT_MODELS[model](options,(surfaces,o,c)=>{
    const roll=random(o.seed+41893);
    const replacements=models[model]({o,c,roll});
    for(const name of Object.keys(replacements)){
      if(!surfaces[name])throw new RangeError('Missing original surface '+model+'/'+name);
    }
    for(const [name,original] of Object.entries(surfaces)){
      const paint=replacements[name];
      surfaces[name]=(mesh,frame,parameters,rng)=>{
        const start=mesh.idx.length;
        stemPigment(mesh,startOfStem,start,model==='valeriana');
        if(!paint){
          original(mesh,frame,parameters,rng);
          startOfStem=mesh.idx.length;
          observe?.(name,frame,parameters,start,mesh.idx.length);
          return;
        }
        // Consume exactly the draws of the approved surface. Geometry here is
        // built offline and the throwaway patch never enters the exported GLB.
        const inputs=[];
        original(new Mesh(),frame,parameters,()=>{
          const sample=rng();inputs.push(sample);return sample;
        });
        const kind=['leaf','leaflet','spathe','blade','fascicle'].includes(name)?bladeClass:4;
        mesh.onPatch=(start,w,h)=>{
          // The butterwort throat is a single sheet wrapped on itself.
          const tube=model==='pinguicula'&&w>80;
          if(w>=3&&h>=3)surfacesAt.push([start,w,h,tube?5:kind]);
        };
        mesh.onWhorl=(start,counts)=>{
          if(kind===4&&name!=='fruit'&&Math.max(...counts)>=12)surfacesAt.push([start,0,counts,5]);
        };
        paint(mesh,frame,parameters,inputs);
        delete mesh.onPatch;delete mesh.onWhorl;
        startOfStem=mesh.idx.length;
        organs.push({name,frame,start,end:mesh.idx.length});
        observe?.(name,frame,parameters,start,mesh.idx.length);
      };
    }
  });
  if(['gaultheria','orthrosanthus','brachyotum'].includes(model))avoidFlowers(result,organs);
  result.surfacesAt=surfacesAt;
  return result;
}
