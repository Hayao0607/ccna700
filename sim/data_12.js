/* ===================== SIM 12：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。6本のリンクのネットワークだけを組ごとに変え、ホストの部分（R1 は .1、R2 は .2、
   R3 は .3、Server は .10、ISP は .225／R2 の ISP 側は .226）と機器名・ポート名は変えない。
   管理距離だけ 254／250／200 と変える */
function mk(a,b,ad){
 return {
  net12:"10."+a+".12.0/30",r1e00:"10."+a+".12.1",r2e00:"10."+a+".12.2",
  net13:"10."+a+".13.0/27",r1e01:"10."+a+".13.1",r3e00:"10."+a+".13.3",
  net24:"10."+a+".24.0/29",r2e01:"10."+a+".24.2",
  net34:"10."+a+".34.0/28",r3e01:"10."+a+".34.3",
  netisp:"209.165."+b+".224/27",r2e02:"209.165."+b+".226",isp:"209.165."+b+".225",
  netlan:"10."+a+".41.0/24",lan:"10."+a+".41.0",srv:"10."+a+".41.10",
  ad:ad};
}
var VALSETS12=[mk(0,200,254),mk(1,201,250),mk(2,202,200)];
/* 固定の値と初期設定。初期設定で作ったポートは有効になるので no shutdown は書かない */
VALSETS12.forEach(function(v){
 v.dev=["R1","R2","R3"];/* 機器タブはルーターの番号の昇順。R3 は show 用。R4・ISP・Server は図だけ */
 v.ifs=["e0/0","e0/1","e0/2"];
 v.hostMask="255.255.255.255";v.anyNet="0.0.0.0";v.anyMask="0.0.0.0";
 v.lanMask="255.255.255.0";/* R4 の LAN のマスク（計算の手順で出す値） */
 v.m30="255.255.255.252";v.m29="255.255.255.248";v.m28="255.255.255.240";v.m27="255.255.255.224";
 v.pre={
  R1:["interface e0/0","ip address "+v.r1e00+" "+v.m30,
      "interface e0/1","ip address "+v.r1e01+" "+v.m27],
  R2:["interface e0/0","ip address "+v.r2e00+" "+v.m30,
      "interface e0/1","ip address "+v.r2e01+" "+v.m29,
      "interface e0/2","ip address "+v.r2e02+" "+v.m27],
  R3:["interface e0/0","ip address "+v.r3e00+" "+v.m27,
      "interface e0/1","ip address "+v.r3e01+" "+v.m28]};
});
/* 図の末尾だけの表記（.2）。原典の図のとおり末尾だけを描く */
function tail(ip){return "."+String(ip).split(".")[3];}
/* 打つ行。手順の lines と塊の lines はこの関数から作り、文字列として完全に一致させる */
function routeLines(dst,mask,nh){return ["ip route "+dst+" "+mask+" "+nh];}
function floatLines(dst,mask,nh,ad){return ["ip route "+dst+" "+mask+" "+nh+" "+ad];}
function hasRoute(st,dst,mask,nh,ad){return st.routes.some(function(r){return r.dst===dst&&r.mask===mask&&r.nh===nh&&r.ad===(ad===undefined?null:ad);});}
function buildSim(V){
 return {
 no:12,
 guide:"以下のタスクに従って、R1、R2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{R1:{l:7,t:28,w:13,h:8},R2:{l:61,t:29,w:13,h:7},R3:{l:6,t:62,w:13,h:7},R4:{l:61,t:62,w:13,h:7},Server:{l:76,t:83,w:11,h:11}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（985×1131。図_SIM12_座標.md の実測値。300dpi）。
    表のセル（Interface・IP Address の列）は devs でその機器の手順・出題のときに強調する。回る表記は無し */
 topo:{w:985,h:1131,
  ports:{},
  links:[
   {ports:["R1 e0/0","R2 e0/0"],x1:194,y1:364,x2:603,y2:367,label:{x:392,y:413},labelPad:0},
   {ports:["R1 e0/1","R3 e0/0"],x1:130,y1:406,x2:127,y2:699,label:{x:242,y:557},labelPad:0},
   {ports:["R2 e0/1","R4 e0/0"],x1:668,y1:406,x2:666,y2:699,label:{x:772,y:562},labelPad:0},
   {ports:["R3 e0/1","R4 e0/1"],x1:192,y1:746,x2:597,y2:750,label:{x:388,y:800},labelPad:0},
   {ports:["R2 e0/2","ISP e0/0"],x1:686,y1:324,x2:810,y2:94,label:{x:574,y:177},labelPad:0},
   {ports:["R4 e0/2"],x1:675,y1:786,x2:752,y2:936,label:{x:850,y:918},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {link:4,lines:[]},
   {link:5,lines:[]},
   {link:0,lines:[[{t:V.net12,v:"ip"}]]},
   {link:1,lines:[[{t:V.net13,v:"ip"}]]},
   {link:2,lines:[[{t:V.net24,v:"ip"}]]},
   {link:3,lines:[[{t:V.net34,v:"ip"}]]},
   {link:4,lines:[[{t:V.netisp,v:"ip"}]]},
   {link:5,lines:[[{t:V.netlan,v:"ip"}]]},
   {link:0,at:{x:572,y:411},lines:[[{t:tail(V.r2e00),v:"ip"}]]},
   {at:{x:828,y:74},lines:[[{t:"ISP"}]]},
   {at:{x:806,y:1101},lines:[[{t:"Server"}]]},
   {at:{x:65,y:922},anchor:"start",lines:[[{t:"Device"}]]},
   {at:{x:233,y:923},anchor:"start",lines:[[{t:"Interface"}]]},
   {at:{x:410,y:925},anchor:"start",lines:[[{t:"IP Address"}]]},
   {at:{x:64,y:967},anchor:"start",lines:[[{t:"R2"}]]},
   {at:{x:232,y:971},anchor:"start",devs:["R2"],lines:[[{t:"e0/2",v:"if"}]]},
   {at:{x:410,y:972},anchor:"start",devs:["R2"],lines:[[{t:V.r2e02,v:"ip"}]]},
   {at:{x:63,y:1013},anchor:"start",lines:[[{t:"ISP"}]]},
   {at:{x:232,y:1017},anchor:"start",devs:["ISP"],lines:[[{t:"e0/0",v:"if"}]]},
   {at:{x:409,y:1018},anchor:"start",devs:["ISP"],lines:[[{t:V.isp,v:"ip"}]]},
   {at:{x:63,y:1061},anchor:"start",lines:[[{t:"Server"}]]},
   {at:{x:231,y:1065},anchor:"start",devs:["Server"],lines:[[{t:"e0/0",v:"if"}]]},
   {at:{x:409,y:1065},anchor:"start",devs:["Server"],lines:[[{t:V.srv,v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"R1からサーバー宛てのとき、R2を優先するように設定する",
   steps:[
    {text:"構成図で Server のアドレスと R2 の e0/0 のアドレスを確認します",kind:"topo",focus:{l:40,t:33,w:21,h:63},
     ref:["R1からサーバー宛てのとき"],
     vals:[{k:"Server",v:V.srv},{k:"R2 の e0/0",v:V.r2e00}],
     check:function(S){return S._topo.t1===true;}},
    {text:"R1に、"+V.srv+"（Server）へのホストルートを、ネクストホップ "+V.r2e00+"（R2 の e0/0）で設定します",
     ref:["R2を優先するように設定する"],dev:"R1",hl:"R2",lines:routeLines(V.srv,V.hostMask,V.r2e00),
     check:function(S){return hasRoute(S.R1,V.srv,V.hostMask,V.r2e00);}}],
   answer:{R1:routeLines(V.srv,V.hostMask,V.r2e00)}},
  {id:"t2",text:"R2でISPへのデフォルトルートを設定する",
   steps:[
    {text:"構成図で表の ISP の e0/0 のアドレスを確認します",kind:"topo",focus:{l:5,t:85,w:64,h:7},
     ref:["R2でISPへのデフォルトルートを設定する"],
     vals:[{k:"ISP の e0/0",v:V.isp}],
     check:function(S){return S._topo.t2===true;}},
    {text:"R2に、ネクストホップ "+V.isp+"（ISP の e0/0）のデフォルトルートを設定します",
     ref:["R2でISPへのデフォルトルートを設定する"],dev:"R2",hl:"ISP",lines:routeLines(V.anyNet,V.anyMask,V.isp),
     check:function(S){return hasRoute(S.R2,V.anyNet,V.anyMask,V.isp);}}],
   answer:{R2:routeLines(V.anyNet,V.anyMask,V.isp)}},
  {id:"t3",text:"R1からR4のLAN("+V.netlan+")宛てのとき、R3を優先するように設定する",
   steps:[
    {text:"R3で show ip interface brief を打ち、e0/0 のアドレスを調べます",
     ref:["R3を優先するように設定する"],
     dev:"R3",kind:"show",lines:["show ip interface brief"],
     vals:[{k:"R3 の e0/0",v:V.r3e00}],
     check:function(S){return S.R3.shown["show-ip-brief"]===true;}},
    {text:V.netlan+" のマスクを計算します",kind:"calc",
     ref:["R4のLAN("+V.netlan+")宛てのとき"],
     vals:[{k:"マスク",v:V.lanMask}]},
    {text:"R1に、"+V.lan+" "+V.lanMask+"（R4 の LAN）へのルートを、ネクストホップ "+V.r3e00+"（R3 の e0/0）で設定します",
     ref:["R3を優先するように設定する"],dev:"R1",hl:"R3",lines:routeLines(V.lan,V.lanMask,V.r3e00),
     check:function(S){return hasRoute(S.R1,V.lan,V.lanMask,V.r3e00);}}],
   answer:{R1:routeLines(V.lan,V.lanMask,V.r3e00)}},
  {id:"t4",text:"R1からR4のLAN宛てのとき、R3とR4間のリンクが失敗した場合に備えて、R2を経由する設定をする。管理距離"+V.ad+"のフローティングスタティックルートをバックアップルートとして設定する。",
   steps:[
    {text:"構成図で表の Server のネットワークと、R2 の e0/0 のアドレスを確認します",kind:"topo",focus:{l:55,t:33,w:42,h:50},
     ref:["R2を経由する設定をする","管理距離"+V.ad+"のフローティングスタティックルートをバックアップルートとして設定する"],
     vals:[{k:"R4 の LAN",v:V.netlan},{k:"R2 の e0/0",v:V.r2e00}],
     check:function(S){return S._topo.t4===true;}},
    {text:V.netlan+" のマスクを計算します",kind:"calc",
     vals:[{k:"マスク",v:V.lanMask}]},
    {text:"R1に、"+V.lan+" "+V.lanMask+"（R4 の LAN）へのフローティングルートを、ネクストホップ "+V.r2e00+"（R2 の e0/0）、管理距離 "+V.ad+" で設定します",
     ref:["R2を経由する設定をする","管理距離"+V.ad+"のフローティングスタティックルートをバックアップルートとして設定する"],
     dev:"R1",hl:"R2",lines:floatLines(V.lan,V.lanMask,V.r2e00,V.ad),
     check:function(S){return hasRoute(S.R1,V.lan,V.lanMask,V.r2e00,V.ad);}}],
   answer:{R1:floatLines(V.lan,V.lanMask,V.r2e00,V.ad)}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標）。値の組で変わらない */
function setPorts(sim,V){sim.topo.ports={
 "ISP e0/0":{x:866,y:108},"R1 e0/0":{x:234,y:336},"R1 e0/1":{x:90,y:428},
 "R2 e0/0":{x:567,y:339},"R2 e0/1":{x:708,y:426},"R2 e0/2":{x:733,y:314},
 "R3 e0/0":{x:80,y:678},"R3 e0/1":{x:234,y:720},
 "R4 e0/0":{x:708,y:684},"R4 e0/1":{x:561,y:724},"R4 e0/2":{x:736,y:812}
};}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS12=[
 /* 出典の3通り（R1 のホストルート・R2 のデフォルトルート・R1 のネットワークへのルート）。足さない */
 {id:"route4",name:"スタティックルート",
  form:function(v){return routeForm(v);},
  lines:function(v){return routeLines(v.dst,v.mask,v.nh);},
  q:function(v){return routeQ(v);},
  cases:function(){return [
   {dev:"R1",dst:VALS.srv,mask:VALS.hostMask,nh:VALS.r2e00,hl:"R2"},
   {dev:"R2",dst:VALS.anyNet,mask:VALS.anyMask,nh:VALS.isp,hl:"ISP"},
   {dev:"R1",dst:VALS.lan,mask:VALS.lanMask,nh:VALS.r3e00,hl:"R3"}];},
  ok:function(st,v){return hasRoute(st,v.dst,v.mask,v.nh);}},
 /* R1 のまま、宛先2種 × ネクストホップ2種で4通り（決定19 の(1)。値は図と表から読めるものだけ） */
 {id:"float4",name:"フローティングルート",
  form:function(v){return routeForm(v,{ad:true});},
  lines:function(v){return floatLines(v.dst,v.mask,v.nh,v.ad);},
  q:function(v){return routeQ(v,{ad:true});},
  cases:function(){return [
   {dev:"R1",dst:VALS.lan,mask:VALS.lanMask,nh:VALS.r2e00,ad:VALS.ad,hl:"R2"},
   {dev:"R1",dst:VALS.lan,mask:VALS.lanMask,nh:VALS.r3e00,ad:VALS.ad,hl:"R3"},
   {dev:"R1",dst:VALS.srv,mask:VALS.hostMask,nh:VALS.r2e00,ad:VALS.ad,hl:"R2"},
   {dev:"R1",dst:VALS.srv,mask:VALS.hostMask,nh:VALS.r3e00,ad:VALS.ad,hl:"R3"}];},
  ok:function(st,v){return hasRoute(st,v.dst,v.mask,v.nh,v.ad);}}
];
CHUNKS12.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* 複合は無し（各タスクに1塊ずつ） */
var COMBOS12=[];
PROBLEMS[12]={name:"Static Routing Configuration Sim 3",valsets:VALSETS12,build:buildSim,setPorts:setPorts,chunks:CHUNKS12,combos:COMBOS12,img:TOPO_IMGS[12]};
})();
