/* ===================== SIM 11：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。ネットワークを変えると、16分割の2番目・最初／最後のアドレスも一緒に変わる（機器名・ポート名は変えない） */
var VALSETS11=[
 {net:"172.16.0.0/16",first:"172.16.16.1",last:"172.16.31.254",mask:"255.255.240.0",net6:"2001:DB8::/50",sub6:"2001:DB8:0:400::/54"},
 {net:"172.20.0.0/16",first:"172.20.16.1",last:"172.20.31.254",mask:"255.255.240.0",net6:"2001:DB8:1::/50",sub6:"2001:DB8:1:400::/54"},
 {net:"172.24.0.0/16",first:"172.24.16.1",last:"172.24.31.254",mask:"255.255.240.0",net6:"2001:DB8:2::/50",sub6:"2001:DB8:2:400::/54"}
];
VALSETS11.forEach(function(v){v.linkIf="e0/0";v.dev=["Sw101","Sw102"];v.ifs=[v.linkIf];v.pre={};});
function ipLines(ifn,ip,mask){return ["interface "+ifn,"ip address "+ip+" "+mask,"no shutdown"];}
function ipCheck(dev,ifn,ip,mask){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.ip===ip&&i.mask===mask&&i.shut===false;};}
function buildSim(V){
 var L=V.linkIf;
 return {
 no:11,
 guide:"以下のタスクに従って、Sw101 と Sw102 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 addrs:[V.first,V.last],
 hot:{Sw101:{l:7,t:15,w:20,h:72},Sw102:{l:72,t:15,w:20,h:72}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（688×253。「図の文字位置」シートの実測値） */
 topo:{w:688,h:253,
  ports:{},
  links:[{ports:["Sw101 "+L,"Sw102 "+L],x1:185,y1:102,x2:500,y2:102,label:{x:342,y:150},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {at:{x:117,y:212},lines:[[{t:"Sw101"}]]},
   {at:{x:567,y:211},lines:[[{t:"Sw102"}]]}]},
 tasks:[
  {id:"t1",text:"サブネット"+V.net+"は以下の要件を満たすこと：サブネットを16個に分割する／2番目のサブネットを使用する／最初の使用可能なIPアドレスをSw101の"+L+"に割り当てる／最後に使用可能なIPアドレスをSw102の"+L+"に割り当てる。",
   steps:[
    {text:"Sw101の "+L+" を L3ポートにします",ref:["Sw101の"+L+"に割り当てる"],dev:"Sw101",lines:["interface "+L,"no switchport"],check:function(S){var i=S.Sw101.ifs[L];return !!i&&i.l3===true;}},
    {text:"Sw101の "+L+" に IP アドレス "+V.first+" "+V.mask+" を設定します",ref:["最初の使用可能なIPアドレスをSw101の"+L+"に割り当てる"],dev:"Sw101",lines:ipLines(L,V.first,V.mask),check:ipCheck("Sw101",L,V.first,V.mask)},
    {text:"Sw102の "+L+" を L3ポートにします",ref:["Sw102の"+L+"に割り当てる"],dev:"Sw102",lines:["interface "+L,"no switchport"],check:function(S){var i=S.Sw102.ifs[L];return !!i&&i.l3===true;}},
    {text:"Sw102の "+L+" に IP アドレス "+V.last+" "+V.mask+" を設定します",ref:["最後に使用可能なIPアドレスをSw102の"+L+"に割り当てる"],dev:"Sw102",lines:ipLines(L,V.last,V.mask),check:ipCheck("Sw102",L,V.last,V.mask)}],
   answer:{Sw101:["interface "+L,"no switchport","ip address "+V.first+" "+V.mask,"no shutdown"],Sw102:["interface "+L,"no switchport","ip address "+V.last+" "+V.mask,"no shutdown"]}},
  {id:"t2",text:"サブネット"+V.net6+"は以下の要件を満たすこと：サブネットを16個に分割する／2番目のサブネットを使用する／Sw101・Sw102の"+L+"に固有の64ビットインターフェイス識別子を使用してIPv6 GUAを割り当てる。",
   steps:[
    {text:"Sw101の "+L+" に IPv6 アドレス "+V.sub6+" eui-64 を設定します",ref:["Sw101","固有の64ビットインターフェイス識別子を使用してIPv6 GUAを割り当てる"],dev:"Sw101",lines:["interface "+L,"ipv6 address "+V.sub6+" eui-64"],check:function(S){var i=S.Sw101.ifs[L];return !!i&&i.ipv6===V.sub6.toLowerCase()&&i.eui===true;}},
    {text:"Sw102の "+L+" に IPv6 アドレス "+V.sub6+" eui-64 を設定します",ref:["Sw102","固有の64ビットインターフェイス識別子を使用してIPv6 GUAを割り当てる"],dev:"Sw102",lines:["interface "+L,"ipv6 address "+V.sub6+" eui-64"],check:function(S){var i=S.Sw102.ifs[L];return !!i&&i.ipv6===V.sub6.toLowerCase()&&i.eui===true;}}],
   answer:{Sw101:["interface "+L,"ipv6 address "+V.sub6+" eui-64"],Sw102:["interface "+L,"ipv6 address "+V.sub6+" eui-64"]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標） */
function setPorts(sim,V){var P={};P["Sw101 "+V.linkIf]={x:228,y:77};P["Sw102 "+V.linkIf]={x:465,y:76};sim.topo.ports=P;}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS11=[
 {id:"l3",name:"L3ポート化",
  form:[["interface 〔IF〕","ポートに入る"],["no switchport","L3ポートにする"]],
  lines:function(v){return ["interface "+v.if,"no switchport"];},
  q:function(v){return v.dev+" の "+v.if+" を L3ポートにしなさい";},
  cases:function(){return [{dev:"Sw101",if:VALS.linkIf},{dev:"Sw102",if:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.l3===true;}},
 {id:"ip",name:"IPv4アドレス",
  form:[["interface 〔IF〕","ポートに入る"],["ip address 〔IP〕 〔マスク〕","IPアドレスを付ける"],["no shutdown","ポートを有効にする"]],
  lines:function(v){return ipLines(v.if,v.ip,v.mask);},
  q:function(v){return v.dev+" の "+v.if+" に IP アドレス "+v.ip+" "+v.mask+" を設定しなさい";},
  cases:function(){return [{dev:"Sw101",if:VALS.linkIf,ip:VALS.first,mask:VALS.mask},{dev:"Sw102",if:VALS.linkIf,ip:VALS.last,mask:VALS.mask}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ip===v.ip&&i.mask===v.mask&&i.shut===false;}},
 {id:"ip6eui",name:"IPv6アドレス(eui-64)",
  form:[["interface 〔IF〕","ポートに入る"],["ipv6 address 〔IPv6〕 eui-64","IPv6アドレス（後半は自動）"]],
  lines:function(v){return ["interface "+v.if,"ipv6 address "+v.ip6+" eui-64"];},
  q:function(v){return v.dev+" の "+v.if+" に IPv6 アドレス "+v.ip6+" eui-64 を設定しなさい";},
  cases:function(){return [{dev:"Sw101",if:VALS.linkIf,ip6:VALS.sub6},{dev:"Sw102",if:VALS.linkIf,ip6:VALS.sub6}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.ipv6===v.ip6.toLowerCase()&&i.eui===true;}}
];
CHUNKS11.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ） ===================== */
var COMBOS11=[
 {id:"l3ip",name:"L3ポート化＋IPv4アドレス",
  lines:function(v){return ["interface "+v.if,"no switchport","ip address "+v.ip+" "+v.mask,"no shutdown"];},
  q:function(v){return v.dev+" の "+v.if+" を L3ポートにし、IP アドレス "+v.ip+" "+v.mask+" を設定しなさい";},
  cases:function(){return [{dev:"Sw101",if:VALS.linkIf,ip:VALS.first,mask:VALS.mask},{dev:"Sw102",if:VALS.linkIf,ip:VALS.last,mask:VALS.mask}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.l3===true&&i.ip===v.ip&&i.mask===v.mask&&i.shut===false;}}
];
COMBOS11.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[11]={name:"IPv4 and IPv6 Deployment",valsets:VALSETS11,build:buildSim,setPorts:setPorts,chunks:CHUNKS11,combos:COMBOS11,img:TOPO_IMGS[11]};
})();
