/* ===================== SIM 10：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。表の PC3 の行（VLAN 番号・名前・アドレス）と Server1 の行（VLAN 番号・アドレス）を
   一緒に変える（アドレスの第3オクテット＝VLAN 番号）。PC1 の行・機器名・ポート名・表の見出しは変えない */
var VALSETS10=[
 {pc3:{num:30,name:"SALES",ip:"10.30.1.10"},srv:{num:20,ip:"10.20.1.10"}},
 {pc3:{num:40,name:"SUPPORT",ip:"10.40.1.10"},srv:{num:25,ip:"10.25.1.10"}},
 {pc3:{num:50,name:"DESIGN",ip:"10.50.1.10"},srv:{num:45,ip:"10.45.1.10"}}
];
VALSETS10.forEach(function(v){
 v.dev=["SW-1","SW-2"];v.ifs=["e0/0","e0/1","e0/2","e0/3"];
 v.r1If="e0/0";      /* SW-1 の R1 側のポート */
 v.otherIf="e0/1 - 2";/* SW-1 のほかのポート（SW-2 側と PC1 側） */
 v.srvIf="e0/2";     /* SW-2 の Server1 側のポート */
 v.pc3If="e0/3";     /* SW-2 の PC3 側のポート */
 v.pc1={vlan:"Default",ip:"10.10.1.10"};/* 表の PC1 の行（固定） */
 v.pre={};           /* 初期設定は無し */
});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function isRange(ifn){return ifn.indexOf(" - ")>=0;}
function ifLine(ifn){return (isRange(ifn)?"interface range ":"interface ")+ifn;}
function ifForm(ifn){return isRange(ifn)?["interface range 〔IF〕","ポートの範囲に入る"]:["interface 〔IF〕","ポートに入る"];}
function vlanLines(num,name){return ["vlan "+num,"name "+name];}
function accessLines(ifn,num){return [ifLine(ifn),"switchport mode access","switchport access vlan "+num];}
function cdpRunLines(){return ["cdp run"];}
function cdpOnLines(ifn){return [ifLine(ifn),"cdp enable"];}
function cdpOffLines(ifn){return [ifLine(ifn),"no cdp enable"];}
/* 達成の判定 */
function vlanCheck(dev,num,name){return function(S){return S[dev].vlans[num]===name;};}
function accessCheck(dev,ifn,num){return function(S){return ifAll(S[dev],ifn,function(i){return i.mode==="access"&&i.access===num;});};}
function cdpRunCheck(dev){return function(S){return S[dev].cdp===true;};}
function cdpOnCheck(dev,ifn){return function(S){return ifAll(S[dev],ifn,function(i){return i.cdp===true;});};}
function cdpOffCheck(dev,ifn){return function(S){return ifAll(S[dev],ifn,function(i){return i.cdp===false;});};}
function buildSim(V){
 var P3=V.pc3,SV=V.srv,P1=V.pc1,R1IF=V.r1If,OTH=V.otherIf,SIF=V.srvIf,PIF=V.pc3If;
 return {
 no:10,
 guide:"以下のタスクに従って、SW-1 と SW-2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"SW-1":{l:14,t:30,w:11,h:10},"SW-2":{l:72,t:30,w:11,h:10},R1:{l:41,t:2,w:15,h:9},PC1:{l:12,t:62,w:10,h:7},Server1:{l:55,t:59,w:8,h:10},PC3:{l:87,t:62,w:10,h:7}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1752×1830。図_SIM10_600.png の文字位置の実測値）。
    線に文字は無いので、線の表記は空のまま（覚えるの図の書き足しの置き場所）。PC3 の線を先に置き、
    VLAN の書き足しが PC3 側の線に入るようにする。表のセルは devs で強調先の機器を指定（書き足しはしない） */
 topo:{w:1752,h:1830,
  ports:{},
  links:[
   {ports:["R1 e0/0","SW-1 "+R1IF],x1:720,y1:210,x2:420,y2:519,label:{x:570,y:364},labelPad:0},
   {ports:["R1 e0/1","SW-2 e0/0"],x1:970,y1:210,x2:1269,y2:521,label:{x:1120,y:366},labelPad:0},
   {ports:["SW-1 e0/1","SW-2 e0/1"],x1:430,y1:655,x2:1259,y2:659,label:{x:844,y:657},labelPad:0},
   {ports:["SW-1 e0/2"],x1:328,y1:755,x2:326,y2:1119,label:{x:327,y:937},labelPad:0},
   {ports:["SW-2 "+SIF],x1:1274,y1:773,x2:1100,y2:1133,label:{x:1187,y:953},labelPad:0},
   {ports:["SW-2 "+PIF],x1:1452,y1:789,x2:1663,y2:1135,label:{x:1558,y:962},labelPad:0}],
  labels:[
   {link:5,lines:[]},
   {link:4,lines:[]},
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {at:{x:836,y:307},lines:[[{t:"R1"}]]},
   {at:{x:117,y:663},lines:[[{t:"SW-1"}]]},
   {at:{x:1564,y:667},lines:[[{t:"SW-2"}]]},
   {at:{x:287,y:1341},lines:[[{t:"PC1"}]]},
   {at:{x:1026,y:1343},lines:[[{t:"Server1"}]]},
   {at:{x:1614,y:1345},lines:[[{t:"PC3"}]]},
   {at:{x:483,y:1491},anchor:"start",lines:[[{t:"Host"}]]},
   {at:{x:779,y:1493},anchor:"start",lines:[[{t:"VLAN"}]]},
   {at:{x:1057,y:1493},anchor:"start",lines:[[{t:"IP Address"}]]},
   {at:{x:483,y:1573},anchor:"start",lines:[[{t:"PC1"}]]},
   {at:{x:783,y:1575},anchor:"start",devs:["SW-1"],lines:[[{t:P1.vlan}]]},
   {at:{x:1059,y:1577},anchor:"start",devs:["SW-1"],lines:[[{t:P1.ip,v:"ip"}]]},
   {at:{x:481,y:1657},anchor:"start",lines:[[{t:"Server1"}]]},
   {at:{x:783,y:1659},anchor:"start",devs:["SW-2"],lines:[[{t:String(SV.num),v:"num"}]]},
   {at:{x:1059,y:1661},anchor:"start",devs:["SW-2"],lines:[[{t:SV.ip,v:"ip"}]]},
   {at:{x:483,y:1745},anchor:"start",lines:[[{t:"PC3"}]]},
   {at:{x:781,y:1745},anchor:"start",devs:["SW-2"],lines:[[{t:String(P3.num),v:"num"}]]},
   {at:{x:1059,y:1747},anchor:"start",devs:["SW-2"],lines:[[{t:P3.ip,v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"PC3のスイッチポートに接続するVLANを「"+P3.name+"」という名前で設定する",
   steps:[
    {text:"構成図で PC3 がつながるスイッチと、表の PC3 の VLAN を確認します",
     ref:["PC3のスイッチポートに接続するVLAN"],
     kind:"topo",focus:{l:26,t:28,w:72,h:69},
     vals:[{k:"PC3 がつながるスイッチ",v:"SW-2（"+PIF+"）"},{k:"表の PC3 の VLAN",v:P3.num}],
     check:function(S){return S._topo.t1===true;}},
    {text:"SW-2に "+P3.name+" という名前の VLAN "+P3.num+" を設定します",
     ref:["「"+P3.name+"」という名前で設定する"],
     dev:"SW-2",lines:vlanLines(P3.num,P3.name),check:vlanCheck("SW-2",P3.num,P3.name)}],
   answer:{"SW-2":vlanLines(P3.num,P3.name)}},
  {id:"t2",text:"Server1に接続するスイッチポートを構成する",
   steps:[
    {text:"構成図で Server1 がつながるポートと、表の Server1 の VLAN を確認します",
     ref:["Server1に接続する"],
     kind:"topo",focus:{l:26,t:28,w:72,h:65},
     vals:[{k:"Server1 がつながるポート",v:"SW-2 の "+SIF},{k:"表の Server1 の VLAN",v:SV.num}],
     check:function(S){return S._topo.t2===true;}},
    {text:"SW-2の "+SIF+" に VLAN "+SV.num+" のアクセスポートを設定します",
     ref:["スイッチポートを構成する"],
     dev:"SW-2",lines:accessLines(SIF,SV.num),check:accessCheck("SW-2",SIF,SV.num)}],
   answer:{"SW-2":accessLines(SIF,SV.num)}},
  {id:"t3",text:"PC3に接続するスイッチポートを構成する",
   steps:[
    {text:"構成図で PC3 がつながるポートと、表の PC3 の VLAN を確認します",
     ref:["PC3に接続する"],
     kind:"topo",focus:{l:26,t:28,w:72,h:69},
     vals:[{k:"PC3 がつながるポート",v:"SW-2 の "+PIF},{k:"表の PC3 の VLAN",v:P3.num}],
     check:function(S){return S._topo.t3===true;}},
    {text:"SW-2の "+PIF+" に VLAN "+P3.num+" のアクセスポートを設定します",
     ref:["スイッチポートを構成する"],
     dev:"SW-2",lines:accessLines(PIF,P3.num),check:accessCheck("SW-2",PIF,P3.num)}],
   answer:{"SW-2":accessLines(PIF,P3.num)}},
  {id:"t4",text:"R1がシスコ独自のネイバー探索プロトコルを介してSW-1を検出し、ネットワーク上の他のすべてのデバイスがSW-1を検出できないことを確認します",
   steps:[
    {text:"構成図で SW-1 と R1 をつなぐポートと、SW-1 のほかのポートを確認します",
     kind:"topo",focus:{l:5,t:2,w:70,h:73},
     vals:[{k:"SW-1 の R1 側のポート",v:R1IF},{k:"SW-1 のほかのポート",v:"e0/1（SW-2 側）、e0/2（PC1 側）"}],
     check:function(S){return S._topo.t4===true;}},
    {text:"SW-1で CDP を有効にします",
     ref:["R1がシスコ独自のネイバー探索プロトコルを介してSW-1を検出し"],
     dev:"SW-1",lines:cdpRunLines(),check:cdpRunCheck("SW-1")},
    {text:"SW-1の "+R1IF+" で CDP を有効にします",
     ref:["R1がシスコ独自のネイバー探索プロトコルを介してSW-1を検出し"],
     dev:"SW-1",lines:cdpOnLines(R1IF),check:cdpOnCheck("SW-1",R1IF)},
    {text:"SW-1の "+OTH+" で CDP を無効にします",
     ref:["ネットワーク上の他のすべてのデバイスがSW-1を検出できないこと"],
     dev:"SW-1",lines:cdpOffLines(OTH),check:cdpOffCheck("SW-1",OTH)}],
   answer:{"SW-1":cdpRunLines().concat(cdpOnLines(R1IF),cdpOffLines(OTH))}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM10_600.png の文字位置の実測値） */
function setPorts(sim,V){
 sim.topo.ports={
  "R1 e0/0":{x:620,y:193},"R1 e0/1":{x:1053,y:193},
  "SW-1 e0/0":{x:349,y:502},"SW-1 e0/1":{x:511,y:614},"SW-1 e0/2":{x:404,y:789},
  "SW-2 e0/0":{x:1361,y:506},"SW-2 e0/1":{x:1194,y:617},"SW-2 e0/2":{x:1171,y:793},"SW-2 e0/3":{x:1541,y:793}
 };
}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS10=[
 {id:"vlan",name:"VLAN作成",
  form:[["vlan 〔番号〕","VLANを作る"],["name 〔名前〕","VLANに名前を付ける"]],
  lines:function(v){return vlanLines(v.num,v.name);},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成しなさい";},
  /* 答える機器は SW-2 の1台なので、機器を変えずに番号を変えて足す（決定19 の (1)。どちらも表の VLAN の列から読める） */
  cases:function(){return [{dev:"SW-2",num:VALS.pc3.num,name:VALS.pc3.name},{dev:"SW-2",num:VALS.srv.num,name:VALS.pc3.name}];},
  ok:function(st,v){return st.vlans[v.num]===v.name;}},
 {id:"access",name:"アクセスポート",
  form:[["interface 〔IF〕","ポートに入る"],["switchport mode access","アクセスポートにする"],["switchport access vlan 〔番号〕","所属するVLANを決める"]],
  lines:function(v){return accessLines(v.if,v.num);},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成しなさい";},
  cases:function(){return [{dev:"SW-2",if:VALS.srvIf,num:VALS.srv.num},{dev:"SW-2",if:VALS.pc3If,num:VALS.pc3.num}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.mode==="access"&&i.access===v.num;});}},
 {id:"cdprun",name:"CDP有効",
  form:[["cdp run","機器全体でCDPを使う"]],
  lines:function(v){return cdpRunLines();},
  q:function(v){return v.dev+" で CDP を有効にしなさい";},
  /* 値の無い塊なので機器を変える（決定19 の (3)。答える機器は2台） */
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.cdp===true;}},
 {id:"cdpport",name:"CDPポート有効",
  form:[["interface 〔IF〕","ポートに入る"],["cdp enable","このポートでCDPを使う"]],
  lines:function(v){return cdpOnLines(v.if);},
  q:function(v){return v.dev+" の "+v.if+" で CDP を有効にしなさい";},
  /* 値の無い塊なので機器とポートを変える（決定19 の (3)。上限の4通り） */
  cases:function(){return [{dev:"SW-1",if:"e0/0"},{dev:"SW-1",if:"e0/1"},{dev:"SW-2",if:"e0/0"},{dev:"SW-2",if:"e0/1"}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.cdp===true;});}},
 {id:"nocdp",name:"CDPポート無効",
  /* 値が範囲のときは、お手本の1行目を interface range に切り替える（決定21） */
  form:function(v){return [ifForm(v.if),["no cdp enable","このポートのCDPを止める"]];},
  lines:function(v){return cdpOffLines(v.if);},
  q:function(v){return v.dev+" の "+v.if+" で CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.otherIf},{dev:"SW-1",if:"e0/2"},{dev:"SW-2",if:VALS.otherIf},{dev:"SW-2",if:VALS.pc3If}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.cdp===false;});}}
];
CHUNKS10.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝タスク4 で続けて出る2組） ===================== */
var COMBOS10=[
 {id:"runport",name:"CDP有効＋CDPポート有効",
  lines:function(v){return cdpRunLines().concat(cdpOnLines(v.if));},
  q:function(v){return v.dev+" で CDP を有効にし、"+v.if+" で CDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.r1If}];},
  ok:function(st,v){return st.cdp===true&&ifAll(st,v.if,function(i){return i.cdp===true;});}},
 {id:"portnocdp",name:"CDPポート有効＋CDPポート無効",
  lines:function(v){return cdpOnLines(v.if).concat(cdpOffLines(v.if2));},
  q:function(v){return v.dev+" の "+v.if+" で CDP を有効にし、"+v.if2+" で CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.r1If,if2:VALS.otherIf}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.cdp===true;})&&ifAll(st,v.if2,function(i){return i.cdp===false;});}}
];
COMBOS10.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[10]={name:"VLAN and CDP",valsets:VALSETS10,build:buildSim,setPorts:setPorts,chunks:CHUNKS10,combos:COMBOS10,img:TOPO_IMGS[10]};
})();
