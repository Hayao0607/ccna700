/* ===================== SIM 31：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。intro の IPv4／IPv6 のサブネットを変えると、そこから計算する
   最初・最後のホストアドレスとマスク、割り当てないアドレス（サブネットルーターのエニーキャスト）も一緒に変わる。
   機器名（R1・R2）とポート名（e0/1）、プレフィックス長（/28・/125）は変えない */
var VALSETS31=[
 {net4:"192.168.168.192/28",first4:"192.168.168.193",last4:"192.168.168.206",mask:"255.255.255.240",
  net6:"2001:db8:12::60/125",any6:"2001:db8:12::60",first6:"2001:db8:12::61/125",last6:"2001:db8:12::67/125"},
 {net4:"192.168.168.208/28",first4:"192.168.168.209",last4:"192.168.168.222",mask:"255.255.255.240",
  net6:"2001:db8:12::70/125",any6:"2001:db8:12::70",first6:"2001:db8:12::71/125",last6:"2001:db8:12::77/125"},
 {net4:"192.168.168.224/28",first4:"192.168.168.225",last4:"192.168.168.238",mask:"255.255.255.240",
  net6:"2001:db8:12::80/125",any6:"2001:db8:12::80",first6:"2001:db8:12::81/125",last6:"2001:db8:12::87/125"}
];
VALSETS31.forEach(function(v){v.linkIf="e0/1";v.dev=["R1","R2"];v.ifs=[v.linkIf];v.pre={};});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function ipLines(ifn,ip,mask){return ["interface "+ifn,"ip address "+ip+" "+mask,"no shutdown"];}
function ip6Lines(ifn,ip6){return ["interface "+ifn,"ipv6 address "+ip6];}
function ipCheck(dev,ifn,ip,mask){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ip===ip&&i.mask===mask&&i.shut===false;};}
function ip6Check(dev,ifn,ip6){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ipv6===ip6;};}
function buildSim(V){
 var L=V.linkIf;
 return {
 no:31,
 guide:"以下のタスクに従って、R1、R2 を設定しなさい。設定は各機器で保存すること。",
 intro:"2 台のルータ間で IPv4 と IPv6 を設定します。　IPv4 Subnet："+V.net4+"　IPv6 Subnet："+V.net6,/* 原文の問題文とサブネット。タスクタブの一番上に出す */
 devices:V.dev,
 ifs:V.ifs,
 hot:{R1:{l:3,t:12,w:21,h:53},R2:{l:75,t:11,w:21,h:54}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1536×394。図_SIM31_座標.md の実測値）。
    図に値は無い（サブネットは intro に出る）ので、表記は機器名だけ。線に文字は無い */
 topo:{w:1536,h:394,
  ports:{},
  links:[
   {ports:["R1 "+L,"R2 "+L],x1:372,y1:156,x2:1156,y2:155,label:{x:764,y:156},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {at:{x:218,y:343},lines:[[{t:"R1"}]]},
   {at:{x:1316,y:341},lines:[[{t:"R2"}]]}]},
 tasks:[
  {id:"t1",text:"R1をIPv4ネットワークで最初に使用可能なホストIPアドレスで設定する／R2を最後に使用可能なホストIPアドレスで設定する／pingで接続性を確認する。",
   steps:[
    {text:"IPv4 Subnet "+V.net4+" の最初と最後のホストアドレスとマスクを計算します",
     kind:"calc",
     vals:[{k:"最初のホストアドレス",v:V.first4},{k:"最後のホストアドレス",v:V.last4},{k:"マスク",v:V.mask}]},
    {text:"R1の "+L+" に IP アドレス "+V.first4+" "+V.mask+" を設定し、ポートを有効にします",
     ref:["R1をIPv4ネットワークで最初に使用可能なホストIPアドレスで設定する"],
     dev:"R1",lines:ipLines(L,V.first4,V.mask),check:ipCheck("R1",L,V.first4,V.mask)},
    {text:"R2の "+L+" に IP アドレス "+V.last4+" "+V.mask+" を設定し、ポートを有効にします",
     ref:["R2を最後に使用可能なホストIPアドレスで設定する"],
     dev:"R2",lines:ipLines(L,V.last4,V.mask),check:ipCheck("R2",L,V.last4,V.mask)}],
   answer:{R1:ipLines(L,V.first4,V.mask),R2:ipLines(L,V.last4,V.mask)}},
  {id:"t2",text:"どちらのルーターにもサブネットルーターのエニーキャストアドレスを割り当てない／R1をIPv6で最初に使用可能なホストIPアドレス、R2を最後に使用可能なホストIPアドレスで設定する／pingで確認する。",
   steps:[
    {text:"IPv6 Subnet "+V.net6+" の最初と最後のホストアドレスを計算します",
     ref:["どちらのルーターにもサブネットルーターのエニーキャストアドレスを割り当てない"],
     kind:"calc",
     vals:[{k:"割り当てないアドレス",v:V.any6},{k:"最初のホストアドレス",v:V.first6},{k:"最後のホストアドレス",v:V.last6}]},
    {text:"R1の "+L+" に IPv6 アドレス "+V.first6+" を設定します",
     ref:["R1をIPv6で最初に使用可能なホストIPアドレス"],
     dev:"R1",lines:ip6Lines(L,V.first6),check:ip6Check("R1",L,V.first6)},
    {text:"R2の "+L+" に IPv6 アドレス "+V.last6+" を設定します",
     ref:["R2を最後に使用可能なホストIPアドレスで設定する"],
     dev:"R2",lines:ip6Lines(L,V.last6),check:ip6Check("R2",L,V.last6)}],
   answer:{R1:ip6Lines(L,V.first6),R2:ip6Lines(L,V.last6)}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM31_座標.md の実測値） */
function setPorts(sim,V){var P={};P["R1 "+V.linkIf]={x:468,y:95};P["R2 "+V.linkIf]={x:1062,y:95};sim.topo.ports=P;}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS31=[
 {id:"ip",name:"IPv4アドレス",
  form:[["interface 〔IF〕","ポートに入る"],["ip address 〔IP〕 〔マスク〕","IPアドレスを付ける"],["no shutdown","ポートを有効にする"]],
  lines:function(v){return ipLines(v.if,v.ip,v.mask);},
  q:function(v){return v.dev+" の "+v.if+" に IP アドレス "+v.ip+" "+v.mask+" を設定しなさい";},
  cases:function(){return [{dev:"R1",if:VALS.linkIf,ip:VALS.first4,mask:VALS.mask},{dev:"R2",if:VALS.linkIf,ip:VALS.last4,mask:VALS.mask}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ip===v.ip&&i.mask===v.mask&&i.shut===false;}},
 {id:"ip6",name:"IPv6アドレス",
  form:[["interface 〔IF〕","ポートに入る"],["ipv6 address 〔IPv6〕","IPv6アドレスを付ける"]],
  lines:function(v){return ip6Lines(v.if,v.ip6);},
  q:function(v){return v.dev+" の "+v.if+" に IPv6 アドレス "+v.ip6+" を設定しなさい";},
  cases:function(){return [{dev:"R1",if:VALS.linkIf,ip6:VALS.first6},{dev:"R2",if:VALS.linkIf,ip6:VALS.last6}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ipv6===v.ip6;}}
];
CHUNKS31.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* 複合は無し（同じタスクの2つの塊は機器が違うため） */
var COMBOS31=[];
PROBLEMS[31]={name:"IPv4 and IPv6 Assignment Sim 2",valsets:VALSETS31,build:buildSim,setPorts:setPorts,chunks:CHUNKS31,combos:COMBOS31,img:TOPO_IMGS[31]};
})();
