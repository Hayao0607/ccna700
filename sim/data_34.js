/* ===================== SIM 34：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。6 本のリンクのネットワークと、表の 3 つのアドレスを一緒に変える
   （機器名・ポート名・マスク 255.255.255.255・0.0.0.0 0.0.0.0・出口のポート e0/1 は変えない）。
   図と同じ組を SIM 12 でも使う */
function mk(x,y){
 return {
  net12:"10."+x+".12.0/30",r1e00:"10."+x+".12.1",r2e00:"10."+x+".12.2",
  net13:"10."+x+".13.0/27",r1e01:"10."+x+".13.1",r3e00:"10."+x+".13.3",
  net24:"10."+x+".24.0/29",r2e01:"10."+x+".24.2",
  net34:"10."+x+".34.0/28",
  netIsp:"209.165."+y+".224/27",r2e02:"209.165."+y+".226",ispE00:"209.165."+y+".225",
  netLan:"10."+x+".41.0/24",lan:"10."+x+".41.0",srv:"10."+x+".41.10"};
}
var VALSETS34=[mk(0,200),mk(1,201),mk(2,202)];
/* 固定の値と初期設定。初期設定で作ったポートは有効になるので no shutdown は書かない。
   R2 の 4 つのポートは PDF の show ip interface brief の出力どおり（e0/3 はアドレスなし） */
VALSETS34.forEach(function(v){
 v.dev=["R1","R2"];/* 機器タブはルーターの番号の昇順。R3・R4・ISP・Server は図だけ */
 v.ifs=["e0/0","e0/1","e0/2"];
 v.anyNet="0.0.0.0";v.anyMask="0.0.0.0";v.hostMask="255.255.255.255";
 v.lanMask="255.255.255.0";/* R4 の LAN のマスク（計算の手順で出す値） */
 v.exitIf="e0/1";/* 出口のポート（R2 は R4 側、R1 は R3 側） */
 v.m30="255.255.255.252";v.m29="255.255.255.248";v.m27="255.255.255.224";
 v.pre={
  R1:["interface e0/0","ip address "+v.r1e00+" "+v.m30,
      "interface e0/1","ip address "+v.r1e01+" "+v.m27],
  R2:["interface e0/0","ip address "+v.r2e00+" "+v.m30,
      "interface e0/1","ip address "+v.r2e01+" "+v.m29,
      "interface e0/2","ip address "+v.r2e02+" "+v.m27,
      "interface e0/3"]};
});
/* 打つ行。手順の lines と塊の lines はこの関数から作り、文字列として完全に一致させる */
function routeLines(dst,mask,nh){return ["ip route "+dst+" "+mask+" "+nh];}
function routeOifLines(dst,mask,oif){return ["ip route "+dst+" "+mask+" "+oif];}
/* ネクストホップ形と出口がポート形は別物として判定する */
function hasRoute(st,dst,mask,nh){return st.routes.some(function(r){return r.dst===dst&&r.mask===mask&&r.nh===nh&&r.oif===null&&r.ad===null;});}
function hasRouteOif(st,dst,mask,oif){return st.routes.some(function(r){return r.dst===dst&&r.mask===mask&&r.oif===oif&&r.nh===null&&r.ad===null;});}
function buildSim(V){
 var EX=V.exitIf;
 return {
 no:34,
 guide:"以下のタスクに従って、R1、R2 を設定しなさい。設定は各機器で保存すること。",
 intro:"ルータ R3 と R4 は完全に設定されており、アクセスできません。ISP と R4 にある LAN へのさまざまな接続用に静的ルートを設定します。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{R1:{l:5,t:32,w:14,h:7},R2:{l:61,t:32,w:14,h:7},R3:{l:5,t:63,w:14,h:7},R4:{l:61,t:63,w:14,h:7},ISP:{l:79,t:6,w:12,h:7},Server:{l:77,t:82,w:11,h:11}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（908×1155。図_SIM34_座標.md の実測値。300dpi）。
    表のセルは devs で強調先の機器を指定（値のセルだけ。書き足しはしない）。斜め・縦の文字は無い */
 topo:{w:908,h:1155,
  ports:{},
  links:[
   {ports:["R1 e0/0","R2 e0/0"],x1:174,y1:406,x2:555,y2:409,label:{x:360,y:453},labelPad:0},
   {ports:["R1 e0/1","R3 e0/0"],x1:111,y1:448,x2:109,y2:721,label:{x:218,y:590},labelPad:0},
   {ports:["R2 e0/1","R4 e0/0"],x1:620,y1:448,x2:618,y2:725,label:{x:718,y:594},labelPad:0},
   {ports:["R3 e0/1","R4 e0/1"],x1:171,y1:770,x2:552,y2:773,label:{x:356,y:821},labelPad:0},
   {ports:["R2 e0/2"],x1:636,y1:367,x2:759,y2:143,label:{x:530,y:226},labelPad:0},
   {ports:["R4 e0/2"],x1:628,y1:812,x2:676,y2:957,label:{x:794,y:934},labelPad:0}],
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
   {link:4,lines:[[{t:V.netIsp,v:"ip"}]]},
   {link:5,lines:[[{t:V.netLan,v:"ip"}]]},
   {at:{x:774,y:56},lines:[[{t:"ISP"}]]},
   {at:{x:752,y:1108},lines:[[{t:"Server"}]]},
   {at:{x:49,y:938},anchor:"start",lines:[[{t:"Device"}]]},
   {at:{x:208,y:939},anchor:"start",lines:[[{t:"Interface"}]]},
   {at:{x:376,y:941},anchor:"start",lines:[[{t:"IP Address"}]]},
   {at:{x:49,y:981},anchor:"start",lines:[[{t:"R2"}]]},
   {at:{x:208,y:986},anchor:"start",devs:["R2"],lines:[[{t:"e0/2",v:"if"}]]},
   {at:{x:376,y:986},anchor:"start",devs:["R2"],lines:[[{t:V.r2e02,v:"ip"}]]},
   {at:{x:49,y:1025},anchor:"start",lines:[[{t:"ISP"}]]},
   {at:{x:207,y:1030},anchor:"start",devs:["ISP"],lines:[[{t:"e0/0",v:"if"}]]},
   {at:{x:375,y:1029},anchor:"start",devs:["ISP"],lines:[[{t:V.ispE00,v:"ip"}]]},
   {at:{x:47,y:1071},anchor:"start",lines:[[{t:"Server"}]]},
   {at:{x:207,y:1075},anchor:"start",devs:["Server"],lines:[[{t:"e0/0",v:"if"}]]},
   {at:{x:376,y:1074},anchor:"start",devs:["Server"],lines:[[{t:V.srv,v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"R2でISPへのデフォルトルートを設定する",
   steps:[
    {text:"構成図で表の ISP の e0/0 のアドレスを確認します",
     ref:["R2でISPへのデフォルトルートを設定する"],kind:"topo",focus:{l:4,t:78,w:65,h:17},
     vals:[{k:"ISP の e0/0",v:V.ispE00}],
     check:function(S){return S._topo.t1===true;}},
    {text:"R2に、ネクストホップ "+V.ispE00+"（ISP の e0/0）のデフォルトルートを設定します",
     ref:["R2でISPへのデフォルトルートを設定する"],dev:"R2",hl:"ISP",
     lines:routeLines(V.anyNet,V.anyMask,V.ispE00),
     check:function(S){return hasRoute(S.R2,V.anyNet,V.anyMask,V.ispE00);}}],
   answer:{R2:routeLines(V.anyNet,V.anyMask,V.ispE00)}},
  {id:"t2",text:"R1でISPへのデフォルトルートを設定する",
   steps:[
    {text:"R2で show ip interface brief を打ち、e0/0 のアドレスを調べます",
     ref:["R1でISPへのデフォルトルートを設定する"],
     dev:"R2",kind:"show",lines:["show ip interface brief"],
     vals:[{k:"R2 の e0/0",v:V.r2e00}],
     check:function(S){return S.R2.shown["show-ip-brief"]===true;}},
    {text:"R1に、ネクストホップ "+V.r2e00+"（R2 の e0/0）のデフォルトルートを設定します",
     ref:["R1でISPへのデフォルトルートを設定する"],dev:"R1",hl:"R2",
     lines:routeLines(V.anyNet,V.anyMask,V.r2e00),
     check:function(S){return hasRoute(S.R1,V.anyNet,V.anyMask,V.r2e00);}}],
   answer:{R1:routeLines(V.anyNet,V.anyMask,V.r2e00)}},
  {id:"t3",text:V.srv+"のサーバーへのルートをR2に設定する",
   steps:[
    {text:"R2に、"+V.srv+"（Server）へのホストルートを、出口のポート "+EX+"（R4 側）で設定します",
     ref:[V.srv+"のサーバーへのルートをR2に設定する"],dev:"R2",
     lines:routeOifLines(V.srv,V.hostMask,EX),
     check:function(S){return hasRouteOif(S.R2,V.srv,V.hostMask,EX);}}],
   answer:{R2:routeOifLines(V.srv,V.hostMask,EX)}},
  {id:"t4",text:"LANへのプライマリパスとしてR3を優先するLANへのルートをR1に設定する",
   steps:[
    {text:"構成図で R4 の LAN のネットワークと、R1 から R3 へ出るポートを確認します",
     ref:["R3を優先するLANへのルートをR1に設定する"],kind:"topo",focus:{l:4,t:38,w:94,h:45},
     vals:[{k:"R4 の LAN",v:V.netLan},{k:"R1 から R3 へ出るポート",v:EX}],
     check:function(S){return S._topo.t4===true;}},
    {text:V.netLan+" のマスクを計算します",ref:["LANへの"],kind:"calc",
     vals:[{k:"マスク",v:V.lanMask}]},
    {text:"R1に、"+V.lan+" "+V.lanMask+"（R4 の LAN）へのルートを、出口のポート "+EX+" で設定します",
     ref:["R3を優先するLANへのルートをR1に設定する"],dev:"R1",
     lines:routeOifLines(V.lan,V.lanMask,EX),
     check:function(S){return hasRouteOif(S.R1,V.lan,V.lanMask,EX);}}],
   answer:{R1:routeOifLines(V.lan,V.lanMask,EX)}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標）。値の組で変わらない */
function setPorts(sim,V){sim.topo.ports={
 "R1 e0/0":{x:208,y:379},"R1 e0/1":{x:73,y:466},"R2 e0/0":{x:524,y:382},"R2 e0/1":{x:658,y:464},"R2 e0/2":{x:682,y:357},
 "R3 e0/0":{x:64,y:706},"R3 e0/1":{x:210,y:746},"R4 e0/0":{x:659,y:711},"R4 e0/1":{x:518,y:748},"R4 e0/2":{x:684,y:834}
};}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
/* スタティックルートは 1 種・2 形（ネクストホップ形／出口がポート形）。お手本は形で切り替える。
   単体は合わせて 4 通り（足さない）。複合は無し（各タスクに 1 塊ずつ） */
var CHUNKS34=[
 {id:"route4",name:"スタティックルート",
  form:function(v){return routeForm(v,{oif:!!v.oif});},
  lines:function(v){return v.oif?routeOifLines(v.dst,v.mask,v.oif):routeLines(v.dst,v.mask,v.nh);},
  q:function(v){return v.oif?routeQ(v,{oif:true}):routeQ(v);},
  cases:function(){return [
   {dev:"R2",dst:VALS.anyNet,mask:VALS.anyMask,nh:VALS.ispE00,hl:"ISP"},
   {dev:"R1",dst:VALS.anyNet,mask:VALS.anyMask,nh:VALS.r2e00,hl:"R2"},
   {dev:"R2",dst:VALS.srv,mask:VALS.hostMask,oif:VALS.exitIf},
   {dev:"R1",dst:VALS.lan,mask:VALS.lanMask,oif:VALS.exitIf}];},
  ok:function(st,v){return v.oif?hasRouteOif(st,v.dst,v.mask,v.oif):hasRoute(st,v.dst,v.mask,v.nh);}}
];
CHUNKS34.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
var COMBOS34=[];
PROBLEMS[34]={name:"Static Routing Configuration Sim 6",valsets:VALSETS34,build:buildSim,setPorts:setPorts,chunks:CHUNKS34,combos:COMBOS34,img:TOPO_IMGS[34]};
})();
