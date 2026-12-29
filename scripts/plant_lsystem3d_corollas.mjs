// Original walk forms. The grammar supplies the shoot positions, stages,
// leaf measurements and all seeded choices. Each painter operates locally.
import {hex,mix,patch,orient,local} from './plant_lsystem3d.mjs';
import {tau,buff,ivory,amber,olive,straw,tint,arch,along,aim,polar,arc,shell,whorl,dart,kernel,blade} from './plant_lsystem3d_petals.mjs';
const {sin,cos,PI}=Math;

// Pinguicula calyptrata. The reddish rolled edge is continuous with the
// pale trapping surface. Highlighted mucilage drops sit on its vertices.
function pinguicula({o,c,roll}){
  return {
    leaf(mesh,f,[size],draws){
      const len=o.leafLength*size*(.9+.15*draws[0]);
      const line=arc(len,.25,13),twist=roll()-.5;
      const centre=mix(c.centre,hex('#a2b564'),.23+.4*roll());
      const rim=mix(c.leaf,hex('#a85749'),roll()*.63);
      const position=(u,t)=>{
        const [h,d]=line(t),w=.00018+len*.3*arch(t)**.691;
        const lift=o.curl*w*(Math.abs(u)**3.4-.79)+twist*t*w*u*.29;
        return [u*w*(1-.096*Math.abs(u)**6),h,d+lift];
      };
      patch(mesh,f,10,13,(s,t)=>{
        const u=2*s-1;
        const stain=Math.min(1,.07+.27*t+.88*Math.abs(u)**2.34);
        const pigment=mix(centre,rim,stain);
        return {p:position(u,t),c:tint(pigment,.04*cos(t*38+u*9)+.071*cos(13*u))};
      });
      const start=Math.floor(roll()*99);
      for(let i=0;i<24;i++){
        const cell=(start+37*i)%99;
        const u=(cell%9-4)/5,t=(1+Math.floor(cell/9))/13;
        const at={...f,pos:local(f,...position(u,t))};
        const r=.000105+.00015*roll();
        const bead=orient(at,[['^',90]]);
        shell(mesh,bead,[[0,r*.65,centre],[r*.74,r,straw],[r*1.31,r*.18,ivory]],4);
      }
    },
    bud(mesh,f){
      const shade=mix(c.flower,hex('#4a345d'),.55);
      for(let k=0;k<5;k++){
        const a=k*tau/5;
        patch(mesh,f,7,13,(s,t)=>{
          const theta=a+(s-.5)*1.38+.61*t;
          const r=(.00049*(1-t)+.00202*arch(t)**.58)*(.97+.084*s);
          const colour=mix(shade,c.flower,t);
          return {p:[cos(theta)*r,.007*t+.00013*t*arch(s),sin(theta)*r],c:tint(colour,.18*s*t)};
        });
        const sepal=aim(f,72*k,29);
        blade(mesh,sepal,.00499,.00129,c.scape,olive,{bend:-.00111,cup:.42,rows:7});
      }
    },
    flower(mesh,f){
      const face=orient(f,[['&',75],['$']]);
      const violet=hex('#6553ac'),ink=hex('#462975'),blue=hex('#7a65c7');
      const rust=hex('#71453f'),gold=hex('#efba2a');
      // Distal chamber flaring from the angled, rounded nectar spur.
      // Roll inward over the rim and shade the narrowing throat. The
      // scape ends inside the calyx and cannot show through the opening.
      const spur=orient(face,[['|'],['&',20]]);
      shell(mesh,spur,[[0,.00124,ink],[.0017,.00111,violet],[.003,.00084,blue],
        [.0049,.00069,c.flower,.00026],[.00556,.00073,c.flower,.00033],
        [.00596,.00055,c.throat,.0004],[.00612,.00003,c.throat,.00042]],16,.023);
      for(let k=0;k<5;k++){
        const sepal=polar(face,k*72,.00069,-.00075);
        blade(mesh,aim(sepal,0,28),.0036,.00095,rust,mix(rust,olive,.37),{rows:8,bend:-.00026});
      }
      const rings=[
        [-.0009,.00097,rust],[.00032,.00138,blue],[.00095,.00165,c.flower],
        [.00177,.0021,c.throat],[.00245,.00248,c.throat],[.00254,.00221,ivory],
        [.00211,.00193,c.throat],[.00174,.00169,c.throat],[.00129,.00145,blue],
        [.00092,.00121,violet],[.00078,.00086,ink],[.0007,.00029,tint(ink,-.39)],
        [.00068,.00001,tint(ink,-.61)]];
      patch(mesh,face,84,rings.length-1,(u,t)=>{
        const [h,w,col]=rings[Math.round(t*(rings.length-1))];
        const a=u*tau,crease=Math.cos(10*a+.8*t),r=w*(1+.016*crease);
        const lines=Math.max(0,crease)**2*Math.sin(t*PI)**2;
        return {p:[r*cos(a),h,r*sin(a)],c:mix(col,ink,.47*lines)};
      });
      for(let k=0;k<5;k++){
        const angle=[-144,144,-72,0,72][k],phase=2.78*k;
        const L=k<2?.00864:k===3?.009:.0084;
        const spread=k<2?83:75;
        const pitch=spread+6*(roll()-.5);
        const out=aim(face,angle,0);
        patch(mesh,out,28,29,(s,t)=>{
          const u=s*2-1,v=Math.abs(u);
          const w=.00167*(1-t)**2.4+L*(k<2?.37:.364)*arch(t)**.53;
          const ripple=cos(16*u+phase+3*t)*.000079*v*v;
          const vein=Math.max(0,cos(17*u+1.78*t+.54*sin(9*u+phase)))*(.37-.34*t);
          const tone=mix(ivory,mix(blue,c.flower,.37+.16*sin(phase)),Math.min(1,1.35*t**.82));
          const lift=.00061*arch(t)-.0011*t*t+w*(.19*u*u+.17*u*cos(phase));
          const hem=.00014*sin(17*t+phase)*v**4;
          // Five sectors form the first rim together, then subdivide into
          // lobes as their width becomes less than the chord of the sector.
          const run=(L-.00182)*t+.00023*arch(t)*sin(phase);
          const d=(lift+ripple+hem+.000084*vein)*Math.min(1,t*6);
          const free=Math.min(1,Math.max(0,(t-.29)/.38));
          const parted=free*free*(3-2*free);
          const fade=1-(1-parted)*v*v;
          const r=.00223+(.00592*t)*(1-fade)+(run*sin(pitch*PI/180)-d*cos(pitch*PI/180))*fade;
          const h=.00246+(.00164*t)*(1-fade)+(run*cos(pitch*PI/180)+d*sin(pitch*PI/180))*fade;
          const inward=k===0?1:k===1?-1:0;
          const angle=((1-parted)*PI/5+parted*Math.min(PI/5,Math.asin(Math.min(1,w/r))))*u
            +inward*.09*parted;
          return {p:[r*sin(angle),h,-r*cos(angle)],c:tint(mix(tone,violet,vein),.07*v*v+.031*cos(16*u+phase)*t)};
        });
      }
      // The yellow palate sits INSIDE the lower lip. A pair of short
      // tracks of white hairs continues back into the tube.
      const lobe=polar(face,0,.00137,.00114);
      shell(mesh,lobe,[[0,.00023,c.throat],[.00023,.00058,buff],[.00049,.00072,gold,.00003],
        [.00081,.00074,amber,.00012],[.00104,.00052,gold,.00019],[.00119,.00006,buff,.0002]],20,.05);
      for(let i=0;i<156;i++){
        const a=2.4*i,h=.00042+.00074*((41*i)%156)/156;
        const at=polar(lobe,a*180/PI,.00069-.00037*(h/.00112)**6,h);
        dart(mesh,aim(at,0,45),.00018+.000052*sin(a),.000021,gold,buff,4);
      }
      for(const side of [-1,1])for(let i=0;i<46;i++){
        const t=i/45,a=side*(31+6*sin(i*2.4));
        const at=polar(face,a,.00136+.00077*t,.00127+.001*t);
        dart(mesh,aim(at,0,-59),.00049+.00015*cos(7.4*i),.000021,c.throat,ivory,3);
      }
    }
  };
}

function oreocallis({c,roll}){
  const rose=hex('#c2566d');
  // One flower. The slender tube arches upward to four segments that roll
  // back as it opens, and frees a long style from the split limb.
  function corolla(mesh,f,size,age,blush){
    const curl=1.3+1.15*age;
    const base=mix(blush,rose,.52),throat=mix(blush,rose,.17);
    shell(mesh,f,[[0,.00066,olive],[.0026*size,.00104,base,-.00034],[.0081*size,.00112,mix(base,throat,.5),-.00012],
      [.0139*size,.00151,throat,.0022*size]],6);
    // The limb nods upward, toward the visitor's original point of contact.
    const start=orient(f,[['^',9],['f',.0135*size],['^',17]]);
    for(let k=0;k<4;k++){
      const a=k*PI/2+PI/4;
      patch(mesh,start,2,5,(s,t)=>{
        const u=s*2-1,w=.00118*(1-.52*t)*(1-.55*t**6);
        const theta=(curl+.31*cos(a+17*size))*t,k=.0089*size/curl;
        const r=.00121+k*(1-cos(theta));
        return {p:[r*cos(a)-w*u*sin(a),k*sin(theta),r*sin(a)+w*u*cos(a)],
          c:tint(mix(throat,c.cream,Math.min(1,.12+1.25*t)),.12-.17*u*u)};
      });
    }
    // The style springs clear of the tube, bowed until its end frees.
    const style=orient(f,[['^',9],['f',.0126*size],['^',3]]);
    const bow=.0017+.0021*(1-age);
    shell(mesh,style,[[0,.00047,throat],[.0052*size,.00043,blush,-bow],[.0104*size,.0004,mix(blush,c.cream,.5),-bow*1.15],
      [.0147*size,.00039,c.cream,-bow*.6],[.0171*size,.0004,c.cream]],4);
    shell(mesh,aim(along(style,.0169*size),0,-22),[[-.0009,.00036,blush],[.00012,.00076,c.cream],
      [.00093,.00055,mix(c.cream,amber,.53)],[.00107,.00004,amber]],5);
  }
  return {
    leaf(mesh,f,_,draws){
      const len=.08*(.8+.3*draws[0]),line=arc(len,-.25,9),twist=roll()-.5;
      // Hold a narrow midrib with fewer columns. The raceme needs them.
      const across=[-1,-.36,0,.36,1];
      patch(mesh,f,4,9,(s,t)=>{
        const u=across[Math.round(s*4)],w=len*(.005+.17*arch(t)**.66),[h,d]=line(t);
        const slope=.047*sin(26*t+3*u)*u*u;
        const base=mix(c.leaf,olive,.25+.27*twist);
        return {p:[w*u,h,d+w*(.22*(1-u*u)+.33*u*twist*t+slope)],
          c:tint(base,u===0?.22:u*.043-.17*(1-t)+slope)};
      });
    },
    flower(mesh,f,[stage]){
      // The raceme bears flowers in pairs. One keeps the original axis, and
      // its partner diverges to alternate sides under the same small bract.
      const lead=sin(f.pos[1]*1931+f.pos[0]*877)>0?1:-1;
      const pair=[orient(f,[['+',-3*lead]]),orient(f,[['+',31*lead],['^',5+7*sin(f.pos[1]*613)]])];
      if(stage>.7){
        pair.forEach((axis,k)=>{
          const s=1-.16*k;
          shell(mesh,axis,[[0,.0006,olive],[.0034*s,.00098,rose,-.0002],[.0071*s,.00121,c.flower,-.0004],
            [.0094*s,.00176,mix(c.flower,rose,.3),-.0002],[.0113*s,.00142,mix(c.flower,c.cream,.5)],[.0122*s,.00015,c.cream]],6);
        });
        return;
      }
      const blush=mix(c.flower,hex('#e892a3'),roll()*.57);
      // Lower flowers opened first. Their segments have rolled back furthest.
      const age=1-stage/.7,vary=roll();
      patch(mesh,orient(f,[['+',14*lead],['^',-16]]),2,1,(s,t)=>({
        p:[(s*2-1)*.0011*(1-.9*t),.0036*t,-.0004-.0005*t],c:mix(olive,rose,.2+.4*t)}));
      corolla(mesh,pair[0],1,age,blush);
      corolla(mesh,pair[1],.86+.09*vary,Math.max(0,age-.22*vary),mix(blush,c.cream,.12*vary));
    }
  };
}

function brachyotum({c,roll}){
  const crimson=hex('#b34157'),plum=hex('#692d65');
  return {
    leaf(mesh,f,[size],draws){
      const len=.022*size*(.85+.25*draws[0]),line=arc(len,-.35,5);
      const base=mix(c.hair,ivory,.23);
      patch(mesh,f,4,5,(s,t)=>{
        const u=s*2-1,[h,d]=line(t),w=.00031+len*.28*arch(t)**.69;
        return {p:[w*u,h,d+w*(.27-.23*u*u)],c:Math.abs(u)===1?base:tint(c.leaf,u===0?.16:-.11)};
      });
      for(let i=1;i<=4;i++){
        const t=i/5,[h,d]=line(t),sign=i%2?1:-1;
        const w=.00031+len*.28*arch(t)**.69;
        const v=(x,y,z)=>mesh.vertex(local(f,x,y,z),base);
        mesh.tri(v(w*sign,h-.00027,d),v(w*sign,h+.00023,d),v((w+.0011)*sign,h+.00052,d+.00042));
      }
    },
    bell(mesh,f){
      const down=aim(f,0,30);
      const bract=mix(crimson,hex('#cb7283'),roll()*.42);
      const violet=mix(plum,c.flower,.11+.17*roll());
      const phase=roll()*.64,dusk=hex('#3f153c');
      // Grow the five calyx lobes out of the rim of one hairy hypanthium.
      // The contrast between their raised edges and the dark petals is
      // visible even when two bells hang together under the same leaf.
      whorl(mesh,down,[8,12,20,25,25],(row,u)=>{
        const a=u*tau+phase+.055*sin(3*u*tau+phase)+.022*row;
        const lobe=arch((5*u)%1)**1.28;
        const radial=[.00079,.00392,.00493,.00523,.00531+.00008*lobe][row];
        const h=[0,.00199,.0048,.0065,.00675+.00226*lobe*(.89+.25*sin(phase*15+3*a))][row];
        const r=radial*(1+.031*cos(5*a+phase));
        const color=mix(row<2?crimson:bract,row<4?crimson:buff,.28*lobe);
        return {p:[r*cos(a),h,r*sin(a)],c:tint(color,.08*row/4+.12*lobe-.1)};
      });
      whorl(mesh,down,[10,20,20,20,20,20,15,5],(row,u)=>{
        const a=tau*u+phase+.046*row,lobe=.5+.5*cos(tau*5*u);
        const r=[.00376,.00428,.00483,.00457,.00387,.00322,.00281,.00017][row]
          *(1+.041*lobe);
        const h=[.00524,.00694,.00989,.01392,.01631,.0171+.00094*lobe,.0169,.0128][row];
        const pigment=mix(violet,dusk,row>=6?.72:.17);
        return {p:[r*cos(a),h,r*sin(a)],c:tint(pigment,.147*lobe+.026*row-.121)};
      });
      for(let i=0;i<42;i++){
        const a=i*2.4,h=.0021+.00433*(.48+.48*sin(1.04+phase*43+i*1.629));
        const x=h<.0048?.00391+.335*(h-.002):.00487+.16*(h-.0048);
        const at=polar(down,a*180/PI,x-.00013,h);
        const v=(x,y,z,shade)=>mesh.vertex(local(at,x,y,z),shade);
        mesh.tri(v(-.000107,0,0,c.hair),v(.000107,0,0,c.hair),v(.00022*sin(i),.00095,-.00106,buff));
      }
      dart(mesh,along(down,.008),.0115,.00027,c.flower,buff);
      kernel(mesh,along(down,.01951),.00057,.00028,amber,buff,4);
    }
  };
}

function valeriana({o,c,roll}){
  const lilac=hex('#b288ab'),gland=hex('#ce9851');
  return {
    leaf(mesh,f){
      const shade=mix(c.leaf,hex('#91a15f'),.29+.35*roll());
      blade(mesh,f,.006,.00177,c.leaf,shade,{bend:.00087,twist:.37*sin(41*f.pos[1]),rows:3,cols:2,vein:.19,shape:.56});
    },
    cluster(mesh,f){
      const neck=mix(olive,c.flower,.27);
      shell(mesh,f,[[-.0012,.00083,c.stem],[.0002,.00116,neck],[.001,.00046,olive]],7);
      for(let k=0;k<o.flowers;k++){
        const n=roll(),twist=.09*sin(1.7*k+n);
        const axis=aim(f,k*137.5+7*(n-.5),70*Math.sqrt((k+.5)/o.flowers));
        const tone=mix(lilac,ivory,.48+.38*n);
        const size=.87+.22*n,depth=.0056+.00053*cos(2.51*k+1.3*n);
        const tube=along(axis,depth);
        dart(mesh,axis,depth+.00017,.00028,olive,c.flower,3);
        // A single continuous funnel, lobed at the outer edge. Five
        // dents and the adjacent sloping shoulders replace five flat stars.
        whorl(mesh,tube,[5,5,10,15,30],(row,u,i)=>{
          const a=tau*u+.18*row;
          const phase=5*(a-.18*row)+PI;
          const lip=Math.max(0,.5+.5*cos(phase))**.49;
          const h=[0,.00083,.00119,.00143,.0015+.00022*lip][row]*size;
          const r=[.00026,.00054,.00077,.00091+.0004*lip,.00094+.00117*lip][row]*size;
          const pigment=[lilac,c.flower,mix(lilac,tone,.39),tone,tint(tone,.21)][row];
          return {p:[r*cos(a),h+.00019*sin(3*a+k)*lip*row/4,r*sin(a)],
            c:tint(pigment,.076*cos(phase)+twist)};
        });
        for(let j=0;j<3;j++){
          const a=j*tau/3+.37;
          const point=(t,y,x)=>mesh.vertex(local(tube,cos(a)*t-sin(a)*x,y,sin(a)*t+cos(a)*x),gland);
          mesh.tri(point(.00052,.00104,-.00012),point(.00052,.00104,.00012),point(.00032,.00156,.00008));
        }
        const style=along(tube,.00159);
        dart(mesh,tube,.00162,.00014,straw,ivory,3);
        for(let j=0;j<3;j++){
          const a=j*tau/3+twist;
          const v=(t,y,x)=>mesh.vertex(local(style,cos(a)*t-sin(a)*x,y,sin(a)*t+cos(a)*x),buff);
          mesh.tri(v(.00008,-.00009,-.00007),v(.00008,-.00009,.00007),v(.00029,.00032,0));
        }
      }
    }
  };
}

// A banner, a pair of lateral wings, and the folded keel. The older
// flower painter advanced the turtle by 8 mm with no supporting pedicel.
function lupinus({c,roll}){
  return {
    leaf(mesh,f,_,draws){
      const tip=orient(f,[['f',.03],['^',40],['$']]),n=draws[0]<.5?7:6;
      dart(mesh,f,.03,.00093,c.stem,c.leaf,3);
      for(let k=0;k<n;k++){
        const leaflet=orient(tip,[['+',(k-(n-1)/2)*300/n]]);
        patch(mesh,leaflet,2,3,(s,t)=>{
          const u=s*2-1,w=.00019+.00437*arch(t)**.66;
          const shade=mix(c.leaf,olive,.21+.14*sin(9.4*k));
          return {p:[w*u,.02*t,-.00349*t*t+w*(.28*(1-u*u)+.22*u*t*sin(k*4.5))],
            c:tint(shade,(u===0?.18:.09*u)-.13*(1-t))};
        });
      }
    },
    tip(mesh,f){
      shell(mesh,f,[[0,.0013,c.leaf],[.005,.00368,c.bud],[.013,.0021,c.bud],[.018,.00022,c.pale]],6,.09);
    },
    flower(mesh,f,[age]){
      const tip=along(f,.008);
      dart(mesh,f,.008,.00063,c.stem,c.bud,3);
      if(age<4){
        const len=.006+.001*age;
        shell(mesh,tip,[[0,.00046,c.bud],[.39*len,.00258,c.bud],[.77*len,.00221,c.flower],[len,.00022,c.pale]],5);
        return;
      }
      const phase=sin(f.pos[0]*43+f.pos[2]*105+age*1.81);
      const size=age<7?1:1.14+.082*phase;
      const pigment=mix(c.flower,hex('#5946b2'),.28+.55*roll());
      const keel=aim(tip,phase*7,14+phase*6);
      patch(mesh,keel,2,3,(s,t)=>{
        const u=s*2-1,w=.00032+.0028*arch(t);
        return {p:[w*u,.01*size*t,.00135*t*t-w*(1-u*u)],
          c:mix(pigment,c.pale,.055+.54*t*t)};
      });
      for(const side of [-1,1]){
        const wing=orient(keel,[['+',side*(10+phase*5)]]);
        patch(mesh,wing,2,3,(v,t)=>{
          const u=v*2-1,spread=arch(.86*t)**.57;
          const w=.00021+.00234*spread;
          const x=side*(.00212*spread+.00043*v+.00041*t-.00047*spread*u*u);
          const y=.00828*size*t-.00088*t**3*u*u+.00051*u*t;
          const shade=mix(pigment,c.pale,.047+.57*t*t+.064*(1-u*u));
          return {p:[x,y,u*w+.00117*t],c:tint(shade,-.12+.14*u+.19*t)};
        });
      }
      const banner=orient(tip,[['f',.00083],['^',77+phase*11],['$']]);
      patch(mesh,banner,4,4,(s,t)=>{
        const u=2*s-1,w=.00036+.00447*size*arch(t*.83)**.54;
        const throat=Math.max(0,1-Math.abs(t-.44)*1.89)*(1-Math.abs(u))**2;
        const stain=mix(mix(pigment,hex('#513899'),.21*phase+.22),ivory,.064+.99*throat);
        const bend=-.00118*t-.00178*arch(t)*(1-u*u);
        const pos=t*.00891*size-.00114*u*u*t**3+.00047*t**3*Math.abs(u)-.00039*arch(t)*u*u;
        return {p:[u*w,pos,bend+.00022*u*sin(age)],c:tint(stain,.123*t-.076*u*u)};
      });
    }
  };
}

function berberis({c,roll}){
  const blue=hex('#665276'),red=hex('#9f4258');
  return {
    fascicle(mesh,f,[size],draws){
      const n=5+Math.floor(draws[0]*3);
      for(let k=0;k<n;k++){
        const len=.014*size*(.7+.4*draws[1+2*k]);
        const leaf=orient(f,[['/',k*360/n],['&',40+30*draws[2+2*k]],['$']]);
        patch(mesh,leaf,2,3,(s,t)=>{
          const u=2*s-1,w=.00011+len*.28*arch(t)**.57;
          return {p:[w*u,len*t,.31*w*(1-u*u)-.00115*t*t+.16*w*u*sin(4.77*k)],
            c:t===1?straw:u===0?mix(c.leaf,straw,.49):tint(c.leaf,u*.103+.11*t)};
        });
        for(const sign of [-1,1]){
          const t=2/3,w=.00011+len*.28*arch(t)**.57,d=-.00115*t*t+.16*w*sign*sin(4.77*k);
          const pt=(l,h,shade)=>mesh.vertex(local(leaf,sign*l,len*t+h,d),shade);
          mesh.tri(pt(.76*w,-.0014,c.leaf),pt(w,0,c.leaf),pt(w+.0011,.00088,straw));
        }
      }
    },
    cluster(mesh,f,[stage],draws){
      const count=2+Math.floor(draws[0]*3);
      let next=1;
      for(let k=0;k<count;k++){
        const stalk=aim(f,k*360/count,15+20*draws[next++]);
        dart(mesh,stalk,.012,.00056,red,tint(red,.21),3);
        const tip=along(stalk,.012);
        if(stage===1){
          const bloom=mix(c.berry,blue,roll());
          whorl(mesh,tip,[5,8,10,10,10,7,4],(row,u)=>{
            const t=row/6,a=u*tau,phi=t*PI-.5*PI;
            const r=.00029+.00343*cos(phi);
            const dusty=mix(bloom,blue,.18+.17*cos(4*a+t));
            const col=t===1?c.stem:tint(dusty,-.12+.28*cos(phi)+.066*sin(2*a+.43*k));
            return {p:[r*cos(a),.00355*(1+sin(phi)),r*sin(a)],c:col};
          });
        }else if(draws[next++]<.5){
          const honey=hex('#ffc23a');
          for(let j=0;j<6;j++){
            const angle=60*j+6*cos(j*2.1+k);
            blade(mesh,aim(tip,angle,34+7*sin(j*2.8)),.0068,.00284,c.bud,amber,
              {bend:-.00084,cup:.37,twist:.26*sin(k+j),rows:5,cols:2,shape:.48});
            blade(mesh,aim(tip,angle+30,19),.006,.00192,c.flower,honey,
              {bend:-.00091,cup:.44,twist:.19*cos(4*j),rows:5,cols:2,shape:.52});
            const anther=polar(tip,angle,.00143,.00336);
            const v=(x,y,z,colour)=>mesh.vertex(local(anther,x,y,z),colour);
            const e=v(-.00032,.00143,.00014,buff),f=v(.00032,.00128,.00013,amber);
            mesh.tri(v(0,-.00104,0,c.bud),e,f);
            mesh.tri(e,f,v(0,.00187,.00049,honey));
          }
          dart(mesh,tip,.00512,.00052,olive,straw,4);
          kernel(mesh,along(tip,.00514),.0007,.00053,buff,honey,4);
        }else{
          shell(mesh,tip,[[0,.00045,olive],[.00094,.00179,c.bud],[.00247,.00239,c.bud],
            [.00382,.00203,mix(amber,c.bud,.67)],[.0051,.00021,c.flower]],10,.057);
        }
      }
    }
  };
}

// Keep the cushion and upright gentians distinct. Their contorted
// corollas differ in silhouette and exposed seam colour, while sharing
// the same five overlapping folds and a small apical opening.
function closedGentian({c,roll},globe){
  return {
    leaf(mesh,f,[size=1],draws){
      const len=globe?.01+.005*draws[0]:.018*size*(.85+.25*draws[0]);
      const w=globe?.00224:.18*len;
      const rows=globe?3:6,axis=arc(len,globe?.5:.2,rows);
      patch(mesh,f,2,rows,(u,t)=>{
        const s=2*u-1,[h,d]=axis(t);
        const width=w*(.058+arch(.18+t*.82)**.6);
        const base=mix(c.leaf,olive,.19+.21*draws[0]);
        return {p:[s*width,h,d+width*(.29*s*s-.06)],c:tint(base,
          (s===0?.21:.031*s)-.21*(1-t))};
      });
    },
    flower(mesh,f,[state],draws){
      const len=globe?.016+.004*draws[0]:.012*(.8+.3*draws[0]);
      const offset=globe?.002:0;
      const radius=(globe?.0062:.0028)*(.925+.083*roll());
      const twist=(globe?.7:.5)+.23*(roll()-.5);
      const dye=mix(c.yellow,amber,roll()*.42);
      const red=mix(c.red,hex('#ed6b5b'),.19+.22*roll());
      const tip=(globe?.23:.43)+.18*state;
      for(let k=0;k<5;k++){
        const base=aim(f,k*72,globe?42:33);
        blade(mesh,base,globe?.0073:.0047,globe?.00169:.00091,
          c.leaf,c.calyx??olive,{rows:2,cols:2,cup:.42});
        const w=.986+.025*roll(),phase=.84+k*2.71;
        const divisions=globe?[0,.217,.456,.683,.874,.972,1]:[0,.29,.55,.82,.956,1];
        patch(mesh,f,divisions.length-1,12,(s,v)=>{
          const u=divisions[Math.round(s*(divisions.length-1))];
          // Sample tightly around the curled tip. Lift the exposed margin
          // so the next petal runs underneath it all the way to the apex.
          const t=.5-.5*cos(PI*v);
          const a=k*tau/5+(u-.5)*1.536+twist*(.71*t+.47*t*t);
          const profile=arch(.084+.915*t)**(globe?.63:.8);
          const seam=Math.exp(-16*(1-u)**2);
          const ridges=.026*cos(17*u+.83*t+phase)*arch(t);
          const freeEdge=Math.max(0,1-40*(1-u));
          const width=1+.106*seam+.022*cos(6*u+phase)+ridges-.069*freeEdge;
          const r=radius*w*(.091+profile)*width*(.91+.146*u);
          const tipShape=.5+.5*cos(5*a-.9);
          const h=offset+t*len+(.00029*tipShape-.00014)*t**4+.00027*u*t**4;
          const tinting=Math.min(1,Math.max(0,(t-(1-tip))/tip));
          const field=mix(dye,globe?c.orange:red,tinting);
          const warm=mix(field,red,Math.min(.91,seam*(.21+1.04*t)+.34*t**6));
          return {p:[cos(a)*r,h,sin(a)*r],
            c:tint(warm,.074*arch(u)-.157*(1-t)+ridges*2.34+.035*cos(13*t+phase)+.29*u**8*t-.41*freeEdge)};
        });
      }
      const neck=along(f,len+offset);
      shell(mesh,neck,[[-.00089,radius*.29,c.orange],[-.00016,radius*.196,c.red],
        [.00006,radius*.131,red],[.00016,.00005,mix(c.orange,red,.48)]],10,.09);
    }
  };
}

export const corollas={
  gentianella:x=>closedGentian(x,true),
  hyssopifolia:x=>closedGentian(x,false),
  lupinus,berberis,brachyotum,valeriana,pinguicula,oreocallis};
