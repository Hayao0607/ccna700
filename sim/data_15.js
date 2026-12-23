/* ===================== SIM 15：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。VLAN 番号と図の IP は対応させて一緒に変える（機器名・ポート名は変えない） */
var VALSETS15=[
 {eng:{num:10,name:"Engineering"},voice:{num:11},pc2:{num:30},ip:{r1a:"10.10.1.1",r1b:"192.168.30.1",phone:"10.11.1.10",pc1:"10.10.1.10",pc2:"192.168.30.10"}},
 {eng:{num:20,name:"Sales"},voice:{num:21},pc2:{num:40},ip:{r1a:"10.20.1.1",r1b:"192.168.40.1",phone:"10.21.1.10",pc1:"10.20.1.10",pc2:"192.168.40.10"}},
 {eng:{num:50,name:"Office"},voice:{num:51},pc2:{num:60},ip:{r1a:"10.50.1.1",r1b:"192.168.60.1",phone:"10.51.1.10",pc1:"10.50.1.10",pc2:"192.168.60.10"}}
];
VALSETS15.forEach(function(v){v.phoneIf="e0/1";v.upIf="e0/2";v.linkIf="e0/0";v.dev=["SW-1","SW-2"];v.ifs=[v.phoneIf,v.upIf];v.pre={};});
function accessCheck(dev,ifn,num){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.mode==="access"&&i.access===num;};}
function accessLines(ifn,num){return ["interface "+ifn,"switchport mode access","switchport access vlan "+num];}
function buildSim(V){
 var E=V.eng,VC=V.voice,P2=V.pc2,IP=V.ip,PH=V.phoneIf,UP=V.upIf,LK=V.linkIf;
 return {
 no:15,
 guide:"以下のタスクに従って、SW-1 と SW-2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"SW-1":{l:2,t:27,w:27,h:19},"SW-2":{l:76,t:27,w:22,h:19}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（827×1219。「図の文字位置」シートの実測値） */
 topo:{w:827,h:1219,
  ports:{},
  links:[
   {ports:["SW-1 "+UP],x1:107,y1:180,x2:107,y2:385,label:{x:130,y:300,anchor:"start"},labelPad:0},
   {ports:["SW-1 "+LK,"SW-2 "+LK],x1:185,y1:466,x2:640,y2:466,label:{x:412,y:440},labelPad:0},
   {ports:["SW-1 "+PH],x1:108,y1:555,x2:108,y2:860,label:{x:134,y:725,anchor:"start"},labelPad:0},
   {ports:["SW-2 "+PH],x1:719,y1:560,x2:719,y2:855,label:{x:707,y:720,anchor:"end"},labelPad:0}],
  /* 表記：線に付くもの（link。書き足す先は各線の先頭の空の表記）と、座標で置くもの（at。機器名・R1 の表記） */
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {link:2,at:{x:134,y:791},anchor:"start",lines:[[{t:"VLAN "},{t:String(VC.num),v:"num",id:"voice"}],[{t:"IP "},{t:IP.phone,v:"ip"}]]},
   {link:2,at:{x:134,y:1018},anchor:"start",lines:[[{t:"VLAN "},{t:String(E.num),v:"num",id:"eng"}],[{t:"IP "},{t:IP.pc1,v:"ip"}]]},
   {link:3,at:{x:707,y:785},anchor:"end",lines:[[{t:"VLAN "},{t:String(P2.num),v:"num",id:"pc2"}],[{t:"IP "},{t:IP.pc2,v:"ip"}]]},
   {at:{x:196,y:135},anchor:"start",lines:[[{t:"VLAN "},{t:String(E.num),v:"num"},{t:", IP "},{t:IP.r1a,v:"ip"}],[{t:"VLAN "},{t:String(P2.num),v:"num"},{t:", IP "},{t:IP.r1b,v:"ip"}]]},
   {at:{x:68,y:203},lines:[[{t:"e0/0"}]]},
   {at:{x:99,y:53},lines:[[{t:"R1"}]]},
   {at:{x:187,y:363},lines:[[{t:"SW-1"}]]},
   {at:{x:724,y:363},lines:[[{t:"SW-2"}]]},
   {at:{x:104,y:1197},lines:[[{t:"PC1"}]]},
   {at:{x:722,y:982},lines:[[{t:"PC2"}]]}]},
 tasks:[
  {id:"t1",text:"Cisco IP電話とPC1のトラフィックを転送するようにSW-1 "+PH+"を設定する",
   steps:[
    {text:"構成図で IP電話 と PC1 の VLAN を確認します",ref:["Cisco IP電話とPC1のトラフィック"],kind:"topo",focus:{l:14,t:61,w:27,h:27},vals:[{k:"IP電話の VLAN",v:VC.num},{k:"PC1 の VLAN",v:E.num}],check:function(S){return S._topo.t1===true;}},
    {text:"SW-1の "+PH+" に VLAN "+E.num+" のアクセスポートを設定します",ref:["PC1のトラフィック","SW-1 "+PH+"を設定する"],dev:"SW-1",lines:accessLines(PH,E.num),check:accessCheck("SW-1",PH,E.num)},
    {text:"SW-1の "+PH+" に音声VLAN "+VC.num+" を設定します",ref:["Cisco IP電話","SW-1 "+PH+"を設定する"],dev:"SW-1",lines:["interface "+PH,"switchport voice vlan "+VC.num],check:function(S){var i=S["SW-1"].ifs[PH];return !!i&&i.voice===VC.num;}}],
   answer:{"SW-1":accessLines(PH,E.num).concat(["switchport voice vlan "+VC.num])}},
  {id:"t2",text:"PC2のトラフィックを転送するためにSW-2 "+PH+"を構成する",
   steps:[
    {text:"構成図で PC2 の VLAN を確認します",ref:["PC2のトラフィック"],kind:"topo",focus:{l:55,t:60,w:33,h:9},vals:[{k:"PC2 の VLAN",v:P2.num}],check:function(S){return S._topo.t2===true;}},
    {text:"SW-2の "+PH+" に VLAN "+P2.num+" のアクセスポートを設定します",ref:["SW-2 "+PH+"を構成する"],dev:"SW-2",lines:accessLines(PH,P2.num),check:accessCheck("SW-2",PH,P2.num)}],
   answer:{"SW-2":accessLines(PH,P2.num)}},
  {id:"t3",text:"SW-1で"+E.name+"という名前のVLAN "+E.num+"を設定する",
   steps:[
    {text:"SW-1に "+E.name+" という名前の VLAN "+E.num+" を設定します",ref:["SW-1で"+E.name+"という名前のVLAN "+E.num+"を設定する"],dev:"SW-1",lines:["vlan "+E.num,"name "+E.name],check:function(S){return S["SW-1"].vlans[E.num]===E.name;}}],
   answer:{"SW-1":["vlan "+E.num,"name "+E.name]}},
  {id:"t4",text:"ベンダー標準のネイバー探索プロトコルを使用するようにSW-1とSW-2間のリンクを構成する",
   steps:[
    {text:"SW-1で LLDP を有効にします",ref:["ベンダー標準のネイバー探索プロトコルを使用するように","SW-1"],dev:"SW-1",lines:["lldp run"],check:function(S){return S["SW-1"].lldp===true;}},
    {text:"SW-2で LLDP を有効にします",ref:["ベンダー標準のネイバー探索プロトコルを使用するように","SW-2"],dev:"SW-2",lines:["lldp run"],check:function(S){return S["SW-2"].lldp===true;}}],
   answer:{"SW-1":["lldp run"],"SW-2":["lldp run"]}},
  {id:"t5",text:"SW-1からR1へのリンクを設定して、Ciscoネイバー探索プロトコルが通過しないようにする",
   steps:[
    {text:"構成図で SW-1 と R1 をつなぐポートを確認します",ref:["SW-1からR1へのリンク"],kind:"topo",focus:{l:3,t:13,w:12,h:20},vals:[{k:"SW-1 の R1 側のポート",v:UP}],check:function(S){return S._topo.t5===true;}},
    {text:"SW-1の "+UP+" で CDP を無効にします",ref:["Ciscoネイバー探索プロトコルが通過しないようにする"],dev:"SW-1",lines:["interface "+UP,"no cdp enable"],check:function(S){var i=S["SW-1"].ifs[UP];return !!i&&i.cdp===false;}}],
   answer:{"SW-1":["interface "+UP,"no cdp enable"]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。「図の文字位置」シートの中心x・中心y） */
function setPorts(sim,V){
 var P={};
 P["SW-1 "+V.upIf]={x:73,y:359};P["SW-1 "+V.linkIf]={x:225,y:444};P["SW-2 "+V.linkIf]={x:600,y:443};P["SW-1 "+V.phoneIf]={x:60,y:581};P["SW-2 "+V.phoneIf]={x:675,y:578};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの。1通りしか出ない単体は機器・ポートを変えて4通りに足す＝教材仕様書 §4.4） ===================== */
var CHUNKS15=[
 {id:"vlan",name:"VLAN作成",
  form:[["vlan 〔番号〕","VLANを作る"],["name 〔名前〕","VLANに名前を付ける"]],
  lines:function(v){return ["vlan "+v.num,"name "+v.name];},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成しなさい";},
  cases:function(){return [{dev:"SW-1",num:VALS.eng.num,name:VALS.eng.name},{dev:"SW-2",num:VALS.eng.num,name:VALS.eng.name}];},
  ok:function(st,v){return st.vlans[v.num]===v.name;}},
 {id:"access",name:"アクセスポート",
  form:[["interface 〔IF〕","ポートに入る"],["switchport mode access","アクセスポートにする"],["switchport access vlan 〔番号〕","所属するVLANを決める"]],
  lines:function(v){return ["interface "+v.if,"switchport mode access","switchport access vlan "+v.num];},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.phoneIf,num:VALS.eng.num},{dev:"SW-2",if:VALS.phoneIf,num:VALS.pc2.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"voice",name:"音声VLAN",
  form:[["interface 〔IF〕","ポートに入る"],["switchport voice vlan 〔番号〕","電話用のVLANを足す"]],
  lines:function(v){return ["interface "+v.if,"switchport voice vlan "+v.num2];},
  q:function(v){return v.dev+" の "+v.if+" に音声VLAN "+v.num2+" を設定しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.phoneIf,num2:VALS.voice.num},{dev:"SW-1",if:VALS.upIf,num2:VALS.voice.num},{dev:"SW-2",if:VALS.phoneIf,num2:VALS.voice.num},{dev:"SW-2",if:VALS.linkIf,num2:VALS.voice.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.voice===v.num2;}},
 {id:"lldp",name:"LLDP有効",
  form:[["lldp run","機器全体でLLDPを使う"]],
  lines:function(v){return ["lldp run"];},
  q:function(v){return v.dev+" で LLDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.lldp===true;}},
 {id:"nocdp",name:"CDPポート無効",
  form:[["interface 〔IF〕","ポートに入る"],["no cdp enable","このポートのCDPを止める"]],
  lines:function(v){return ["interface "+v.if,"no cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-1",if:VALS.phoneIf},{dev:"SW-2",if:VALS.phoneIf},{dev:"SW-2",if:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.cdp===false;}}
];
CHUNKS15.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ） ===================== */
var COMBOS15=[
 {id:"accessvoice",name:"アクセスポート＋音声VLAN",
  lines:function(v){return ["interface "+v.if,"switchport mode access","switchport access vlan "+v.num,"switchport voice vlan "+v.num2];},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成し、音声VLAN "+v.num2+" を設定しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.phoneIf,num:VALS.eng.num,num2:VALS.voice.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num&&i.voice===v.num2;}}
];
COMBOS15.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[15]={name:"Voice VLAN Configuration Sim 2",valsets:VALSETS15,build:buildSim,setPorts:setPorts,chunks:CHUNKS15,combos:COMBOS15,img:TOPO_IMGS[15]};
})();
