/* ===================== SIM 18：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。ネイティブVLAN の番号と EtherChannel の番号（図の Po）を一緒に変える。
   LACP のモードは文のとおり SW-1＝active、SW-2＝passive（機器名・ポート名は変えない） */
var VALSETS18=[
 {nat:35,po:12},
 {nat:55,po:21},
 {nat:65,po:13}
];
VALSETS18.forEach(function(v){
 v.upIf="e0/0 - 1";/* SW-1・SW-2 の SW どうしをつなぐ2本 */
 v.dnIf="e0/2";/* SW-1・SW-2 の SW-3 側 */
 v.swIf="e0/0 - 1";/* SW-3 の SW-1・SW-2 側 */
 v.dev=["SW-1","SW-2","SW-3"];
 v.ifs=["e0/0","e0/1","e0/2"];
 v.pre={};
 v.modes={"SW-1":"active","SW-2":"passive"};
});
function isRange(ifn){return ifn.indexOf(" - ")>=0;}
function ifLine(ifn){return (isRange(ifn)?"interface range ":"interface ")+ifn;}
function ifForm(ifn){return isRange(ifn)?["interface range 〔IF〕","ポートの範囲に入る"]:["interface 〔IF〕","ポートに入る"];}
/* 打つ行（手順と塊は同じ関数から作る） */
function trunkLines(v){return [ifLine(v.if),"switchport trunk encapsulation dot1q","switchport mode trunk"];}
function nativeLines(v){return [ifLine(v.if),"switchport trunk native vlan "+v.num];}
function lacpLines(v){return ["interface range "+v.if,"channel-group "+v.num+" mode "+v.mode];}
/* 達成の判定（範囲は全ポートで揃うこと） */
function trunkOk(st,ifn){return ifAll(st,ifn,function(i){return i.mode==="trunk"&&i.encap==="dot1q";});}
function nativeOk(st,ifn,num){return ifAll(st,ifn,function(i){return i.native===num;});}
function lacpOk(st,ifn,num,mode){return ifAll(st,ifn,function(i){return !!i.cg&&i.cg.num===num&&i.cg.mode===mode;});}
function buildSim(V){
 var NAT=V.nat,PO=V.po,UP=V.upIf,DN=V.dnIf,SW=V.swIf,MODES=V.modes;
 function trunkStep(dev,ifn,ref){return {text:dev+"の "+ifn+" をトランクポートにします",ref:ref,dev:dev,lines:trunkLines({if:ifn}),check:function(S){return trunkOk(S[dev],ifn);}};}
 function nativeStep(dev,ifn,ref){return {text:dev+"の "+ifn+" のネイティブVLAN を "+NAT+" にします",ref:ref,dev:dev,lines:nativeLines({if:ifn,num:NAT}),check:function(S){return nativeOk(S[dev],ifn,NAT);}};}
 function lacpStep(dev,ref){var md=MODES[dev];return {text:dev+"の "+UP+" に LACP（"+md+"）の EtherChannel "+PO+" を設定します",ref:ref,dev:dev,lines:lacpLines({if:UP,num:PO,mode:md}),check:function(S){return lacpOk(S[dev],UP,PO,md);}};}
 var T1=["SW-1,SW-2のe0/0およびe0/1を802.1qトランキング用に設定し"],NATREF="ネイティブVLAN"+NAT+"を使用するように設定する";
 return {
 no:18,
 guide:"以下のタスクに従って、SW-1、SW-2、SW-3 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"SW-1":{l:3,t:11,w:12,h:12},"SW-2":{l:85,t:10,w:12,h:11},"SW-3":{l:46,t:81,w:12,h:12}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（938×863。PDF p.24 を 300dpi で切り出した土台）。
    Po の番号は devs で SW-1・SW-2 の LACP の行のとき強調 */
 topo:{w:938,h:863,
  ports:{},
  links:[
   {ports:["SW-1 e0/0","SW-2 e0/0"],x1:138,y1:128,x2:799,y2:128,label:{x:468,y:128},labelPad:0},
   {ports:["SW-1 e0/1","SW-2 e0/1"],x1:138,y1:152,x2:799,y2:152,label:{x:468,y:152},labelPad:0},
   {ports:["SW-1 e0/2","SW-3 e0/0"],x1:106,y1:192,x2:453,y2:695,label:{x:279,y:443},labelPad:0},
   {ports:["SW-2 e0/2","SW-3 e0/1"],x1:816,y1:187,x2:524,y2:695,label:{x:670,y:441},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {at:{x:488,y:56},devs:["SW-1","SW-2"],lines:[[{t:"Po"},{t:String(PO),v:"num"}]]},
   {at:{x:849,y:77},lines:[[{t:"SW-2"}]]},
   {at:{x:71,y:80},lines:[[{t:"SW-1"}]]},
   {at:{x:493,y:837},lines:[[{t:"SW-3"}]]}]},
 tasks:[
  {id:"t1",text:"SW-1,SW-2のe0/0およびe0/1を802.1qトランキング用に設定し、すべてのVLANを許可する。",
   steps:[trunkStep("SW-1",UP,T1),trunkStep("SW-2",UP,T1)],
   answer:{"SW-1":trunkLines({if:UP}),"SW-2":trunkLines({if:UP})}},
  {id:"t2",text:"SW-1のe0/2とSW-3のe0/0、SW-2のe0/2とSW-3のe0/1におけるスイッチ間リンクをネイティブVLAN"+NAT+"を使用するように設定する。",
   steps:[
    trunkStep("SW-1",DN,["SW-1のe0/2とSW-3のe0/0",NATREF]),
    nativeStep("SW-1",DN,["SW-1のe0/2とSW-3のe0/0",NATREF]),
    trunkStep("SW-2",DN,["SW-2のe0/2とSW-3のe0/1",NATREF]),
    nativeStep("SW-2",DN,["SW-2のe0/2とSW-3のe0/1",NATREF]),
    trunkStep("SW-3",SW,["SW-3のe0/0","SW-3のe0/1",NATREF]),
    nativeStep("SW-3",SW,["SW-3のe0/0","SW-3のe0/1",NATREF])],
   answer:{"SW-1":trunkLines({if:DN}).concat(["switchport trunk native vlan "+NAT]),
           "SW-2":trunkLines({if:DN}).concat(["switchport trunk native vlan "+NAT]),
           "SW-3":trunkLines({if:SW}).concat(["switchport trunk native vlan "+NAT])}},
  {id:"t3",text:"SW-1,SW-2のe0/0とe0/1をリンクアグリゲーション用に設定します。SW-1はすぐにLACPをネゴシエートし、SW-2はLACP要求にのみ応答する必要があります。",
   steps:[
    {text:"構成図で EtherChannel の番号を確認します",kind:"topo",focus:{l:46,t:3,w:11,h:21},vals:[{k:"SW-1 と SW-2 の間の EtherChannel の番号",v:PO}],check:function(S){return S._topo.t3===true;}},
    lacpStep("SW-1",["SW-1はすぐにLACPをネゴシエートし"]),
    lacpStep("SW-2",["SW-2はLACP要求にのみ応答する"])],
   answer:{"SW-1":lacpLines({if:UP,num:PO,mode:MODES["SW-1"]}),"SW-2":lacpLines({if:UP,num:PO,mode:MODES["SW-2"]})}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。300dpi の土台の px） */
function setPorts(sim,V){
 sim.topo.ports={"SW-2 e0/0":{x:763,y:104},"SW-1 e0/0":{x:185,y:106},"SW-2 e0/1":{x:761,y:171},"SW-1 e0/1":{x:186,y:172},"SW-2 e0/2":{x:858,y:210},"SW-1 e0/2":{x:78,y:213},"SW-3 e0/0":{x:383,y:670},"SW-3 e0/1":{x:593,y:670}};
}
/* ===================== 塊（この問題に出るもの。どの塊も2通り以上出るので足さない＝教材仕様書 §4.4） ===================== */
var CHUNKS18=[
 {id:"trunk",name:"トランクポート",
  form:function(v){return [ifForm(v.if),["switchport trunk encapsulation dot1q","方式を 802.1Q に"],["switchport mode trunk","トランクポートにする"]];},
  lines:trunkLines,
  q:function(v){return v.dev+" の "+v.if+" を 802.1Q のトランクポートにしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-2",if:VALS.upIf},{dev:"SW-1",if:VALS.dnIf},{dev:"SW-2",if:VALS.dnIf},{dev:"SW-3",if:VALS.swIf}];},
  ok:function(st,v){return trunkOk(st,v.if);}},
 {id:"native",name:"ネイティブVLAN",
  form:function(v){return [ifForm(v.if),["switchport trunk native vlan 〔番号〕","タグなしのVLANを決める"]];},
  lines:nativeLines,
  q:function(v){return v.dev+" の "+v.if+" のネイティブVLAN を "+v.num+" にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.dnIf,num:VALS.nat},{dev:"SW-2",if:VALS.dnIf,num:VALS.nat},{dev:"SW-3",if:VALS.swIf,num:VALS.nat}];},
  ok:function(st,v){return nativeOk(st,v.if,v.num);}},
 {id:"lacp",name:"LACP",
  form:[["interface range 〔IF〕","ポートの範囲に入る"],["channel-group 〔番号〕 mode 〔モード〕","束ねる"]],
  lines:lacpLines,
  q:function(v){return v.dev+" の "+v.if+" に LACP（"+v.mode+"）の EtherChannel "+v.num+" を作成しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf,num:VALS.po,mode:"active"},{dev:"SW-2",if:VALS.upIf,num:VALS.po,mode:"passive"}];},
  ok:function(st,v){return lacpOk(st,v.if,v.num,v.mode);}}
];
CHUNKS18.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝同じ機器・同じタスクで続けて出る2つ） ===================== */
var COMBOS18=[
 {id:"trunknative",name:"トランクポート＋ネイティブVLAN",
  lines:function(v){return trunkLines(v).concat(["switchport trunk native vlan "+v.num]);},
  q:function(v){return v.dev+" の "+v.if+" を 802.1Q のトランクポートにし、ネイティブVLAN を "+v.num+" にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.dnIf,num:VALS.nat},{dev:"SW-2",if:VALS.dnIf,num:VALS.nat},{dev:"SW-3",if:VALS.swIf,num:VALS.nat}];},
  ok:function(st,v){return trunkOk(st,v.if)&&nativeOk(st,v.if,v.num);}}
];
COMBOS18.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[18]={name:"ISL Trunking and LACP",valsets:VALSETS18,build:buildSim,setPorts:setPorts,chunks:CHUNKS18,combos:COMBOS18,img:TOPO_IMGS[18]};
})();
