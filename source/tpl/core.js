/* ---------- Data ----------
   Lot outlines, zones and space counts come from UO's official campus map (map.uoregon.edu),
   read Dec 1, 2026. Street lines are OpenStreetMap. Raw units: x = (lon+123.09)*1e5, y = (lat-44.035)*1e5. */
var PORTAL="https://uoregon.aimsparking.com";
var AMP="https://aimsmobilepay.com/";
var OFFICIAL_MAP="https://map.uoregon.edu/parking";
var RAW_LOTS=__LOTS__;
var RAW_ROADS=__ROADS__;
var RAW_BLD=__BLD__;
var RAW_ACAD=__ACAD__;   /* academic buildings: UO campus map footprints, delta-encoded */
var RIVER=__RIV__;       /* Willamette River and canals: OpenStreetMap, delta-encoded */
var HOUSES="__HOUSES__";
var PATHS="__PATHS__";   /* sidewalks and footpaths: OpenStreetMap contributors */
var RELIEF=__RELIEF__;   /* elevation grid: AWS Terrain Tiles (USGS 3DEP / SRTM), sampled every 80 units, half-meter steps */
var RG=null;
function elevAt(x,y){if(!RG)return 130;var fx=(x-REXT.x0)/RELIEF.c,fy=(REXT.y1-y)/RELIEF.c,i=Math.max(0,Math.min(RELIEF.w-2,Math.floor(fx))),j=Math.max(0,Math.min(RELIEF.h-2,Math.floor(fy))),tx=Math.max(0,Math.min(1,fx-i)),ty=Math.max(0,Math.min(1,fy-j)),w=RELIEF.w;
  return RG[j*w+i]*(1-tx)*(1-ty)+RG[j*w+i+1]*tx*(1-ty)+RG[(j+1)*w+i]*(1-tx)*ty+RG[(j+1)*w+i+1]*tx*ty}
var EXT={x0:150,x1:3120,y0:350,y1:1950},REXT={x0:-300,y1:2550};   /* map extent in raw units */
var AZ=__AZ__;   /* paths and the stadium outline: OpenStreetMap */
var HAY="1974,803 1992,810 1999,800 1995,798 1999,793 2003,788 2001,787 1999,786 1998,785 1997,783 1998,782 1998,780 2000,779 2002,778 2004,778 2006,778 2007,771 2008,763 2008,737 2009,657 2008,652 2006,645 2002,638 1998,633 1992,628 1982,621 1973,616 1977,612 1962,608 1949,605 1935,603 1917,603 1903,604 1889,606 1878,609 1864,615 1852,622 1842,631 1834,641 1829,641 1829,768 1831,776 1834,785 1839,794 1845,801 1854,809 1864,815 1876,820 1884,823 1899,826 1904,812 1906,807 1895,805 1886,800 1875,794 1861,794 1861,772 1860,768 1861,687 1862,678 1854,677 1855,674 1861,675 1865,670 1869,664 1874,659 1880,654 1890,649 1896,647 1903,645 1901,641 1906,640 1908,644 1913,644 1923,643 1935,644 1946,647 1955,650 1962,653 1968,658 1983,658 1982,679 1983,681 1984,760 1995,768 1991,780 1987,788 1974,803";   /* Hayward Field outline: OpenStreetMap */
var KX=0.72;                       /* longitude shrink at 44 N so the map is not stretched */
function PX(x){return x*KX}
function PY(y){return -y}
function rings(s){return s.split("|").map(function(r){return r.split(" ").map(function(p){var a=p.split(",");return[+a[0],+a[1]]})})}
function drings(s){return s.split("|").map(function(r){var px=0,py=0;return r.split(" ").map(function(p,i){var a=p.split(","),x=+a[0],y=+a[1];if(i){x+=px;y+=py}px=x;py=y;return[x,y]})})}
function pathOf(rs){return rs.map(function(r){return"M"+r.map(function(p){return PX(p[0]).toFixed(1)+" "+PY(p[1])}).join("L")+(r.length>2?"Z":"")}).join("")}

var ZONE_PAY=["Know your license plate. Permits are tied to the plate.",
  "Buy the day permit online at uoregon.aimsparking.com with a card, before you park.",
  "It is valid only today and only in this zone. Sales are limited, so buy early."];
var HOURLY_PAY=["Know your license plate before you leave the car.",
  "Pay at a pay station (card, cash or quarters) or with the AMP Park app or aimsmobilepay.com.",
  "The app can extend your time from your phone."];

var PRICE={A:12,B:8,C:5};
var ZL={"A-North":"North","A-Central":"Central","A-Mid":"Mid","B-North":"North","B-East":"East","B-South":"South","B-West":"West"};
var ZNAME={"A-Central":"Zone A, Central","A-North":"Zone A, North","A-Mid":"Zone A, Mid","B-North":"Zone B, North","B-East":"Zone B, East","B-South":"Zone B, South","B-West":"Zone B, West","C":"Zone C"};
var DAYS="7 am to 6 pm, Mon to Fri";

function lotName(k){
  var m={"N Univ St":"North University St","S Univ St":"South University St","Mid UnivSt":"Mid University St","13th Ave":"13th Ave pay spaces","15th Ave W":"15th Ave West","Duck Mtrs":"Duck Motors","13th Ave Closed":"13th Ave (closed)","Millrace":"Millrace Drive Garage"};
  if(m[k])return m[k];
  return /^\d+[A-Z]?$/.test(k)?"Lot "+k:k;
}
function lotTag(k){
  var m={"N Univ St":"N Univ","S Univ St":"S Univ","Mid UnivSt":"Mid Univ","13th Ave":"13th","15th Ave W":"15th W","Duck Mtrs":"Duck","13th Ave Garage":"13th Ave","Millrace":"Millrace","13th Ave Closed":""};
  return m.hasOwnProperty(k)?m[k]:k;
}
function ptsOf(c){var a=c.split(",");return[+a[0],+a[1]]}

var LOTS=RAW_LOTS.map(function(r){
  var c=ptsOf(r.c),rs=rings(r.g),z=r.z,l={id:r.k,name:lotName(r.k),tag:lotTag(r.k),zone:z,raw:r.p,cx:c[0],cy:c[1],rings:rs,d:pathOf(rs)};
  var xs=[],ys=[];rs.forEach(function(q){q.forEach(function(p){xs.push(p[0]);ys.push(p[1])})});
  l.bw=(Math.max.apply(null,xs)-Math.min.apply(null,xs))*KX;l.bh=Math.max.apply(null,ys)-Math.min.apply(null,ys);
  l.lat=44.035+c[1]/1e5;l.lon=-123.09+c[0]/1e5;
  l.nav=l.lat.toFixed(5)+","+l.lon.toFixed(5);l.navLabel="the middle of the lot outline";
  l.facts=[["Spaces",r.p.replace(/\s+$/,"")],["Zone",ZNAME[z]||z]];
  l.pay=[];l.check="";
  if(z==="13G"){
    l.kind="garage";l.name="13th Ave Garage";l.sub="Garage";l.cost="$3 / hour";l.costNote="$18 daily maximum";
    l.pay=["Pay by card at the exit, or at the central kiosks (cash or card).","Day permits are not valid in this garage."];
    l.facts=[["Spaces",r.p],["Height limit","8 ft 2 in"],["Address","1355 Columbia St"],["Entrance","Off 13th Ave, under the Ford Alumni Center"],["Overnight","No parking 12 am to 5 am"]];
    l.check="Closest garage to the center of campus. On Matthew Knight Arena event days expect traffic and doubled fines nearby.";
    l.nav="1355 Columbia St, Eugene, OR 97403";l.navLabel="the garage address";
  }else if(z==="C-MilGar"){
    l.kind="garage";l.sub="Garage";l.cost="$12 / day";l.costNote="flat rate";
    l.pay=["Pay by credit card when you enter. Cards only.","Day permits are not valid in this garage."];
    l.facts=[["Spaces",r.p],["Height limit","7 ft 0 in"],["Address","1625 Millrace Dr"],["Location","Next to the Knight Campus"],["Overnight","No parking 12 am to 5 am"]];
    l.check="Cheapest all-day option near campus, but low clearance: tall vans and trucks may not fit.";
    l.nav="1625 Millrace Dr, Eugene, OR 97403";l.navLabel="the garage address";
  }else if(z==="P2P"){
    l.kind="hourly";l.sub="Pay hourly";l.cost="$3 / hour";l.costNote="pay by hour";l.pay=HOURLY_PAY;
    l.facts=[["Spaces",r.p],["Pay hours","7 am to 6 pm, Mon to Sat"],["Overnight","No parking 12 am to 5 am"]];
    if(r.k==="20")l.check="Closest hourly lot to the Knight Library, but it is small. Follow the signs from the street.";
    if(r.k==="13th Ave"||r.k==="36A"||r.k==="Duck Mtrs")l.check="Very few spaces here. If it is full, use the 13th Ave Garage.";
  }else if(/^[ABC]($|-)/.test(z)&&z!=="A-SUP"){
    var g=z[0];l.kind="permit"+g;l.sub=ZNAME[z];l.cost="$"+PRICE[g];l.costNote="day permit, Zone "+g;l.pay=ZONE_PAY;
    l.facts=[["Spaces",r.p],["Zone",ZNAME[z]+" ($"+PRICE[g]+" a day)"],["Enforced",DAYS],["Overnight","No parking 12 am to 5 am"]];
    if(r.k==="37"){l.check="UO Admissions says this lot is free on weekends with no payment or permit. Weekday rules are not confirmed here: read the sign.";l.costNote="day permit, Zone B. Free on weekends";}
    if(/^(16A|42)$/.test(r.k))l.check="UO suggests Lots 16A and 42 for visitors going to the Knight Library.";
  }else{
    l.kind="no";l.sub="Permit holders";l.cost="Not for day visitors";l.costNote="";
    l.facts=[["Spaces",r.p],["Zone",z==="U"?"Restricted or special permit":z]];
    l.check=r.p.indexOf("Permit")>-1||r.p.indexOf("Only")>-1||r.p.indexOf("Reserved")>-1?"Posted as: "+r.p.split(".")[0]+". Do not park here without that permit.":"This lot is in zone "+z+", which is not a visitor day-permit zone or a pay-by-hour lot. Pick a colored lot instead.";
  }
  return l;
});
function byId(id){for(var i=0;i<LOTS.length;i++)if(LOTS[i].id===id)return LOTS[i]}

function geo(x,y){return(44.035+y/1e5).toFixed(5)+","+(-123.09+x/1e5).toFixed(5)}
var BLD=RAW_BLD.map(function(b){var c=ptsOf(b.c);return{k:b.k,name:b.k,d:pathOf(rings(b.g)),cx:c[0],cy:c[1]}});
var NAMES={"Lawrence":"Lawrence Hall","Condon":"Condon Hall","PLC":"Lucien Campbell Hall (PLC)","Gerlinger":"Gerlinger Hall","Esslinger":"Esslinger Hall","EMU":"EMU (student union)","Lokey Labs":"Lokey Science Complex","Oregon":"Oregon Hall","Willamette":"Willamette Hall","SRC":"Student Recreation Center","Ford Alumni Ctr":"Ford Alumni Center","Jaqua Center":"Jaqua Academic Center","Straub":"Straub Hall","Matt Knight Arena":"Matthew Knight Arena","Global Scholars":"Global Scholars Hall","Unthank Hall":"Unthank Hall","Knight Campus 1":"Knight Campus","Schnitzer Museum of Art":"Schnitzer Museum of Art","Lillis":"Lillis Business Complex","Knight Library":"Knight Library"};
var ORDER=["Knight Library","EMU","Lillis","SRC","Knight Campus 1","Oregon","Schnitzer Museum of Art","Ford Alumni Ctr","Gerlinger","Esslinger","Straub","Willamette","Lawrence","Condon","PLC","Lokey Labs","Global Scholars","Unthank Hall","Jaqua Center"];
var DEST=ORDER.map(function(k){var b=BLD.filter(function(x){return x.k===k})[0];b.name=NAMES[k]||k;b.id=k;
  b.nav=(44.035+b.cy/1e5).toFixed(5)+","+(-123.09+b.cx/1e5).toFixed(5);return b});

var HALL={"Anstett":1,"Chapman":1,"Friendly":1,"Johnson":1,"Allen":1,"McKenzie":1,"Villard":1,"Pacific":1,"Columbia":1,"Klamath":1,"Huestis":1,"Deschutes":1,"Cascade":1,"Streisinger":1,"Hendricks":1,"Carson":1,"Barnhart":1,"Riley":1,"Susan Campbell":1,"Peterson":1,"Fenton":1,"University":1,"Tykeson":1};
var ANAME={"Chiles Business Ctr":"Chiles Business Center","Lokey Education (A & B)":"Lokey Education","Computing Ctr":"Computing Center","Mac Court":"Mac Court (McArthur Court)","Black Cultural Ctr":"Black Cultural Center","Knight Law":"Knight Law Center","Health Services":"University Health Services","Longhouse":"Many Nations Longhouse","Kalapuya Ilihi":"Kalapuya Ilihi Hall","Tennis Center":"Student Tennis Center","Casanova":"Casanova Center","Onyx":"Onyx Bridge","Frohnmayer Music":"Frohnmayer Music Building","Miller Theatre":"Miller Theatre Complex","Education":"Education Building","Museum of Natural & Cultural History":"Museum of Natural and Cultural History","Knight Campus 2":"Knight Campus, Building 2","Price Science Commons":"Price Science Commons","LISB":"Lewis Integrative Science Building","HEDCO":"HEDCO Education Building"};
var ALAB={"Lokey Education (A & B)":"Lokey Education","Museum of Natural & Cultural History":"Natural & Cultural History","Black Cultural Ctr":"Black Cultural Ctr","Knight Campus 2":"Knight Campus 2","Frohnmayer Music":"Frohnmayer Music","Health Services":"Health Services","Price Science Commons":"Price Science","Mac Court":"Mac Court"};
var ACAD=RAW_ACAD.filter(function(b){return b.k!=="Lokey Education (C)"}).map(function(b){var c=ptsOf(b.c),rs=drings(b.g);
  return{k:b.k,id:b.k,name:ANAME[b.k]||(HALL[b.k]?b.k+" Hall":b.k),lab:ALAB[b.k]||b.k,d:pathOf(rs),rs:rs,cx:c[0],cy:c[1],acad:true,nav:geo(c[0],c[1])}});
BLD=BLD.concat(ACAD);
var ROADS=RAW_ROADS.map(function(r){return{n:r.n,t:r.t,rs:rings(r.g)}});
AZ.paths.filter(function(p){return p.t===2}).forEach(function(p){ROADS.push({n:p.n,t:2,rs:rings(p.g)})});
var WATER={P:RIVER.P.map(function(r){return{rs:drings(r.g)}}),L:RIVER.L.filter(function(l){return l.n!=="W"}).map(function(l){return{rs:drings(l.g)}})};
/* north bank of the Willamette: the map's northern boundary */
var BANK=(function(){var pts=[];WATER.P.forEach(function(r){r.rs.forEach(function(q){q.forEach(function(p){if(p[0]>=EXT.x0-300&&p[0]<=EXT.x1+300&&p[1]>1000)pts.push(p)})})});
  var B=[],st=100,n=Math.ceil((EXT.x1-EXT.x0)/st)+1;
  for(var k=0;k<n;k++){var x=EXT.x0+k*st,m=-1e9;pts.forEach(function(p){if(Math.abs(p[0]-x)<=st&&p[1]>m&&p[1]<2000)m=p[1]});B.push(m)}
  for(var k=0;k<n;k++)if(B[k]<-1e8){var a=k-1,b=k+1;while(a>=0&&B[a]<-1e8)a--;while(b<n&&B[b]<-1e8)b++;B[k]=a<0?B[b]:b>=n?B[a]:B[a]+(B[b]-B[a])*(k-a)/(b-a)}
  return function(x){var f=(x-EXT.x0)/st,k=Math.max(0,Math.min(n-2,Math.floor(f))),t=Math.max(0,Math.min(1,f-k));return B[k]+(B[k+1]-B[k])*t}})();
function shortRoad(n){if(n==="Franklin Boulevard")return n;   /* street types are dropped, except on Franklin Boulevard */
  var m=n.replace(/\s+(Street|Avenue|Boulevard|Drive|Road|Lane|Way|Court|Place|Parkway|Alley|Terrace|Circle|Loop|Path|Trail|Pkwy|Blvd|Ave|St|Dr|Rd|Ln)$/,"");if(/^Pacific Highway/.test(n))return"Pacific Hwy";return m||n}
var ROADNAME={};   /* longest segment per name, for the label */
ROADS.forEach(function(r){if(!r.n)return;r.rs.forEach(function(p){
  for(var i=1;i<p.length;i++){var dx=(p[i][0]-p[i-1][0])*KX,dy=p[i][1]-p[i-1][1],len=Math.hypot(dx,dy);
    var o=ROADNAME[r.n];if(!o||len>o.len)ROADNAME[r.n]={len:len,x:(p[i][0]+p[i-1][0])/2*KX,y:-(p[i][1]+p[i-1][1])/2,a:Math.atan2(-dy,dx),t:r.t}}})});

var KIND={garage:{c:"var(--garage)",label:"Garage"},hourly:{c:"var(--hourly)",label:"Pay by hour"},
  permitA:{c:"var(--zA)",label:"Day permit, Zone A"},permitB:{c:"var(--zB)",label:"Day permit, Zone B"},permitC:{c:"var(--zC)",label:"Day permit, Zone C"},no:{c:"var(--no)",label:"Permit holders only"}};
var BHUE={"B-North":"#8DB6F4","B-East":"#5C97EA","B-South":"#6FC1EA","B-West":"#8E9BEC"};
function colorOf(l){if(l.kind==='permitB'&&BHUE[l.zone])return BHUE[l.zone];if(l.kind==='no'){var z=l.zone||'';return z==='O'?'var(--zO)':/^R/.test(z)?'var(--zR)':z==='A-SUP'?'var(--zA)':'var(--no)'}return KIND[l.kind].c}
function kindLine(l){return KIND[l.kind].label}
function visitorOK(l){return l.kind!=="no"}

/* ---------- venues, footbridge, Autzen ---------- */
var BR={x1:1819,y1:1573,x2:1922,y2:1776};      /* Frohnmayer (Autzen) Footbridge, south end and north end */
var ROUTE=[[1819,1573],[1922,1776],[1933,1780],[2024,1829],[2051,1882],[2051,1907],[2031,1955],[2002,1993],[1993,2024],[2038,2109],[2067,2137],[2075,2181]];
var ROUTE_M=0;for(var ri=1;ri<ROUTE.length;ri++)ROUTE_M+=Math.hypot((ROUTE[ri][0]-ROUTE[ri-1][0])*0.8,(ROUTE[ri][1]-ROUTE[ri-1][1])*1.11);
var arenaB=BLD.filter(function(b){return b.k==="Matt Knight Arena"})[0];
var VEN=[
 {id:"Hayward Field",name:"Hayward Field",desc:"Track & field",emo:"\uD83C\uDFC3",cx:1920,cy:700,d:pathOf(rings(HAY))},
 {id:"Matt Knight Arena",name:"Knight Arena",desc:"Basketball",emo:"\uD83C\uDFC0",cx:arenaB.cx,cy:arenaB.cy,d:arenaB.d},
 {id:"Autzen",name:"Autzen Stadium",desc:"Football",emo:"\uD83C\uDFC8",cx:2150,cy:2320,d:pathOf(rings(AZ.stadium))},
 {id:"PK Park",name:"PK Park",desc:"Baseball",emo:"\u26BE",cx:2459,cy:2398,d:""},
 {id:"Jane Sanders Stadium",name:"Jane Sanders Stadium",desc:"Softball",emo:"\u26BE",cx:1655,cy:560,d:""}
];
VEN[1].up=true;   /* Knight Arena: print the label above the pin so it stays off Lot 33 */
var PK_LEG=ROUTE_M+Math.hypot((2459-2075)*0.8,(2398-2181)*1.11);
DEST=[
 {id:"Hayward Field",name:"Hayward Field (track & field)",short:"Hayward Field",cx:1920,cy:700,nav:geo(1920,700)},
 {id:"Matt Knight Arena",name:"Matthew Knight Arena (basketball)",short:"Knight Arena",cx:arenaB.cx,cy:arenaB.cy,nav:geo(arenaB.cx,arenaB.cy)},
 {id:"Autzen",name:"Autzen Stadium (football, via the footbridge)",short:"Autzen Stadium",cx:BR.x1,cy:BR.y1,leg:ROUTE_M,walk:true,goal:"stadium",nav:geo(BR.x1,BR.y1)},
 {id:"PK Park",name:"PK Park (baseball, via the footbridge)",short:"PK Park",cx:BR.x1,cy:BR.y1,leg:PK_LEG,walk:true,goal:"ballpark",nav:geo(BR.x1,BR.y1)},
 {id:"Jane Sanders Stadium",name:"Jane Sanders Stadium (softball)",short:"Jane Sanders Stadium",cx:1655,cy:560,nav:geo(1655,560)}
].concat(DEST);
DEST.forEach(function(d){d.v=VEN.some(function(v){return v.id===d.id})});
ACAD.slice().sort(function(a,b){return a.name.localeCompare(b.name)}).forEach(function(b){DEST.push(b)});
var KW={"Hayward Field":"track and field athletics running oregon relays","Matt Knight Arena":"basketball arena ducks events concerts","Autzen":"football stadium ducks game","PK Park":"baseball ballpark ducks game","Jane Sanders Stadium":"softball ducks game","Knight Library":"library study","EMU":"student union food","SRC":"recreation gym fitness rec center","Lillis":"business school","Chiles Business Ctr":"business school","Knight Law":"law school","Health Services":"health clinic medical","Schnitzer Museum of Art":"museum art","Museum of Natural & Cultural History":"museum fossils","Frohnmayer Music":"music school concerts","Miller Theatre":"theatre theater","Mac Court":"volleyball events old arena","Tennis Center":"tennis","Casanova":"football practice","Lokey Labs":"science chemistry labs","Knight Campus 1":"science research bioengineering","Knight Campus 2":"science research bioengineering","Unthank Hall":"residence hall dorm","Global Scholars":"residence hall dorm","Black Cultural Ctr":"culture center","Kalapuya Ilihi":"native american culture","Longhouse":"native american culture"};
DEST.forEach(function(d){d.kw=KW[d.id]||""});

/* ---------- helpers ---------- */
var $=function(s){return document.querySelector(s)};
var svg=$("#map"), NS="http://www.w3.org/2000/svg";
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var state={filter:"all",dest:null,sel:null,ranks:{}};
var wavePat,vp=[],gLots,gRank,gStar,lotLabels=[],roadLabels=[],bldLabels=[];


/* shaded relief: smooth the coarse grid (Catmull-Rom), light it from the northwest, keep only the shading */
function buildRelief(){
  try{
    var AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",w=RELIEF.w,h=RELIEF.h,G=new Float32Array(w*h);
    for(var k=0;k<w*h;k++)G[k]=((AL.indexOf(RELIEF.d[2*k])<<6|AL.indexOf(RELIEF.d[2*k+1]))+RELIEF.b)/2;
    RG=G;
    function g(i,j){i=i<0?0:i>=w?w-1:i;j=j<0?0:j>=h?h-1:j;return G[j*w+i]}
    function cr(a,b,c,d,t){return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
    var OX=EXT.x0-REXT.x0,OY=REXT.y1-EXT.y1,P=6,W2=Math.ceil((EXT.x1-EXT.x0)/P),H2=Math.ceil((EXT.y1-EXT.y0)/P),Z=new Float32Array(W2*H2);
    for(var y=0;y<H2;y++){var fy=(OY+y*P)/RELIEF.c,j=Math.floor(fy),ty=fy-j;
      for(var x=0;x<W2;x++){var fx=(OX+x*P)/RELIEF.c,i=Math.floor(fx),tx=fx-i,r=[];
        for(var m=-1;m<=2;m++)r.push(cr(g(i-1,j+m),g(i,j+m),g(i+1,j+m),g(i+2,j+m),tx));
        Z[y*W2+x]=cr(r[0],r[1],r[2],r[3],ty)}}
    var cv=document.createElement("canvas");cv.width=W2;cv.height=H2;var cx=cv.getContext("2d"),im=cx.createImageData(W2,H2),o=im.data;
    var ex=2.6,az=315*Math.PI/180,alt=38*Math.PI/180,lx=Math.sin(az)*Math.cos(alt),ly=Math.cos(az)*Math.cos(alt),lz=Math.sin(alt),flat=lz;
    for(var y2=0;y2<H2;y2++)for(var x2=0;x2<W2;x2++){
      var a=Z[y2*W2+Math.max(0,x2-1)],b=Z[y2*W2+Math.min(W2-1,x2+1)],c=Z[Math.max(0,y2-1)*W2+x2],d=Z[Math.min(H2-1,y2+1)*W2+x2];
      var dzx=(b-a)/(2*P*0.8)*ex,dzy=(c-d)/(2*P*1.11)*ex,nl=Math.sqrt(dzx*dzx+dzy*dzy+1),sh=(-dzx*lx-dzy*ly+lz)/nl,df=sh-flat,q=(y2*W2+x2)*4;
      if(df<0){o[q]=92;o[q+1]=66;o[q+2]=58;o[q+3]=Math.min(105,-df*470)}else{o[q]=255;o[q+1]=252;o[q+2]=236;o[q+3]=Math.min(100,df*380)}}
    cx.putImageData(im,0,0);return cv.toDataURL("image/png");
  }catch(e){return null}
}

/* decorative trees: seeded so the map looks the same every time; they keep off streets, lots and buildings */
function mkInside(){
  var polys=[];
  function addP(rs){var q=rs.map(function(r){return r.map(function(p){return[PX(p[0]),PY(p[1])]})}),a=[1e9,-1e9,1e9,-1e9];
    q.forEach(function(r){r.forEach(function(p){a[0]=Math.min(a[0],p[0]);a[1]=Math.max(a[1],p[0]);a[2]=Math.min(a[2],p[1]);a[3]=Math.max(a[3],p[1])})});polys.push({q:q,b:a})}
  LOTS.forEach(function(l){addP(l.rings)});RAW_BLD.forEach(function(b){addP(rings(b.g))});ACAD.forEach(function(b){addP(b.rs)});addP(rings(AZ.stadium));addP(rings(HAY));WATER.P.forEach(function(r){addP(r.rs)});
  function inside(x,y){for(var k=0;k<polys.length;k++){var P=polys[k],b=P.b;if(x<b[0]||x>b[1]||y<b[2]||y>b[3])continue;
    for(var m=0;m<P.q.length;m++){var r=P.q[m],c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){
      if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c}if(c)return true}}return false}
  return inside}
var INSIDE=null,HOCC={};

/* the town: OpenStreetMap building footprints as small grey rotated blocks, a few with a notched corner */
function housesLayer(g){
  var AL="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",D=HOUSES,n=Math.floor(D.length/7),d="",ins=INSIDE;
  function v(i,k){return AL.indexOf(D[i*7+k])}
  for(var i=0;i<n;i++){
    var cx=-300+2*(v(i,0)<<6|v(i,1)),cy=2550-2*(v(i,2)<<6|v(i,3)),X=cx*0.72,Y=-cy;
    if(cx<EXT.x0||cx>EXT.x1||cy<EXT.y0||cy>BANK(cx)||ins(X,Y))continue;
    var w=v(i,4)*1.5*0.9+2,h=v(i,5)*1.5*0.9+2,a=v(i,6)/64*Math.PI,ca=Math.cos(a),sa=-Math.sin(a),
      r=((i*2654435761)>>>0)/4294967296,P;
    function T(x,y){return[X+x*ca-y*sa,Y+x*sa+y*ca]}
    if(r<.4){var nw=w*(.3+.25*((r*97)%1)),nh=h*(.3+.25*((r*57)%1)),q=Math.floor(r*10)%4,sx=q&1?1:-1,sy=q&2?1:-1,hw=w/2,hh=h/2;
      P=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]];
      var cxn=sx*hw,cyn=sy*hh,idx=P.findIndex(function(p){return p[0]===cxn&&p[1]===cyn});
      P.splice(idx,1,[cxn-sx*nw,cyn],[cxn-sx*nw,cyn-sy*nh],[cxn,cyn-sy*nh])}
    else P=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
    d+="M"+P.map(function(p){var t=T(p[0],p[1]);return t[0].toFixed(1)+" "+t[1].toFixed(1)}).join("L")+"Z";
    var R=Math.max(w,h)/2;for(var ox=-R;ox<=R;ox+=8)for(var oy=-R;oy<=R;oy+=8)HOCC[Math.round((X+ox)/8)+","+Math.round((Y+oy)/8)]=1}
  el("path",{d:d,class:"hse"},g)}
function scatterTrees(g){
  var seed=11;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
  var segs=[];ROADS.forEach(function(r){r.rs.forEach(function(p){for(var i=1;i<p.length;i++)segs.push([PX(p[i-1][0]),PY(p[i-1][1]),PX(p[i][0]),PY(p[i][1])])})});
  var inside=INSIDE;
  function nearRoad(x,y,d){for(var i=0;i<segs.length;i++){var s=segs[i];
    if(x<Math.min(s[0],s[2])-d||x>Math.max(s[0],s[2])+d||y<Math.min(s[1],s[3])-d||y>Math.max(s[1],s[3])+d)continue;
    var dx=s[2]-s[0],dy=s[3]-s[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((x-s[0])*dx+(y-s[1])*dy)/L)):0;
    if(Math.hypot(x-s[0]-t*dx,y-s[1]-t*dy)<d)return true}return false}
  var out={tg1:"",tg2:"",tp:"",ty:"",to:"",tr:"",tb:""};
  function fall(x,y){var v=rnd()+Math.sin(x*.02+y*.015)*.18;return v<.34?"tg1":v<.5?"tg2":v<.68?"ty":v<.86?"to":v<.96?"tr":"tb"}
  function blob(x,y,r,m){   /* lobed crown: m lobes with ragged radii, joined by smooth curves */
    var rot=rnd()*6.283,P=[];for(var i=0;i<m;i++){var a=rot+i*6.283/m+(rnd()-.5)*.5,q=r*(.72+.5*rnd());P.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}
    function mid(a,b){return[(a[0]+b[0])/2,(a[1]+b[1])/2]}
    var f=function(p){return p[0].toFixed(1)+" "+p[1].toFixed(1)},d="M"+f(mid(P[m-1],P[0]));
    for(var j=0;j<m;j++)d+="Q"+f(P[j])+" "+f(mid(P[j],P[(j+1)%m]));return d+"Z"}
  function pine(x,y,h){var w=h*(.26+.1*rnd()),f=function(a,b){return(x+a).toFixed(1)+" "+(y+b).toFixed(1)};   /* skinny conifer: pointed tip, narrow base */
    return"M"+f(0,-h)+"Q"+f(w,-h*.1)+" "+f(w*.9,h*.55)+"Q"+f(0,h*.85)+" "+f(-w*.9,h*.55)+"Q"+f(-w,-h*.1)+" "+f(0,-h)+"Z"}
  for(var gx=PX(EXT.x0)+8;gx<PX(EXT.x1);gx+=26)for(var gy=-EXT.y1+8;gy<-EXT.y0;gy+=26){
    var x=gx+(rnd()-.5)*22,y=gy+(rnd()-.5)*22,n1=(Math.sin(x*.011)+Math.cos(y*.013)+Math.sin((x+y)*.007))/3,n2=Math.sin(x*.037+y*.021)*Math.cos(y*.031-x*.017),
      t=(n1+1)/2*.65+(n2+1)/2*.35;
    if(rnd()>Math.max(0,Math.min(.95,(t-.3)*2.8)))continue;   /* clumps with clearings, so the edges of the woods are ragged */
    var e=elevAt(x/KX,-y),pp=Math.max(.08,Math.min(.9,(e-138)/45)),u=rnd(),kind=u<pp?"p":rnd()<.45?"o":rnd()<.65?"c":"m",
      r=kind==="p"?6.5+rnd()*5:kind==="o"?8+rnd()*5:kind==="m"?5+rnd()*3:4.5+rnd()*3.5,ex=kind==="p"?r*.5:r;
    if(-y>BANK(x/KX)||HOCC[Math.round(x/8)+","+Math.round(y/8)]||nearRoad(x,y,ex+7)||inside(x,y)||inside(x+ex,y)||inside(x-ex,y)||inside(x,y+r)||inside(x,y-r))continue;
    if(kind==="p")out.tp+=pine(x,y,r*1.5);
    else if(kind==="o")out[fall(x,y)]+=blob(x,y,r,8);
    else if(kind==="m")out[fall(x,y)]+=blob(x,y,r,5);
    else out[fall(x,y)]+="M"+(x-r).toFixed(0)+" "+y.toFixed(0)+"a"+r.toFixed(1)+" "+r.toFixed(1)+" 0 1 0 "+(2*r).toFixed(1)+" 0a"+r.toFixed(1)+" "+r.toFixed(1)+" 0 1 0 -"+(2*r).toFixed(1)+" 0";
  }
  for(var c in out)if(out[c])el("path",{d:out[c],class:c},g);
}

/* ---------- map ---------- */
function build(){
  svg.innerHTML="";
  el("rect",{x:-3000,y:-4000,width:9000,height:7000,class:"bg"},svg);
  var rel=buildRelief();
  if(rel)el("image",{href:rel,x:PX(EXT.x0),y:-EXT.y1,width:PX(EXT.x1-EXT.x0),height:EXT.y1-EXT.y0,preserveAspectRatio:"none",class:"relief"},svg);
  INSIDE=mkInside();HOCC={};housesLayer(el("g",{class:"houses"},svg));
  el("path",{d:pathOf(drings(PATHS)).replace(/Z/g,""),class:"fpath"},svg);
  var gw=el("g",{class:"water"},svg);
  var defs=el("defs",{},svg);wavePat=el("pattern",{id:"wv",width:16,height:9,patternUnits:"userSpaceOnUse"},defs);
  el("path",{d:"M0 4.5q4-3.2 8 0t8 0",fill:"none",stroke:"#8DB2B8","stroke-width":.9,"stroke-opacity":.7},wavePat);
  WATER.P.forEach(function(r){var d=pathOf(r.rs);el("path",{d:d,class:"wsh1"},gw);el("path",{d:d,class:"wsh2"},gw)});
  WATER.P.forEach(function(r){var d=pathOf(r.rs);el("path",{d:d,class:"wp"},gw);el("path",{d:d,class:"wwave",fill:"url(#wv)"},gw)});
  WATER.L.forEach(function(l){el("path",{d:pathOf(l.rs).replace(/Z/g,""),class:"wl"},gw)});
  var gc=el("g",{class:"cs"},svg),gi=el("g",{},svg);
  [2,1].forEach(function(t){ROADS.filter(function(r){return r.t===t}).forEach(function(r){var d=pathOf(r.rs).replace(/Z/g,"");
    el("path",{d:d,class:"rcase t"+t},gc);el("path",{d:d,class:"road t"+t},gi)})});
  scatterTrees(el("g",{class:"trees"},svg));
  var ga=el("g",{class:"az"},svg);
  AZ.paths.filter(function(p){return p.t===3}).forEach(function(p){el("path",{d:pathOf(rings(p.g)).replace(/Z/g,""),class:"fp"},ga)});
  var rd="M"+ROUTE.slice(1).map(function(p){return PX(p[0]).toFixed(1)+" "+PY(p[1])}).join("L"),bd="M"+PX(BR.x1).toFixed(1)+" "+PY(BR.y1)+"L"+PX(BR.x2).toFixed(1)+" "+PY(BR.y2);
  el("path",{d:rd,class:"rcasing"},ga);el("path",{d:bd,class:"brcase"},ga);el("path",{d:rd,class:"route"},ga);el("path",{d:bd,class:"bridge"},ga);
  var gb=el("g",{id:"bldg"},svg);
  BLD.forEach(function(b){var p=el("path",{d:b.d,class:"bld"},gb);
    if(DEST.some(function(d){return d.id===b.k})){p.classList.add("hit");p.addEventListener("click",function(){if(!moved)pickDest(b.k)})}});
  var gv=el("g",{id:"ven"},svg);VEN.forEach(function(v){el("path",{d:v.d,class:"vfoot"},gv)});
  gLots=el("g",{id:"lots"},svg);
  LOTS.forEach(function(l){
    var g=el("g",{class:"lot k-"+l.kind,role:"button",tabindex:"0","data-id":l.id,
      "aria-label":l.name+". "+kindLine(l)+". "+l.cost+(l.costNote?", "+l.costNote:"")},gLots);
    el("path",{d:l.d,class:"poly",fill:colorOf(l)},g);
    g.addEventListener("click",function(){if(!moved)openLot(l.id)});
    g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();openLot(l.id)}});
    l.g=g;
  });
  (function(){var X0=PX(EXT.x0),X1=PX(EXT.x1),Y0=-EXT.y1,Y1=-EXT.y0,bk="";
    for(var x=EXT.x0;x<=EXT.x1;x+=40)bk+="L"+PX(x).toFixed(1)+" "+(-BANK(x)).toFixed(1);
    bk+="L"+X1+" "+(-BANK(EXT.x1));
    el("path",{d:"M-3000 -4000H6000V3000H-3000Z M"+X0+" "+(-BANK(EXT.x0))+bk+"V"+Y1+"H"+X0+"Z","fill-rule":"evenodd",class:"outside"},svg);
    el("path",{d:"M"+X0+" "+(-BANK(EXT.x0))+bk+"V"+Y1+"H"+X0+"Z",class:"neat"},svg)})();
  var gp=el("g",{},svg);vp=[];
  VEN.forEach(function(v){var g=el("g",{class:"vpin",role:"button",tabindex:"0","aria-label":"Find parking near "+v.name},gp);
    el("circle",{r:17,class:"vc"},g);el("text",{class:"vem"},g).textContent=v.emo;
    el("text",{y:v.up?-27:32,class:"vname"},g).textContent=v.name;el("text",{y:v.up?-41:46,class:"vsub"},g).textContent=v.desc;
    g.addEventListener("click",function(){if(!moved)pickDest(v.id)});
    g.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pickDest(v.id)}});
    vp.push({g:g,x:PX(v.cx),y:PY(v.cy)})});
  gRank=el("g",{},svg);gStar=el("g",{},svg);
  var gt=el("g",{class:"labels"},svg);
  Object.keys(ROADNAME).forEach(function(n){var o=ROADNAME[n],a=o.a*180/Math.PI;if(a>90)a-=180;if(a<-90)a+=180;
    var t=el("text",{x:o.x,y:o.y,class:"rname",transform:"rotate("+a.toFixed(1)+" "+o.x.toFixed(1)+" "+o.y.toFixed(1)+")"},gt);t.textContent=shortRoad(n);roadLabels.push({t:t,len:o.len,n:shortRoad(n).length,m:o.t===1})});
  BLD.forEach(function(b){if(b.k==="Matt Knight Arena")return;var t=el("text",{x:PX(b.cx),y:PY(b.cy),class:"lm"},gt);t.textContent=b.lab||(b.k==="Knight Campus 1"?"Knight Campus":b.k);bldLabels.push({t:t,a:!!b.acad,x:PX(b.cx),y:PY(b.cy),n:t.textContent.length,m:ORDER.indexOf(b.k)<6&&ORDER.indexOf(b.k)>=0})});
  (function(){var t=el("text",{x:PX(1600),y:PY(1743),class:"lm wn"},gt);t.textContent="Willamette River";bldLabels.push({t:t,m:true})})();
  (function(){var a=Math.atan2(-(BR.y2-BR.y1),(BR.x2-BR.x1)*KX)*180/Math.PI,mx=PX((BR.x1+BR.x2)/2),my=PY((BR.y1+BR.y2)/2);if(a>90)a-=180;if(a<-90)a+=180;
    var t=el("text",{x:mx,y:my,class:"lm",transform:"rotate("+a.toFixed(1)+" "+mx.toFixed(1)+" "+my.toFixed(1)+") translate(0 -14)"},gt);t.textContent="Footbridge";bldLabels.push({t:t,m:false})})();
  LOTS.forEach(function(l){if(!l.tag)return;var t=el("text",{x:PX(l.cx),y:PY(l.cy),class:"lid"+(l.kind==="no"?" dimid":"")},gt);t.textContent=l.tag;var zl=ZL[l.zone];if(zl&&/^permit[AB]/.test(l.kind)){var ts=document.createElementNS("http://www.w3.org/2000/svg","tspan");ts.setAttribute("class","lz");ts.setAttribute("x",PX(l.cx));ts.setAttribute("dy","1.05em");ts.textContent=zl;t.appendChild(ts)}lotLabels.push({t:t,l:l})});
  paint();
}
function paint(){
  LOTS.forEach(function(l){
    var vis=state.filter==="all"||l.kind===state.filter||(state.filter==="permit"&&/^permit/.test(l.kind));
    l.g.classList.toggle("dim",!vis);
    l.g.classList.toggle("sel",state.sel===l.id);
    l.g.classList.toggle("rk",!!state.ranks[l.id]);
  });
  var top=LOTS.filter(function(l){return state.sel===l.id||state.ranks[l.id]});top.forEach(function(l){gLots.appendChild(l.g)});
  gRank.innerHTML="";gStar.innerHTML="";rk=[];
  LOTS.forEach(function(l){var r=state.ranks[l.id];if(!r)return;
    var g=el("g",{},gRank);el("circle",{r:15,class:"rk-dot"},g);el("text",{y:7,class:"rk-n"},g).textContent=r;rk.push({g:g,x:PX(l.cx),y:PY(l.cy)})});
  if(state.dest){var d=state.dest,g=el("g",{},gStar);el("path",{d:"M0 -19 L6 -7 L19 -6 L9 3 L12 17 L0 10 L-12 17 L-9 3 L-19 -6 L-6 -7 Z",class:"dest-star"},g);rk.push({g:g,x:PX(d.cx),y:PY(d.cy)})}
  place();
}
var rk=[];
function place(){var u=U();vp.forEach(function(o){o.g.setAttribute("transform","translate("+o.x.toFixed(1)+" "+o.y.toFixed(1)+") scale("+u.toFixed(3)+")")});rk.forEach(function(o){o.g.setAttribute("transform","translate("+o.x.toFixed(1)+" "+o.y.toFixed(1)+") scale("+u.toFixed(3)+")")})}
var U=function(){var r=svg.getBoundingClientRect();return vb.w/Math.max(1,r.width)};

/* scale bar (feet / miles) */
function scaleBar(u){
  var ftPx=u*1.11*3.28084,steps=[50,100,200,500,1000,1320,2640,5280],best=steps[0];
  steps.forEach(function(s){if(s/ftPx<=110)best=s});
  var bar=$("#scale");if(!bar)return;bar.firstChild.style.width=(best/ftPx).toFixed(0)+"px";
  bar.lastChild.textContent=best>=1320?(best===1320?"1/4 mi":best===2640?"1/2 mi":"1 mi"):best+" ft";
}
/* edge arrows toward off-screen places */
var TARGETS=[
 {id:"Autzen",t:"Autzen Stadium",s:"via the footbridge",x:PX(2150),y:PY(2320),go:function(){pickDest("Autzen")}},
 {id:"bridge",t:"Footbridge",s:"",x:PX(BR.x1),y:PY(BR.y1),go:function(){openBridge()}},
 {id:"Hayward Field",t:"Hayward Field",s:"track & field",x:PX(1920),y:PY(700),go:function(){pickDest("Hayward Field")}},
 {id:"Matt Knight Arena",t:"Knight Arena",s:"basketball",x:PX(arenaB.cx),y:PY(arenaB.cy),go:function(){pickDest("Matt Knight Arena")}}
];
var arrowBox=$("#arrows");
TARGETS.forEach(function(o){var b=document.createElement("button");b.type="button";b.className="aw";b.hidden=true;
  b.innerHTML='<span class="ar"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 10h12M10 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="tx"><b>'+esc(o.t)+'</b><small>'+esc(o.s)+'</small></span>';
  b.setAttribute("aria-label",o.t+(o.s?", "+o.s:"")+", off screen. Tap to see it.");b.onclick=o.go;o.el=b;arrowBox.appendChild(b)});
function arrows(){
  var r=svg.getBoundingClientRect(),W=r.width,H=r.height,bottom=H;
  if(!sheet.hidden){bottom=Math.max(120,Math.min(H,sheet.getBoundingClientRect().top-r.top))}
  var placed=[];
  if(!sheet.hidden){TARGETS.forEach(function(o){o.el.hidden=true});return}
  TARGETS.forEach(function(o){
    var sx=(o.x-vb.x)/vb.w*W,sy=(o.y-vb.y)/vb.h*H;
    if(sx>16&&sx<W-16&&sy>16&&sy<bottom-16){o.el.hidden=true;return}
    var cx=W/2,cy=bottom/2,dx=sx-cx,dy=sy-cy,kx=Math.abs(dx)>0.01?(W/2-58)/Math.abs(dx):1e9,ky=Math.abs(dy)>0.01?(bottom/2-22)/Math.abs(dy):1e9,k=Math.min(kx,ky);
    var px=cx+dx*k,py=cy+dy*k;
    if(px>W-130&&py>bottom-150)py=bottom-150;
    for(var n=0;n<8;n++){var hit=placed.some(function(q){return Math.abs(px-q[0])<112&&Math.abs(py-q[1])<34});if(!hit)break;py+=(py+36<bottom-24)?36:-72}
    placed.push([px,py]);
    o.el.hidden=false;o.el.style.left=px.toFixed(0)+"px";o.el.style.top=py.toFixed(0)+"px";
    o.el.firstChild.firstChild.style.transform="rotate("+(Math.atan2(dy,dx)*180/Math.PI).toFixed(0)+"deg)";
  });
}
/* view */
var vb={x:0,y:0,w:1400,h:900},moved=false,MINW=170;
function maxW(){return Math.max(2380,1840/Math.max(.3,aspect()))}
function aspect(){var r=svg.getBoundingClientRect();return r.height/Math.max(1,r.width)}
function apply(){
  var mx0=PX(EXT.x0)-120,mx1=PX(EXT.x1)+120,my0=-EXT.y1-120,my1=-EXT.y0+120;
  vb.x=vb.w>=mx1-mx0?(mx0+mx1-vb.w)/2:Math.max(mx0,Math.min(mx1-vb.w,vb.x));vb.y=vb.h>=my1-my0?(my0+my1-vb.h)/2:Math.max(my0,Math.min(my1-vb.h,vb.y));
  svg.setAttribute("viewBox",vb.x.toFixed(1)+" "+vb.y.toFixed(1)+" "+vb.w.toFixed(1)+" "+vb.h.toFixed(1));
  var u=U(),s=svg.style;
  s.setProperty("--u",u.toFixed(4));
  var w1=Math.max(11,3.4*u),w2=Math.max(7,2.2*u),c=Math.max(2,.9*u);
  s.setProperty("--w1",w1.toFixed(2));s.setProperty("--w2",w2.toFixed(2));s.setProperty("--c1",(w1+2*c).toFixed(2));s.setProperty("--c2",(w2+2*c).toFixed(2));
  lotLabels.forEach(function(o){var need=o.l.tag.length*9.5+8;o.t.style.display=(Math.max(o.l.bw,o.l.bh)/u>=need*0.9&&Math.min(o.l.bw,o.l.bh)/u>=8)?"":"none"});
  roadLabels.forEach(function(o){o.t.style.display=(o.len/u>=o.n*8.5+10&&(o.m||u<2.6))?"":"none"});
  var seen=[];   /* academic labels yield to anything already shown, so names never pile up */
  bldLabels.slice().sort(function(p,q){return (q.m?1:0)-(p.m?1:0)||(p.a?1:0)-(q.a?1:0)}).forEach(function(o){
    var on=u<(o.m?3:o.a?1.15:1.7);
    if(on&&o.x!==undefined){var w=o.n*6.6*u,h=13*u;
      if(o.a&&seen.some(function(r){return Math.abs(o.x-r[0])<(w+r[2])/2&&Math.abs(o.y-r[1])<(h+r[3])/2}))on=false;
      else seen.push([o.x,o.y,w,h])}
    o.t.style.display=on?"":"none"});
  if(wavePat)wavePat.setAttribute("patternTransform","scale("+u.toFixed(4)+")");
  place();scaleBar(u);arrows();
}
function fit(w,cx,cy){w=Math.max(MINW,Math.min(maxW(),w));vb.w=w;vb.h=w*aspect();vb.x=cx-vb.w/2;vb.y=cy-vb.h/2;apply()}
function home(){fit(1100,PX(1900),PY(1000))}
function zoomAt(px,py,f){var r=svg.getBoundingClientRect();var sx=vb.x+(px-r.left)/r.width*vb.w,sy=vb.y+(py-r.top)/r.height*vb.h;
  var nw=Math.max(MINW,Math.min(maxW(),vb.w*f));f=nw/vb.w;vb.x=sx-(sx-vb.x)*f;vb.y=sy-(sy-vb.y)*f;vb.w=nw;vb.h=nw*aspect();apply()}
var ptrs={},startPt=null;
svg.addEventListener("pointerdown",function(e){ptrs[e.pointerId]={x:e.clientX,y:e.clientY};moved=false;startPt={x:e.clientX,y:e.clientY}});
svg.addEventListener("pointermove",function(e){
  var p=ptrs[e.pointerId];if(!p)return;var ids=Object.keys(ptrs);
  if(ids.length===1){
    var dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!moved&&Math.hypot(e.clientX-startPt.x,e.clientY-startPt.y)<7)return;
    if(!moved){moved=true;try{svg.setPointerCapture(e.pointerId)}catch(_){}}
    var r=svg.getBoundingClientRect();vb.x-=dx/r.width*vb.w;vb.y-=dy/r.height*vb.h;apply();
    p.x=e.clientX;p.y=e.clientY;
  }else if(ids.length===2){
    moved=true;var a=ptrs[ids[0]],b=ptrs[ids[1]];
    var d0=Math.hypot(a.x-b.x,a.y-b.y);
    p.x=e.clientX;p.y=e.clientY;
    var d1=Math.hypot(a.x-b.x,a.y-b.y);
    if(d0>0&&d1>0)zoomAt((a.x+b.x)/2,(a.y+b.y)/2,d0/d1);
  }
});
function up(e){delete ptrs[e.pointerId];if(Object.keys(ptrs).length===0)setTimeout(function(){moved=false},0)}
svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
svg.addEventListener("wheel",function(e){e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY>0?1.15:1/1.15)},{passive:false});
svg.addEventListener("click",function(e){if(!moved&&!e.target.closest(".lot")&&!sheet.hidden&&state.sel){closeSheet()}});
$("#zin").onclick=function(){var r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1/1.4)};
$("#zout").onclick=function(){var r=svg.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,1.4)};
$("#zreset").onclick=function(){state.dest=null;state.ranks={};setDestLabel();paint();home()};
window.addEventListener("resize",function(){vb.h=vb.w*aspect();apply()});

/* ---------- sheet ---------- */
var sheet=$("#sheet"),shBody=$("#shBody");
function openSheet(o){
  $("#shBadge").innerHTML=o.badge||"";$("#shTitle").textContent=o.title;$("#shSub").textContent=o.sub||"";
  shBody.innerHTML=o.html;shBody.scrollTop=0;sheet.hidden=false;$("#app").classList.add("sheet-open");arrows();$("#shClose").focus({preventScroll:true});
  shBody.querySelectorAll("[data-lot]").forEach(function(b){b.onclick=function(){openLot(b.getAttribute("data-lot"))}});
  shBody.querySelectorAll("[data-dest]").forEach(function(b){b.onclick=function(){pickDest(b.getAttribute("data-dest"))}});
  var clr=shBody.querySelector("[data-clear]");if(clr)clr.onclick=function(e){e.preventDefault();$("#zreset").onclick();closeSheet()};
}
function closeSheet(){sheet.hidden=true;$("#app").classList.remove("sheet-open");state.sel=null;paint();arrows()}
$("#shClose").onclick=closeSheet;
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!sheet.hidden)closeSheet()});

function badgeHTML(l){return '<div class="badge" style="background:'+colorOf(l)+';color:#2B2116">'+esc(l.tag||"–")+'</div>'}
function navURL(q,m){return "https://www.google.com/maps/dir/?api=1&travelmode="+(m||"driving")+"&destination="+encodeURIComponent(q)}
function appleURL(q,m){return "https://maps.apple.com/?dirflg="+(m||"d")+"&daddr="+encodeURIComponent(q)}
function frameLot(l,keepZoom){var u=aspect();var w=keepZoom?vb.w:Math.min(vb.w,520);vb.w=Math.max(MINW,w);vb.h=vb.w*u;vb.x=PX(l.cx)-vb.w/2;vb.y=PY(l.cy)-vb.h*0.17;apply()}

function openLot(id){
  var l=byId(id);state.sel=id;paint();
  var h="";
  if(l.kind==="no"){
    h+='<div class="check stop"><b>Not open to day visitors.</b> '+esc(l.check)+'</div>';
  }else{
    h+='<div class="price"><b>'+esc(l.cost)+'</b><span>'+esc(l.costNote||"")+'</span></div>';
    h+='<div class="go"><a class="btn" target="_blank" rel="noopener" href="'+navURL(l.nav)+'">Navigate</a><a class="btn alt" target="_blank" rel="noopener" href="'+appleURL(l.nav)+'">Apple Maps</a></div>';
    h+='<p class="navnote">Directions go to '+esc(l.navLabel)+'. Look for the lot number on the sign at the entrance.</p>';
    if(l.check)h+='<div class="check">'+esc(l.check)+'</div>';
    h+='<h3>How to pay</h3><ol class="steps">'+l.pay.map(function(s){return "<li>"+esc(s)+"</li>"}).join("")+"</ol>";
  }
  h+='<h3>Details</h3><dl class="facts">'+l.facts.map(function(f){return "<dt>"+esc(f[0])+"</dt><dd>"+esc(f[1])+"</dd>"}).join("")+"</dl>";
  if(/^permit/.test(l.kind))h+='<div class="linkrow"><a target="_blank" rel="noopener" href="'+PORTAL+'">Buy day permit</a></div>';
  if(l.kind==="hourly")h+='<div class="linkrow"><a target="_blank" rel="noopener" href="'+AMP+'">Pay online (AMP)</a></div>';
  h+='<p class="src">Outline, zone and space count: UO campus map. Rates: UO Transportation Services, read Dec 1, 2026. Posted signs always win.</p>';
  openSheet({badge:badgeHTML(l),title:l.name,sub:kindLine(l),html:h});
  frameLot(l,false);
}

function rowHTML(l,rank,dest){
  var walk=dest?' &middot; about '+walkMin(dest,l)+(dest.leg?' min walk to the '+(dest.goal||'stadium'):' min walk'):'';
  return '<button class="row" type="button" data-lot="'+esc(l.id)+'">'+(rank?'<span class="rank">'+rank+'</span>':'')+badgeHTML(l)+
   '<span class="t"><b>'+esc(l.name)+'</b><span>'+esc(kindLine(l))+' &middot; '+esc(l.cost)+walk+'</span></span><span aria-hidden="true">&rsaquo;</span></button>';
}
$("#btnList").onclick=function(){
  var G=function(k){return function(l){return l.kind===k}},Z=function(z){return function(l){return l.zone===z}};
  var groups=[[G("garage"),"Garages"],[G("hourly"),"Pay by the hour, $3 / hour"],
    [Z("A-North"),"Zone A, North, $12"],[Z("A-Central"),"Zone A, Central, $12"],[Z("A-Mid"),"Zone A, Mid, $12"],
    [Z("B-North"),"Zone B, North, $8"],[Z("B-East"),"Zone B, East, $8"],[Z("B-South"),"Zone B, South, $8"],[Z("B-West"),"Zone B, West, $8"],
    [G("permitC"),"Day permit, Zone C, $5"],[G("no"),"Permit holders only"]],h="";
  groups.forEach(function(g){
    var ls=LOTS.filter(function(l){return g[0](l)&&(l.kind!=="no"||g[1]==="Permit holders only")}).sort(function(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true})});
    if(ls.length)h+="<h3>"+g[1]+"</h3>"+ls.map(function(l){return rowHTML(l)}).join("");
  });
  openSheet({title:"All lots",sub:LOTS.length+" lots on UO's official map",html:h});
};

/* destinations */
function meters(d,l){return Math.hypot((d.cx-l.cx)*0.80,(d.cy-l.cy)*1.11)}
function walkMin(d,l){return Math.max(1,Math.round((meters(d,l)*1.3+(d.leg||0))/80))}   /* straight line x1.3 for streets, 80 m/min */
function nearest(d,n){
  var pool=LOTS.filter(function(l){return visitorOK(l)&&(state.filter==="all"||l.kind===state.filter||(state.filter==="permit"&&/^permit/.test(l.kind)))});
  return pool.slice().sort(function(a,b){return meters(d,a)-meters(d,b)}).slice(0,n);
}
function setDestLabel(){
  $("#destName").textContent=state.dest?(state.dest.short||state.dest.name):"Where are you going?";
  $("#destSmall").textContent=state.dest?"Showing the 3 closest lots. Tap to change.":"Pick a destination for the closest lots";
}
function destRow(d){return '<button class="row" type="button" data-dest="'+esc(d.id)+'"><span class="t"><b>'+esc(d.name)+'</b></span><span aria-hidden="true">&rsaquo;</span></button>'}
function destList(q){
  q=q.trim().toLowerCase().replace(/[^a-z0-9 ]/g," ");var toks=q.split(/\s+/).filter(Boolean),h="";
  if(!toks.length){
    [["Venues",function(d){return d.v}],["Popular buildings",function(d){return !d.v&&!d.acad}],["More buildings, A to Z",function(d){return d.acad&&!d.v}]].forEach(function(g){
      var xs=DEST.filter(g[1]);if(xs.length)h+="<h3>"+g[0]+"</h3>"+xs.map(destRow).join("")});
    return h}
  var xs=DEST.filter(function(d){var hay=(d.name+" "+(d.short||"")+" "+d.id+" "+d.kw).toLowerCase().replace(/[^a-z0-9 ]/g," ");return toks.every(function(t){return hay.indexOf(t)>-1})});
  xs.sort(function(a,b){return (b.v?1:0)-(a.v?1:0)});
  return xs.length?xs.map(destRow).join(""):'<p class="navnote">No match. Try part of a name, like "law", "music" or "library".</p>';
}
$("#btnDest").onclick=function(){
  var h='<input id="dq" class="dq" type="search" placeholder="Search buildings and venues" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search for a building or venue">';
  if(state.dest)h+='<div class="linkrow"><a href="#" data-clear>Clear destination</a></div>';
  h+='<div id="dl"></div>';
  openSheet({title:"Where are you going?",sub:"We rank lots by walking distance from the building",html:h});
  var dl=$("#dl"),dq=$("#dq");
  function show(){dl.innerHTML=destList(dq.value);dl.querySelectorAll("[data-dest]").forEach(function(b){b.onclick=function(){pickDest(b.getAttribute("data-dest"))}})}
  dq.addEventListener("input",show);show();
};
function pickDest(id){
  var d=DEST.filter(function(x){return x.id===id})[0];state.dest=d;state.ranks={};
  var top=nearest(d,3);top.forEach(function(l,i){state.ranks[l.id]=i+1});
  setDestLabel();state.sel=null;paint();
  var xs=[PX(d.cx)].concat(top.map(function(l){return PX(l.cx)})),ys=[PY(d.cy)].concat(top.map(function(l){return PY(l.cy)}));
  if(d.leg){xs.push(PX(BR.x2));ys.push(PY(BR.y2))}
  var minx=Math.min.apply(null,xs),maxx=Math.max.apply(null,xs),miny=Math.min.apply(null,ys),maxy=Math.max.apply(null,ys);
  var asp=aspect(),w=Math.max(380,(maxx-minx)+140);w=Math.max(w,((maxy-miny)+120)/(asp*0.34));
  fit(w,(minx+maxx)/2,0);vb.y=miny-70*(vb.w/700);apply();
  var h='<p class="navnote">Closest visitor lots to '+esc(d.short||d.name)+(d.leg?' by way of the footbridge':'')+'. Walk times are straight-line distance plus a street allowance, not a measured route.</p>'+top.map(function(l,i){return rowHTML(l,i+1,d)}).join("");
  if(d.leg)h+='<h3>Walking to the game</h3><ol class="steps"><li>Park in one of the lots above.</li><li>Walk to the Frohnmayer (Autzen) Footbridge on the north edge of campus.</li><li>Cross the Willamette River into Alton Baker Park. Bicycles share the bridge.</li><li>Follow the path to the '+(d.goal||'stadium')+', about '+Math.round((d.leg-0)/80)+' more minutes on foot from the south end of the bridge.</li></ol><p class="navnote">The dashed yellow line on the map is that route. After games the bridge is crowded. Posted signs and event-day rules override this map.</p>';
  h+='<div class="go"><a class="btn alt" style="flex:1" target="_blank" rel="noopener" href="'+navURL(d.nav,d.walk?"walking":"driving")+'">'+(d.walk?'Walking directions to the footbridge':'Directions to '+esc(d.short||d.name))+'</a></div>';
  openSheet({title:"Park near "+(d.short||d.name),sub:"Closest 3 lots",html:h});
  state.sel=null;paint();
}

function openBridge(){
  var mx=PX((BR.x1+BR.x2)/2),my=PY((BR.y1+BR.y2)/2);
  state.sel=null;paint();
  var h='<p class="navnote">The Frohnmayer Bridge, known to everyone as the Autzen Footbridge, carries walkers and bicycles across the Willamette River from the north edge of campus into Alton Baker Park. From the far end a path leads to Autzen Stadium: about '+Math.round(ROUTE_M/80)+' minutes on foot from the south end of the bridge, estimated from the mapped path.</p>'+
   '<div class="go"><a class="btn" target="_blank" rel="noopener" href="'+navURL(geo(BR.x1,BR.y1),"walking")+'">Walk here</a><a class="btn alt" target="_blank" rel="noopener" href="'+appleURL(geo(BR.x1,BR.y1),"w")+'">Apple Maps</a></div>'+
   '<div class="go"><button class="btn alt" style="flex:1" type="button" data-dest="Autzen">Closest lots to the bridge</button></div>'+
   '<dl class="facts"><dt>Length</dt><dd>About 667 ft</dd><dt>Width</dt><dd>About 14 ft, shared with bicycles</dd><dt>Opened</dt><dd>1970, for a football game</dd></dl>'+
   '<p class="src">Bridge and path geometry: OpenStreetMap contributors. Walk time is an estimate.</p>';
  openSheet({badge:'<div class="badge" style="background:var(--yellow);color:#2E3B2B">\uD83D\uDEB6</div>',title:"Footbridge",sub:"Walk to the stadium",html:h});
  fit(620,mx+60,0);vb.y=my-vb.h*0.3;apply();
}

/* chips */
var CH=[["all","All",null],["garage","Garages","var(--garage)"],["hourly","Pay by hour","var(--hourly)"],["permitA","Zone A $12","var(--zA)"],["permitB","Zone B $8","var(--zB)"],["permitC","Zone C $5","var(--zC)"]];
var chips=$("#chips");
CH.forEach(function(c){
  var b=document.createElement("button");b.type="button";b.className="chip";b.setAttribute("aria-pressed",c[0]==="all"?"true":"false");b.dataset.f=c[0];
  b.innerHTML=(c[2]?'<i style="background:'+c[2]+'"></i>':'')+esc(c[1]);
  b.onclick=function(){state.filter=c[0];chips.querySelectorAll(".chip").forEach(function(x){x.setAttribute("aria-pressed",x.dataset.f===c[0]?"true":"false")});
    if(state.dest){state.ranks={};nearest(state.dest,3).forEach(function(l,i){state.ranks[l.id]=i+1})}paint()};
  chips.appendChild(b);
});
