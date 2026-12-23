/* ===================== SIM 23：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。図の表の IPv4／IPv6 のネットワークを変えると、そこから計算する
   最初・最後のホストアドレスとマスク、割り当てないアドレス（サブネットルータエニーキャスト）も一緒に変わる。
   機器名（R1・R2）とポート名（e0/0）、プレフィックス長（/30・/126）は変えない */
var VALSETS23=[
 {net4:"10.0.12.4/30",first4:"10.0.12.5",last4:"10.0.12.6",mask:"255.255.255.252",
  net6:"2001:db8:12::/126",any6:"2001:db8:12::",first6:"2001:db8:12::1/126",last6:"2001:db8:12::3/126"},
 {net4:"10.0.12.8/30",first4:"10.0.12.9",last4:"10.0.12.10",mask:"255.255.255.252",
  net6:"2001:db8:12::4/126",any6:"2001:db8:12::4",first6:"2001:db8:12::5/126",last6:"2001:db8:12::7/126"},
 {net4:"10.0.34.12/30",first4:"10.0.34.13",last4:"10.0.34.14",mask:"255.255.255.252",
  net6:"2001:db8:34::/126",any6:"2001:db8:34::",first6:"2001:db8:34::1/126",last6:"2001:db8:34::3/126"}
];
VALSETS23.forEach(function(v){v.linkIf="e0/0";v.dev=["R1","R2"];v.ifs=[v.linkIf];v.pre={};});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function ipLines(ifn,ip,mask){return ["interface "+ifn,"ip address "+ip+" "+mask,"no shutdown"];}
function ip6Lines(ifn,ip6){return ["interface "+ifn,"ipv6 address "+ip6];}
function ipCheck(dev,ifn,ip,mask){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ip===ip&&i.mask===mask&&i.shut===false;};}
function ip6Check(dev,ifn,ip6){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ipv6===ip6;};}
function buildSim(V){
 var L=V.linkIf;
 return {
 no:23,
 guide:"以下のタスクに従って、R1、R2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{R1:{l:4,t:7,w:13,h:26},R2:{l:84,t:6,w:13,h:26}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（915×297。図_SIM23_座標.md の実測値）。
    表のセルの値は R1・R2 のどちらにも関わるので devs は両方。線に文字は無い */
 topo:{w:915,h:297,
  ports:{},
  links:[
   {ports:["R1 "+L,"R2 "+L],x1:159,y1:60,x2:768,y2:59,label:{x:464,y:60},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {at:{x:104,y:129},lines:[[{t:"R1"}]]},
   {at:{x:828,y:127},lines:[[{t:"R2"}]]},
   {at:{x:216,y:150},anchor:"start",lines:[[{t:"IP"}]]},
   {at:{x:438,y:149},anchor:"start",lines:[[{t:"Subnet"}]]},
   {at:{x:216,y:199},anchor:"start",lines:[[{t:"IPv4"}]]},
   {at:{x:441,y:202},anchor:"start",devs:["R1","R2"],lines:[[{t:V.net4,v:"ip"}]]},
   {at:{x:217,y:248},anchor:"start",lines:[[{t:"IPv6"}]]},
   {at:{x:439,y:251},anchor:"start",devs:["R1","R2"],lines:[[{t:V.net6,v:"ip6"}]]}]},
 tasks:[
  {id:"t1",text:"IPv4ネットワークで使用可能な最初のホストIPアドレスを使用してR1を設定し、最後のホストIPアドレスを使用してR2を設定します。pingを使用して接続を確認します。",
   steps:[
    {text:"構成図で表の IPv4 のネットワークを確認します",
     kind:"topo",focus:{l:21,t:54,w:51,h:19},
     vals:[{k:"IPv4",v:V.net4}],
     check:function(S){return S._topo.t1===true;}},
    {text:V.net4+" の最初と最後のホストアドレスとマスクを計算します",
     kind:"calc",
     vals:[{k:"最初のホストアドレス",v:V.first4},{k:"最後のホストアドレス",v:V.last4},{k:"マスク",v:V.mask}]},
    {text:"R1の "+L+" に IP アドレス "+V.first4+" "+V.mask+" を設定し、ポートを有効にします",
     ref:["最初のホストIPアドレスを使用してR1を設定し"],
     dev:"R1",lines:ipLines(L,V.first4,V.mask),check:ipCheck("R1",L,V.first4,V.mask)},
    {text:"R2の "+L+" に IP アドレス "+V.last4+" "+V.mask+" を設定し、ポートを有効にします",
     ref:["最後のホストIPアドレスを使用してR2を設定します"],
     dev:"R2",lines:ipLines(L,V.last4,V.mask),check:ipCheck("R2",L,V.last4,V.mask)}],
   answer:{R1:ipLines(L,V.first4,V.mask),R2:ipLines(L,V.last4,V.mask)}},
  {id:"t2",text:"サブネットルータエニーキャストアドレスをどちらのルータにも割り当てないでください。IPv6ネットワークで使用可能な最初のホストIPアドレスをR1に、最後のホストIPアドレスをR2に設定します。pingで確認します。",
   steps:[
    {text:"構成図で表の IPv6 のネットワークを確認します",
     kind:"topo",focus:{l:21,t:71,w:61,h:19},
     vals:[{k:"IPv6",v:V.net6}],
     check:function(S){return S._topo.t2===true;}},
    {text:V.net6+" の最初と最後のホストアドレスを計算します",
     ref:["サブネットルータエニーキャストアドレスをどちらのルータにも割り当てないでください"],
     kind:"calc",
     vals:[{k:"割り当てないアドレス",v:V.any6},{k:"最初のホストアドレス",v:V.first6},{k:"最後のホストアドレス",v:V.last6}]},
    {text:"R1の "+L+" に IPv6 アドレス "+V.first6+" を設定します",
     ref:["最初のホストIPアドレスをR1に"],
     dev:"R1",lines:ip6Lines(L,V.first6),check:ip6Check("R1",L,V.first6)},
    {text:"R2の "+L+" に IPv6 アドレス "+V.last6+" を設定します",
     ref:["最後のホストIPアドレスをR2に設定します"],
     dev:"R2",lines:ip6Lines(L,V.last6),check:ip6Check("R2",L,V.last6)}],
   answer:{R1:ip6Lines(L,V.first6),R2:ip6Lines(L,V.last6)}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM23_座標.md の実測値） */
function setPorts(sim,V){var P={};P["R1 "+V.linkIf]={x:196,y:38};P["R2 "+V.linkIf]={x:738,y:38};sim.topo.ports=P;}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS23=[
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
CHUNKS23.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* 複合は無し（同じタスクの2つの塊は機器が違うため） */
var COMBOS23=[];
PROBLEMS[23]={name:"IPv4 and IPv6 Assignment",valsets:VALSETS23,build:buildSim,setPorts:setPorts,chunks:CHUNKS23,combos:COMBOS23,img:TOPO_IMGS[23]};
})();
