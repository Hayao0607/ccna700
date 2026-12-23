/* ===================== SIM 21：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。/24 を変えると「次の使用可能な /28」の最初・最後のアドレスも一緒に変わる。IPv6 も一緒に変える */
var VALSETS21=[
 {net:"192.168.180.0/24",base:"192.168.180",first:"192.168.180.17",last:"192.168.180.30",mask:"255.255.255.240",ip6a:"2001:db8:acca::1/64",ip6b:"2001:db8:acca::2/64"},
 {net:"192.168.190.0/24",base:"192.168.190",first:"192.168.190.17",last:"192.168.190.30",mask:"255.255.255.240",ip6a:"2001:db8:accb::1/64",ip6b:"2001:db8:accb::2/64"},
 {net:"192.168.200.0/24",base:"192.168.200",first:"192.168.200.17",last:"192.168.200.30",mask:"255.255.255.240",ip6a:"2001:db8:accc::1/64",ip6b:"2001:db8:accc::2/64"}
];
VALSETS21.forEach(function(v){v.linkIf="e0/1";v.dev=["R1","R2"];v.ifs=[v.linkIf];v.pre={};v.ip6bAddr=v.ip6b.replace(/\/\d+$/,"");});
function ipLines(ifn,ip,mask){return ["interface "+ifn,"ip address "+ip+" "+mask,"no shutdown"];}
function ipCheck(dev,ifn,ip,mask){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ip===ip&&i.mask===mask&&i.shut===false;};}
function buildSim(V){
 var L=V.linkIf;
 return {
 no:21,
 guide:"以下のタスクに従って、R1 と R2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 addrs:[V.first,V.last,V.ip6a.replace(/\/\d+$/,""),V.ip6bAddr],
 hot:{R1:{l:4,t:8,w:19,h:52},R2:{l:74,t:8,w:20,h:52}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（847×303。「図の文字位置」シートの実測値） */
 topo:{w:847,h:303,
  ports:{},
  links:[{ports:["R1 "+L,"R2 "+L],x1:185,y1:130,x2:640,y2:130,label:{x:412,y:110},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {at:{x:113,y:56},lines:[[{t:"R1"}]]},
   {at:{x:707,y:59},lines:[[{t:"R2"}]]},
   {link:0,at:{x:54,y:224},anchor:"start",lines:[[{t:V.base+".x/28"}]]},
   {link:0,at:{x:53,y:268},anchor:"start",lines:[[{t:V.ip6a,v:"ip6"}]]},
   {link:0,at:{x:465,y:227},anchor:"start",lines:[[{t:V.base+".x/28"}]]},
   {link:0,at:{x:463,y:270},anchor:"start",lines:[[{t:V.ip6b,v:"ip6"}]]}]},
 tasks:[
  {id:"t1",text:"ルーターR1とR2のEthernet0/1を使用して、"+V.net+"の範囲から次の使用可能な/28を設定します（"+V.base+".0/28は使用不可）。R1は最初の使用可能なホストアドレス、R2は最後の使用可能なホストアドレスで構成する。",
   steps:[
    {text:"R1の "+L+" に IP アドレス "+V.first+" "+V.mask+" を設定します",ref:["R1は最初の使用可能なホストアドレス"],dev:"R1",lines:ipLines(L,V.first,V.mask),check:ipCheck("R1",L,V.first,V.mask)},
    {text:"R2の "+L+" に IP アドレス "+V.last+" "+V.mask+" を設定します",ref:["R2は最後の使用可能なホストアドレスで構成する"],dev:"R2",lines:ipLines(L,V.last,V.mask),check:ipCheck("R2",L,V.last,V.mask)}],
   answer:{R1:ipLines(L,V.first,V.mask),R2:ipLines(L,V.last,V.mask)}},
  {id:"t2",text:"IPv6 /64サブネットの場合、トポロジーから提供されたIPアドレスでルーターを構成します。",
   steps:[
    {text:"構成図で R1 と R2 の IPv6 アドレスを確認します",ref:["トポロジーから提供されたIPアドレス"],kind:"topo",focus:{l:5,t:76,w:90,h:18},vals:[{k:"R1 の "+L,v:V.ip6a},{k:"R2 の "+L,v:V.ip6b}],check:function(S){return S._topo.t2===true;}},
    {text:"R1の "+L+" に IPv6 アドレス "+V.ip6a+" を設定します",ref:["ルーターを構成します"],dev:"R1",lines:["interface "+L,"ipv6 address "+V.ip6a],check:function(S){var i=S.R1.ifs[L];return !!i&&i.ipv6===V.ip6a;}},
    {text:"R2の "+L+" に IPv6 アドレス "+V.ip6b+" を設定します",ref:["ルーターを構成します"],dev:"R2",lines:["interface "+L,"ipv6 address "+V.ip6b],check:function(S){var i=S.R2.ifs[L];return !!i&&i.ipv6===V.ip6b;}}],
   answer:{R1:["interface "+L,"ipv6 address "+V.ip6a],R2:["interface "+L,"ipv6 address "+V.ip6b]}},
  {id:"t3",text:"IPv4およびIPv6のアドレス範囲のルーター間でpingが機能する必要があります。",
   steps:[
    {text:"R1で ping "+V.last+" を打ち、応答（!!!!!）を確認します",ref:["IPv4"],dev:"R1",kind:"show",lines:["ping "+V.last],check:function(S){return S.R1.pinged[V.last]===true;}},
    {text:"R1で ping ipv6 "+V.ip6bAddr+" を打ち、応答（!!!!!）を確認します",ref:["IPv6"],dev:"R1",kind:"show",lines:["ping ipv6 "+V.ip6bAddr],check:function(S){return S.R1.pinged[V.ip6bAddr]===true;}}],
   answer:{R1:["ping "+V.last,"ping ipv6 "+V.ip6bAddr]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標） */
function setPorts(sim,V){var P={};P["R1 "+V.linkIf]={x:215,y:160};P["R2 "+V.linkIf]={x:598,y:163};sim.topo.ports=P;}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS21=[
 {id:"ip",name:"IPv4アドレス",
  form:[["interface 〔IF〕","ポートに入る"],["ip address 〔IP〕 〔マスク〕","IPアドレスを付ける"],["no shutdown","ポートを有効にする"]],
  lines:function(v){return ipLines(v.if,v.ip,v.mask);},
  q:function(v){return v.dev+" の "+v.if+" に IP アドレス "+v.ip+" "+v.mask+" を設定しなさい";},
  cases:function(){return [{dev:"R1",if:VALS.linkIf,ip:VALS.first,mask:VALS.mask},{dev:"R2",if:VALS.linkIf,ip:VALS.last,mask:VALS.mask}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ip===v.ip&&i.mask===v.mask&&i.shut===false;}},
 {id:"ip6",name:"IPv6アドレス",
  form:[["interface 〔IF〕","ポートに入る"],["ipv6 address 〔IPv6〕","IPv6アドレスを付ける"]],
  lines:function(v){return ["interface "+v.if,"ipv6 address "+v.ip6];},
  q:function(v){return v.dev+" の "+v.if+" に IPv6 アドレス "+v.ip6+" を設定しなさい";},
  cases:function(){return [{dev:"R1",if:VALS.linkIf,ip6:VALS.ip6a},{dev:"R2",if:VALS.linkIf,ip6:VALS.ip6b}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ipv6===v.ip6;}},
 {id:"ping",name:"ping",pre:[["enable","特権モードに入る"]],post:[],
  form:function(v){return v.ip6?[["ping ipv6 〔宛先〕","IPv6 で相手に届くか確かめる"]]:[["ping 〔宛先〕","相手に届くか確かめる"]];},
  seq:function(v){return ["enable",v.ip6?"ping ipv6 "+v.ip6:"ping "+v.ip];},
  lines:function(v){return [v.ip6?"ping ipv6 "+v.ip6:"ping "+v.ip];},
  q:function(v){return v.dev+" で "+(v.ip6?"ping ipv6 "+v.ip6:"ping "+v.ip)+" を打ち、応答を確かめなさい";},
  cases:function(){return [{dev:"R1",ip:VALS.last},{dev:"R1",ip6:VALS.ip6bAddr}];},
  ok:function(st,v){return st.pinged[v.ip6||v.ip]===true;}}
];
CHUNKS21.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
var COMBOS21=[];
PROBLEMS[21]={name:"IPv4 and IPv6 Connectivity",valsets:VALSETS21,build:buildSim,setPorts:setPorts,chunks:CHUNKS21,combos:COMBOS21,img:TOPO_IMGS[21]};
})();
