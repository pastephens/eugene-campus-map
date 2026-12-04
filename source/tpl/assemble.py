import re,json
v1=open('src/index.v1-schematic.html').read()
head=v1[:v1.index('<script>\n(function(){')]
# CSS: drop old map rules, add new
drop=('.bg','.road-edge','.road{','.rname','.wname','.pin','.lm','.dest-star','.lot')
lines=[l for l in head.split('\n') if not l.startswith(drop)]
head='\n'.join(lines)

root_new=''':root{
  --ink:#3A2A1B; --muted:#6B5A44; --paper:#F0E4C4; --panel:#FBF5E4; --line:#D9C79B;
  --green:#4A7A4E; --yellow:#FEE11A;
  --road:#FFF9E6; --roadedge:#CDB88A; --label:#4A3320; --halo:#F0E4C4; --bld:#E6D3A8; --bldedge:#A8885A;
  --garage:#F57A7A; --hourly:#FFFFBE; --zA:#38A800; --zB:#78ACEF; --zC:#FFAD4F; --no:#A9B39F; --zO:#FFBEBE; --zR:#AA66CD;
  --tp:#3F6B3C; --tg1:#6DAA3E; --tg2:#4E8F3A; --ty:#F2B72B; --to:#E58A2B; --tr:#D4543A; --tb:#B07A3E;
  --water:#C6DDDB; --wateredge:#8DB2B8;
  --warnbg:#FFF2B8; --warnink:#4F3C00; --stopbg:#FBE3E0; --stopink:#7A1B12;
  --focus:#0B5F8A;
  --display:"Lora",Georgia,serif; --script:"Cormorant Garamond","Lora",Georgia,serif;
  --body:"Lora",Georgia,"Times New Roman",serif;
}
'''
i=head.index(':root{');j=head.index('*{box-sizing')
head=head[:i]+root_new+head[j:]
head=head.replace('family=Barlow+Semi+Condensed:wght@600;700&family=Barlow:wght@400;500;600','family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600;1,700&family=Lora:wght@500;600;700')

head=head.replace('--permitA:#7A3E00; --permitB:#B35C00; --free:#6B3FA0;','--zA:#38A800; --zB:#78ACEF; --zC:#FFAD4F; --no:#A9B39F; --bld:#DDE3D8;')
head=head.replace('Schematic map of University of Oregon campus parking lots','Map of University of Oregon campus parking lots')
head=head.replace('Schematic map, not to scale. Follow posted signs.','Lots: UO campus map. Streets &copy; OpenStreetMap contributors. Follow posted signs.')
css='''
.bg{fill:var(--paper)}
.rcase{stroke:var(--roadedge);fill:none;stroke-linecap:round;stroke-linejoin:round}
.rcase.t1{stroke-width:var(--c1)} .rcase.t2{stroke-width:var(--c2)}
.road{stroke:var(--road);fill:none;stroke-linecap:round;stroke-linejoin:round}
.road.t1{stroke-width:var(--w1)} .road.t2{stroke-width:var(--w2)}
.bld{fill:var(--bld);stroke:var(--bldedge);stroke-width:calc(var(--u)*1.8px);stroke-linejoin:round}
#bldg{filter:drop-shadow(0 calc(var(--u)*3px) 0 rgba(110,80,30,.22))}
#lots{filter:drop-shadow(0 calc(var(--u)*2px) 0 rgba(60,40,10,.28))}
.tp{fill:var(--tp)}.tg1{fill:var(--tg1)}.tg2{fill:var(--tg2)}.ty{fill:var(--ty)}.to{fill:var(--to)}.tr{fill:var(--tr)}.tb{fill:var(--tb)}
.outside{fill:var(--paper);pointer-events:none}\n.neat{fill:none;stroke:#8A6B43;stroke-width:calc(var(--u)*2px);pointer-events:none}\n.relief{pointer-events:none}.fpath{fill:none;stroke:#8A7650;stroke-opacity:.38;stroke-width:.9px;vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.hse{fill:#D3CBBA;fill-opacity:.9;stroke:#BDB39D;stroke-width:.6px;vector-effect:non-scaling-stroke;pointer-events:none}\n.trees{opacity:1}\n.trees path{fill-opacity:.55;stroke:#56683A;stroke-opacity:.75;stroke-width:1.1px;vector-effect:non-scaling-stroke}
.wp{fill:var(--water);stroke:var(--wateredge);stroke-width:calc(var(--u)*1.6px);stroke-linejoin:round}
.wl{fill:none;stroke:var(--water);stroke-width:calc(var(--u)*3px);stroke-linecap:round;stroke-linejoin:round}
.wn{fill:#4C86A0;stroke:var(--water)}
.bld.hit{cursor:pointer}
.dq{position:sticky;top:0;z-index:2;width:100%;box-sizing:border-box;font:600 16px var(--body);padding:12px 14px;border:2.5px solid #4A3320;border-radius:14px;background:#fff;color:var(--ink);margin:0 0 8px}
.labels{pointer-events:none}
.rname{fill:var(--label);font:600 calc(var(--u)*12px) var(--body);letter-spacing:calc(var(--u)*.5px);text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:var(--road);stroke-width:calc(var(--u)*3px)}
.lm{fill:var(--label);font:italic 600 calc(var(--u)*12.5px) var(--body);text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:var(--halo);stroke-width:calc(var(--u)*3.5px);stroke-linejoin:round}
.lid{fill:#fff;font:700 calc(var(--u)*15px) var(--display);text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:rgba(0,0,0,.45);stroke-width:calc(var(--u)*2.5px);stroke-linejoin:round}
.lot{cursor:pointer;transition:opacity .15s}
.lot.dim{opacity:.2}
.poly{stroke:#4A3320;stroke-width:2px;vector-effect:non-scaling-stroke;stroke-linejoin:round;fill-opacity:.92}
.k-no .poly{fill-opacity:.8}
.lot.rk .poly{stroke:var(--yellow);stroke-width:4px}
.lot.sel .poly{stroke:#fff;stroke-width:4.5px}
.lot:focus-visible{outline:none}
.lot:focus-visible .poly{stroke:var(--focus);stroke-width:4px}
.rk-dot{fill:var(--yellow);stroke:var(--ink);stroke-width:3}
.rk-n{fill:var(--ink);font:700 22px var(--display);text-anchor:middle}
.dest-star{fill:var(--yellow);stroke:var(--ink);stroke-width:3}
'''
head=head.replace('</style>',css+'\n/* atlas theme: parchment, brown ink, serif lettering, sage controls */\n.top{background:#F6EDD6;color:var(--ink);border-bottom:2px solid #B79B66}\n.mark{background:var(--green);color:#fff;border-radius:50%;font:700 24px/1 var(--display)}\nh1{font:700 27px/1 var(--script);font-style:italic;letter-spacing:.2px}\n#status{color:var(--muted);font-size:12.5px}\n.pill{border-color:#8A6B43;color:#4A3320;font-weight:600;background:rgba(255,255,255,.35)}\n.pill:active{background:rgba(138,107,67,.2)}\n.st-pay,.st-free,.st-night{--sc:#C27B1A}.st-free{--sc:#3F7F44}.st-night{--sc:#8A3B2E}\n#status{display:flex;align-items:center;gap:11px;margin:0;padding:8px 14px;background:color-mix(in srgb,var(--sc) 16%,#FBF5E4);border-bottom:2px solid var(--sc);color:#2B2116;font-size:15px;line-height:1.2}\n#status .dot{flex:none;width:13px;height:13px;border-radius:50%;background:var(--sc);box-shadow:0 0 0 0 var(--sc);animation:stp 2.2s ease-out infinite}\n@keyframes stp{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--sc) 55%,transparent)}70%,100%{box-shadow:0 0 0 9px transparent}}\n#status .sm{flex:1;min-width:0}#status b{display:block;font:700 17px/1.15 var(--display)}#status small{display:block;font:600 12.5px/1.2 var(--body);color:var(--muted)}\n#status .lv{flex:none;text-align:right;font:700 11.5px/1.25 var(--body);color:var(--sc);text-transform:uppercase;letter-spacing:.4px}\n@media(prefers-reduced-motion:reduce){#status .dot{animation:none}}\n.lid .lz{font-size:.62em;font-weight:700;letter-spacing:.2px}\n#arrows .aw{min-height:30px;gap:5px;padding:0 10px 0 4px;border-width:2px;border-radius:16px;opacity:.92}#arrows .aw .ar{width:21px;height:21px;border-radius:11px}#arrows .aw .ar svg{width:13px;height:13px}#arrows .aw .tx b{font:700 12.5px/1 var(--display)}#arrows .aw .tx small{display:none}\n.dock{background:#F6EDD6;border-top:2px solid #B79B66}\n.dest,.btn{background:var(--green);border-color:#3A6040;box-shadow:0 3px 10px rgba(60,40,10,.25)}\n.dest small{color:#E4EEDD}\n.btn.alt{background:var(--panel);border-color:#8A6B43;box-shadow:none}\n.chip{border-color:var(--line);background:#FFFBEF}\n.sh-head h2{font:700 29px/1 var(--script);font-style:italic}\nh3{font-family:var(--script);font-size:17px;letter-spacing:.6px}\n.zoom button{border-color:#B79B66;box-shadow:0 2px 6px rgba(60,40,10,.22)}\n.rname{font:italic 700 calc(var(--u)*14px) var(--script);letter-spacing:calc(var(--u)*.4px)}\n.lm{font:italic 700 calc(var(--u)*15px) var(--script)}\n.wn{font:italic 700 calc(var(--u)*20px) var(--script);letter-spacing:calc(var(--u)*2px);fill:#4F7D88}\n.vname{font:italic 700 17px var(--script)}\n.vsub{font:600 11px var(--body)}\n.aw .tx b{font:italic 700 18px/1 var(--script)}\n.wsh1{fill:none;stroke:var(--water);stroke-opacity:.28;stroke-width:calc(var(--u)*18px);stroke-linejoin:round}\n.wsh2{fill:none;stroke:var(--water);stroke-opacity:.4;stroke-width:calc(var(--u)*9px);stroke-linejoin:round}\n.wwave{stroke:none}\n/* scale + compass cartouche */\n.scale{left:10px;bottom:72px;padding:8px 52px 6px 10px;background:#F6EDD6;border:2px solid #8A6B43;border-radius:4px;box-shadow:inset 0 0 0 2px #F6EDD6,inset 0 0 0 3px #B79B66,0 2px 6px rgba(60,40,10,.25);font:italic 700 13px var(--script);text-shadow:none;min-width:86px}\n.scale i{border-color:#4A3320}\n.scale svg{position:absolute;right:6px;top:50%;transform:translateY(-50%)}\n'+'\n.note{top:auto;bottom:10px;left:10px;max-width:56%;font-size:11.5px;padding:4px 8px;border-radius:8px}\n.scale{position:absolute;left:12px;bottom:70px;font:700 12px var(--body);color:var(--label);pointer-events:none;text-shadow:0 0 3px var(--halo),0 0 3px var(--halo)}\n.scale i{display:block;height:6px;border:2px solid var(--label);border-top:0;margin-bottom:1px}\n.sheet-open .scale{display:none}\n.fp{fill:none;stroke:#BFA878;stroke-width:calc(var(--u)*1.6px);stroke-dasharray:calc(var(--u)*3px) calc(var(--u)*2.5px)}\n.rcasing{fill:none;stroke:#4A3320;stroke-width:calc(var(--u)*7px);stroke-linecap:round;stroke-linejoin:round}\n.route{fill:none;stroke:var(--yellow);stroke-width:calc(var(--u)*4px);stroke-dasharray:calc(var(--u)*9px) calc(var(--u)*6px);stroke-linejoin:round}\n.brcase{fill:none;stroke:#4A3320;stroke-width:calc(var(--u)*8px);stroke-linecap:round}\n.bridge{fill:none;stroke:#FFF8E1;stroke-width:calc(var(--u)*5px);stroke-linecap:round}\n.vfoot{fill:var(--yellow);fill-opacity:.92;stroke:#4A3320;stroke-width:calc(var(--u)*2px);stroke-linejoin:round}\n.vpin{cursor:pointer}\n.vc{fill:var(--yellow);stroke:#4A3320;stroke-width:3px}\n.vem{font:17px "Apple Color Emoji","Segoe UI Emoji",sans-serif;text-anchor:middle;dominant-baseline:central}\n.vname{font:700 13px var(--display);fill:var(--ink);text-anchor:middle;paint-order:stroke;stroke:var(--halo);stroke-width:4px;stroke-linejoin:round}\n.vsub{font:600 11px var(--body);fill:var(--muted);text-anchor:middle;paint-order:stroke;stroke:var(--halo);stroke-width:3px;stroke-linejoin:round}\n.vpin:focus-visible .vc{stroke:var(--focus)}\n#arrows{position:absolute;inset:0;pointer-events:none;z-index:6}\n.aw{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;align-items:center;gap:7px;min-height:46px;padding:0 13px 0 7px;border-radius:24px;border:2.5px solid #4A3320;background:var(--yellow);color:#2E3B2B;box-shadow:0 2px 0 rgba(60,40,10,.35);text-align:left}\n.aw[hidden]{display:none}\n.aw .ar{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:15px;background:#2E3B2B;color:var(--yellow)}\n.aw .tx b{display:block;white-space:nowrap;font:700 15px/1.05 var(--display)}\n.aw .tx small{display:block;white-space:nowrap;font:700 11.5px/1.1 var(--body);opacity:.8}\n'+'</style>')
def sect(a,b):
    i=v1.index(a);j=v1.index(b,i);return v1[i:j]
core=open('tpl/core.js').read()
core=core.replace('__LOTS__',json.dumps(json.load(open('data/lots.json')),separators=(',',':')))
core=core.replace('__ROADS__',json.dumps(json.load(open('data/roads.json')),separators=(',',':')))
core=core.replace('__HOUSES__',''.join(open('data/houses.txt').read().split()))
core=core.replace('__PATHS__',open('data/paths.txt').read().strip())
core=core.replace('__RELIEF__',json.dumps({'c':80,'w':53,'h':46,'b':244,'d':''.join(open('data/relief.txt').read().split())},separators=(',',':')))
core=core.replace('__ACAD__',open('data/buildings.json').read().strip())
core=core.replace('__RIV__',open('data/river.json').read().strip())
core=core.replace('__AZ__',open('data/autzen.json').read().strip())
core=core.replace('__BLD__',json.dumps(json.load(open('data/landmarks.json')),separators=(',',':')))
rules=sect('/* rules */','/* live status')
rules=rules.replace('Lot positions are approximate; the official map is the reference.','Lot outlines and zones come from UO\\\'s official campus map (map.uoregon.edu). Street lines &copy; OpenStreetMap contributors.')
status=r"""/* live status in Pacific time */
function status(){
  var lvl="pay",hd="",sb="",now="";
  try{
    var d=new Date(),p=new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",weekday:"short",hour:"numeric",minute:"numeric",hour12:false}).formatToParts(d);
    var o={};p.forEach(function(x){o[x.type]=x.value});
    var hr=parseInt(o.hour,10)%24,day=o.weekday,wk=["Mon","Tue","Wed","Thu","Fri"].indexOf(day)>-1;
    now=new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",hour:"numeric",minute:"2-digit"}).format(d).replace(" AM"," am").replace(" PM"," pm");
    if(hr<5){lvl="night";hd="No parking right now";sb="Overnight permit only until 5 am"}
    else if(day==="Sun"){lvl="free";hd="Free right now";sb="Zone and pay lots are free today unless posted"}
    else if(day==="Sat"){if(hr>=7&&hr<18){lvl="pay";hd="Pay-by-hour lots charge now";sb="Until 6 pm. Permit lots are free"}else{lvl="free";hd="Free right now";sb="Pay-by-hour spaces are free"}}
    else if(wk&&hr>=7&&hr<18){lvl="pay";hd="Permit or payment needed now";sb="Until 6 pm"}
    else if(hr<7){lvl="free";hd="Free right now";sb="Until 7 am. Garages: pay as posted"}
    else{lvl="free";hd="Free right now";sb="No parking 12 to 5 am"}
  }catch(_){hd="Pay or permit needed";sb="Mon to Sat, 7 am to 6 pm"}
  var el=$("#status");el.className="st-"+lvl;
  el.innerHTML='<span class="dot" aria-hidden="true"></span><span class="sm"><b>'+hd+'</b><small>'+sb+'</small></span>'+(now?'<span class="lv">Live<br>'+now+'</span>':'');
}
"""
tail='''build();home();setDestLabel();status();setInterval(status,60000);
/* pwa:start */
if("serviceWorker" in navigator&&location.protocol==="https:"){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})})}
/* pwa:end */
})();
</script>
</body>
</html>
'''
head=head.replace('<div class="zoom">','<div class="scale" id="scale"><i></i><svg width="40" height="40" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="15" fill="none" stroke="#8A6B43" stroke-width="1.4"/><circle r="11" fill="none" stroke="#B79B66" stroke-width=".8"/><path d="M0 -17 L3 0 L0 17 L-3 0Z" fill="#4A3320"/><path d="M-17 0 L0 -3 L17 0 L0 3Z" fill="#B79B66"/><path d="M0 -17 L3 0 L-3 0Z" fill="#A8412B"/><text y="-19.5" font-size="8" font-weight="700" text-anchor="middle" fill="#4A3320" font-family="Cormorant Garamond,Georgia,serif">N</text></svg><span></span></div><div id="arrows"></div>\n    <div class="zoom">',1)
head=head.replace('<p id="status"></p>','',1).replace('</header>','</header>\n  <div id="status" role="status" aria-live="polite"></div>',1)
open('src/index.html','w').write(head+'<script>\n(function(){\n"use strict";\n'+core+'\n'+rules+status+tail)
print(len(head+core))
