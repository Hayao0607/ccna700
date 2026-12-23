/* ===================== SIM 4：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。3本のリンクのネットワーク（末尾は .1／.2／.3）と Loopback0・Loopback1、
   OSPF のプロセス ID を一緒に変える（機器名・ポート名・エリア 0・優先度 255・ワイルドカード 0.0.0.0 は変えない） */
var VALSETS04=[
 {pid:1,
  n:{r12:"10.10.12.0/24",r13:"10.10.13.0/24",r23:"10.10.23.0/24"},
  a:{R1_12:"10.10.12.1",R2_12:"10.10.12.2",R1_13:"10.10.13.1",R3_13:"10.10.13.3",R2_23:"10.10.23.2",R3_23:"10.10.23.3"},
  l1:{R1:"192.168.1.1",R2:"192.168.2.2",R3:"192.168.3.3"},
  l0:{R1:"10.10.1.1",R2:"10.10.2.2",R3:"10.10.3.3"}},
 {pid:10,
  n:{r12:"10.20.12.0/24",r13:"10.20.13.0/24",r23:"10.20.23.0/24"},
  a:{R1_12:"10.20.12.1",R2_12:"10.20.12.2",R1_13:"10.20.13.1",R3_13:"10.20.13.3",R2_23:"10.20.23.2",R3_23:"10.20.23.3"},
  l1:{R1:"192.168.11.1",R2:"192.168.12.2",R3:"192.168.13.3"},
  l0:{R1:"10.20.1.1",R2:"10.20.2.2",R3:"10.20.3.3"}},
 {pid:100,
  n:{r12:"172.16.12.0/24",r13:"172.16.13.0/24",r23:"172.16.23.0/24"},
  a:{R1_12:"172.16.12.1",R2_12:"172.16.12.2",R1_13:"172.16.13.1",R3_13:"172.16.13.3",R2_23:"172.16.23.2",R3_23:"172.16.23.3"},
  l1:{R1:"192.168.21.1",R2:"192.168.22.2",R3:"192.168.23.3"},
  l0:{R1:"172.16.1.1",R2:"172.16.2.2",R3:"172.16.3.3"}}
];
VALSETS04.forEach(function(v){
 v.dev=["R1","R2","R3"];v.ifs=["e0/0","e0/1","e0/2"];
 v.pri=255;v.wild="0.0.0.0";v.area=0;
 v.r12If="e0/0";v.r13If="e0/1";v.r23If="e0/2";
 /* 初期設定：各ポートと Loopback0・Loopback1 のアドレス（採点には使わない。値は図にある）。
    初期設定で作ったポートは有効になるので no shutdown は書かない */
 var M="255.255.255.0",M32="255.255.255.255";
 v.pre={
  R1:["interface e0/0","ip address "+v.a.R1_12+" "+M,
      "interface e0/1","ip address "+v.a.R1_13+" "+M,
      "interface Loopback0","ip address "+v.l0.R1+" "+M32,
      "interface Loopback1","ip address "+v.l1.R1+" "+M],
  R2:["interface e0/0","ip address "+v.a.R2_12+" "+M,
      "interface e0/2","ip address "+v.a.R2_23+" "+M,
      "interface Loopback0","ip address "+v.l0.R2+" "+M32,
      "interface Loopback1","ip address "+v.l1.R2+" "+M],
  R3:["interface e0/1","ip address "+v.a.R3_13+" "+M,
      "interface e0/2","ip address "+v.a.R3_23+" "+M,
      "interface Loopback0","ip address "+v.l0.R3+" "+M32,
      "interface Loopback1","ip address "+v.l1.R3+" "+M]};
});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function ridLines(pid,ip){return ["router ospf "+pid,"router-id "+ip];}
function advLines(pid,ip,wild,area){return ["router ospf "+pid,"network "+ip+" "+wild+" area "+area];}
function p2pLines(ifn){return ["interface "+ifn,"ip ospf network point-to-point"];}
/* OSPF優先度：その機器・そのタスクで最後に打つ形は、続けて OSPF プロセスのリセットまで打つ（clr） */
function priLines(ifn,pri,clr){var l=["interface "+ifn,"ip ospf priority "+pri];if(clr)l.push("clear ip ospf process","y");return l;}
function priSeq(ifn,pri,clr){var l=["enable","configure terminal","interface "+ifn,"ip ospf priority "+pri,"end"];if(clr)l.push("clear ip ospf process","y");return l;}
function priForm(clr){
 var f=[["interface 〔IF〕","ポートに入る"],["ip ospf priority 〔番号〕","DR になりやすさ（255 が最大）"],["end","特権モードに戻る"]];
 return clr?f.concat([["clear ip ospf process","OSPF をやり直す"],["y","問いに答える"]]):f;
}
/* 塊の達成：リセットを含む形は y まで打ったとき */
function priOk(st,v){return ifAll(st,v.if,function(i){return i.ospfPri===v.pri;})&&(!v.clr||st.ospfCleared===true);}
/* タスクの手順の達成：優先度の部分だけ（確認テストの要件と同じ判定） */
function priCheck(dev,ifn,pri){return function(S){return ifAll(S[dev],ifn,function(i){return i.ospfPri===pri;});};}
function ridCheck(dev,pid,ip){return function(S){var o=S[dev].ospf;return !!o&&o.pid===pid&&o.rid===ip;};}
function advCheck(dev,pid,ip,wild,area){return function(S){var o=S[dev].ospf;return !!o&&o.pid===pid&&o.networks.some(function(x){return x.ip===ip&&x.wild===wild&&x.area===area;});};}
function p2pCheck(dev,ifn){return function(S){return ifAll(S[dev],ifn,function(i){return i.ospfNet==="p2p";});};}
function buildSim(V){
 var P=V.pid,A=V.a,L0=V.l0,L1=V.l1,W=V.wild,AR=V.area,PR=V.pri;
 var I12=V.r12If,I13=V.r13If,I23=V.r23If;
 var tail=function(ip){return "."+ip.split(".")[3];};
 return {
 no:4,
 guide:"以下のタスクに従って、R1、R2、R3 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"R1":{l:51,t:21,w:11,h:10},"R2":{l:28,t:72,w:11,h:10},"R3":{l:75,t:72,w:11,h:10}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1164×815。図_SIM04.png の文字位置の実測値）。
    斜めの表記は rot（実測の角度を整数に丸めた値）。末尾だけの表記（.1）は同じ線のネットワークに入るときだけ光る */
 topo:{w:1164,h:815,
  ports:{},
  links:[
   {ports:["R1 "+I12,"R2 "+I12],x1:615,y1:254,x2:385,y2:583,label:{x:461,y:422},labelPad:0},
   {ports:["R1 "+I13,"R3 "+I13],x1:681,y1:254,x2:913,y2:585,label:{x:835,y:426},labelPad:0},
   {ports:["R2 "+I23,"R3 "+I23],x1:458,y1:628,x2:872,y2:629,label:{x:680,y:608},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:0,rot:-55,lines:[[{t:V.n.r12,v:"ip"}]]},
   {link:1,rot:52,lines:[[{t:V.n.r13,v:"ip"}]]},
   {link:2,lines:[[{t:V.n.r23,v:"ip"}]]},
   {link:0,at:{x:616,y:295},lines:[[{t:tail(A.R1_12),v:"ip"}]]},
   {link:1,at:{x:676,y:296},lines:[[{t:tail(A.R1_13),v:"ip"}]]},
   {link:0,at:{x:417,y:575},lines:[[{t:tail(A.R2_12),v:"ip"}]]},
   {link:1,at:{x:873,y:577},lines:[[{t:tail(A.R3_13),v:"ip"}]]},
   {link:2,at:{x:474,y:609},lines:[[{t:tail(A.R2_23),v:"ip"}]]},
   {link:2,at:{x:847,y:614},lines:[[{t:tail(A.R3_23),v:"ip"}]]},
   {at:{x:221,y:284},lines:[[{t:"OSPF Process ID "},{t:String(P),v:"num"}]]},
   {at:{x:224,y:334},lines:[[{t:"Area "+AR}]]},
   {at:{x:521,y:87}, anchor:"start",lines:[[{t:"L1: "},{t:L1.R1+"/24",v:"ip"}]]},
   {at:{x:520,y:127},anchor:"start",lines:[[{t:"L0: "},{t:L0.R1+"/32",v:"ip"}]]},
   {at:{x:238,y:746},anchor:"start",lines:[[{t:"L0: "},{t:L0.R2+"/32",v:"ip"}]]},
   {at:{x:237,y:786},anchor:"start",lines:[[{t:"L1: "},{t:L1.R2+"/24",v:"ip"}]]},
   {at:{x:819,y:749},anchor:"start",lines:[[{t:"L0: "},{t:L0.R3+"/32",v:"ip"}]]},
   {at:{x:819,y:790},anchor:"start",lines:[[{t:"L1: "},{t:L1.R3+"/24",v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"R1およびR2ルータIDを、それらの間で共有されているリンクのインターフェイスIPアドレスを使用して設定します。",
   steps:[
    {text:"構成図で R1 と R2 をつなぐリンクのアドレスと、OSPF のプロセス ID を確認します",
     kind:"topo",focus:{l:3,t:20,w:59,h:51},
     vals:[{k:"R1 の "+I12+"（R2 側）",v:A.R1_12},{k:"R2 の "+I12+"（R1 側）",v:A.R2_12},{k:"OSPF のプロセス ID",v:P}],
     check:function(S){return S._topo.t1===true;}},
    {text:"R1の OSPF "+P+" で、ルーター ID を "+A.R1_12+"（"+I12+" のアドレス）にします",
     ref:["R1およびR2ルータIDを","共有されているリンクのインターフェイスIPアドレス"],
     dev:"R1",lines:ridLines(P,A.R1_12),check:ridCheck("R1",P,A.R1_12)},
    {text:"R2の OSPF "+P+" で、ルーター ID を "+A.R2_12+"（"+I12+" のアドレス）にします",
     ref:["R1およびR2ルータIDを","共有されているリンクのインターフェイスIPアドレス"],
     dev:"R2",lines:ridLines(P,A.R2_12),check:ridCheck("R2",P,A.R2_12)}],
   answer:{R1:ridLines(P,A.R1_12),R2:ridLines(P,A.R2_12)}},
  {id:"t2",text:"R1およびR3に面するR2リンクを最大値で設定します。R2はDRにします。R2に面するR1およびR3リンクは、DR選択のデフォルトのOSPF設定のままにします。",
   steps:[
    {text:"R2の "+I12+"（R1 側）の OSPF 優先度を最大値の "+PR+" にします",
     ref:["R1およびR3に面するR2リンクを最大値で設定します","R2はDRにします"],
     dev:"R2",lines:priLines(I12,PR,false),check:priCheck("R2",I12,PR)},
    {text:"R2の "+I23+"（R3 側）の OSPF 優先度を "+PR+" にし、OSPF プロセスをリセットします（問いに y と答えます）",
     ref:["R1およびR3に面するR2リンクを最大値で設定します","R2はDRにします"],
     dev:"R2",lines:priLines(I23,PR,true),check:priCheck("R2",I23,PR)}],
   answer:{R2:["interface "+I12,"ip ospf priority "+PR,"interface "+I23,"ip ospf priority "+PR,"end","clear ip ospf process"]}},
  {id:"t3",text:"ホストワイルドカードマスクを使用して、3台のルータすべてがそれぞれのLoopback1ネットワークをアドバタイズするように設定します。",
   steps:[
    {text:"構成図で各ルータの Loopback1 のアドレスを確認します",
     kind:"topo",focus:{l:2,t:5,w:93,h:93},
     vals:[{k:"R1 の Loopback1",v:L1.R1},{k:"R2 の Loopback1",v:L1.R2},{k:"R3 の Loopback1",v:L1.R3}],
     check:function(S){return S._topo.t3===true;}},
    {text:"R1の OSPF "+P+" で、"+L1.R1+"（Loopback1）をワイルドカード "+W+" でエリア "+AR+" に広告します",
     ref:["それぞれのLoopback1ネットワークをアドバタイズ","ホストワイルドカードマスク"],
     dev:"R1",lines:advLines(P,L1.R1,W,AR),check:advCheck("R1",P,L1.R1,W,AR)},
    {text:"R2の OSPF "+P+" で、"+L1.R2+" を同じように広告します",
     ref:["それぞれのLoopback1ネットワークをアドバタイズ","ホストワイルドカードマスク"],
     dev:"R2",lines:advLines(P,L1.R2,W,AR),check:advCheck("R2",P,L1.R2,W,AR)},
    {text:"R3の OSPF "+P+" で、"+L1.R3+" を同じように広告します",
     ref:["それぞれのLoopback1ネットワークをアドバタイズ","ホストワイルドカードマスク"],
     dev:"R3",lines:advLines(P,L1.R3,W,AR),check:advCheck("R3",P,L1.R3,W,AR)}],
   answer:{R1:advLines(P,L1.R1,W,AR),R2:advLines(P,L1.R2,W,AR),R3:advLines(P,L1.R3,W,AR)}},
  {id:"t4",text:"R1とR3間のリンクを設定して、他のOSPFルータを追加する機能を無効にします。",
   steps:[
    {text:"R1の "+I13+"（R3 側）の OSPF ネットワークタイプをポイントツーポイントにします",
     ref:["R1とR3間のリンクを設定して"],
     dev:"R1",lines:p2pLines(I13),check:p2pCheck("R1",I13)},
    {text:"R3の "+I13+"（R1 側）の OSPF ネットワークタイプをポイントツーポイントにします",
     ref:["R1とR3間のリンクを設定して"],
     dev:"R3",lines:p2pLines(I13),check:p2pCheck("R3",I13)}],
   answer:{R1:p2pLines(I13),R3:p2pLines(I13)}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM04.png の文字位置の実測値） */
function setPorts(sim,V){
 var P={};
 P["R1 "+V.r12If]={x:551,y:241};P["R1 "+V.r13If]={x:751,y:243};
 P["R2 "+V.r12If]={x:357,y:550};P["R2 "+V.r23If]={x:489,y:659};
 P["R3 "+V.r13If]={x:941,y:564};P["R3 "+V.r23If]={x:838,y:660};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS04=[
 {id:"rid",name:"ルーターID",
  form:[["router ospf 〔番号〕","OSPF に入る（番号はプロセス ID）"],["router-id 〔IP〕","ルーター ID を決める"]],
  lines:function(v){return ridLines(v.pid,v.ip);},
  q:function(v){return v.dev+" の OSPF "+v.pid+" に ルーター ID "+v.ip+" を設定しなさい";},
  cases:function(){return [{dev:"R1",pid:VALS.pid,ip:VALS.a.R1_12},{dev:"R2",pid:VALS.pid,ip:VALS.a.R2_12}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.rid===v.ip;}},
 {id:"pri",name:"OSPF優先度",post:[],
  /* お手本は形で切り替える（リセットを含む形は end のあとに clear ip ospf process → y）。
     end を form の行として持つので post は空にする（既定の POST に任せると end が二重になる） */
  form:function(v){return priForm(v.clr);},
  seq:function(v){return priSeq(v.if,v.pri,v.clr);},
  lines:function(v){return priLines(v.if,v.pri,v.clr);},
  q:function(v){return v.dev+" の "+v.if+" の OSPF 優先度を "+v.pri+" に設定しなさい"+(v.clr?"（そのあと OSPF プロセスをリセットしなさい）":"");},
  cases:function(){return [{dev:"R2",if:VALS.r12If,pri:VALS.pri},{dev:"R2",if:VALS.r23If,pri:VALS.pri,clr:true}];},
  ok:priOk},
 {id:"adv",name:"アドバタイズ",
  form:[["router ospf 〔番号〕","OSPF に入る（番号はプロセス ID）"],["network 〔IP〕 〔ワイルドカード〕 area 〔番号〕","OSPF に広告する"]],
  lines:function(v){return advLines(v.pid,v.ip,v.wild,v.area);},
  q:function(v){return v.dev+" の OSPF "+v.pid+" で "+v.ip+" を ワイルドカード "+v.wild+" で エリア "+v.area+" に広告しなさい";},
  cases:function(){return [{dev:"R1",pid:VALS.pid,ip:VALS.l1.R1,wild:VALS.wild,area:VALS.area},
                           {dev:"R2",pid:VALS.pid,ip:VALS.l1.R2,wild:VALS.wild,area:VALS.area},
                           {dev:"R3",pid:VALS.pid,ip:VALS.l1.R3,wild:VALS.wild,area:VALS.area}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.networks.some(function(x){return x.ip===v.ip&&x.wild===v.wild&&x.area===v.area;});}},
 {id:"p2p",name:"ポイントツーポイント",
  form:[["interface 〔IF〕","ポートに入る"],["ip ospf network point-to-point","相手が1台のリンクにする"]],
  lines:function(v){return p2pLines(v.if);},
  q:function(v){return v.dev+" の "+v.if+" を ポイントツーポイント にしなさい";},
  cases:function(){return [{dev:"R1",if:VALS.r13If},{dev:"R3",if:VALS.r13If}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.ospfNet==="p2p";});}}
];
CHUNKS04.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ。無し） ===================== */
var COMBOS04=[];
PROBLEMS[4]={name:"OSPF Configuration",valsets:VALSETS04,build:buildSim,setPorts:setPorts,chunks:CHUNKS04,combos:COMBOS04,img:TOPO_IMGS[4]};
})();
