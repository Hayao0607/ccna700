/* ===================== SIM 26：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。OSPF のプロセス ID と 3 本のリンクのネットワーク（R1 の 2 つのポートのアドレスを含む）を
   一緒に変える（機器名・ポート名・エリア 0・優先度 255 は変えない）。R1 のポートのアドレスは図に無く、show で読む */
var VALSETS26=[
 {pid:33,n13:"10.0.33.0/29",e1:"10.0.33.1",n12:"10.0.22.0/30",e0:"10.0.22.1",n32:"10.0.233.0/28"},
 {pid:44,n13:"10.0.44.0/29",e1:"10.0.44.1",n12:"10.0.24.0/30",e0:"10.0.24.1",n32:"10.0.244.0/28"},
 {pid:55,n13:"10.0.55.0/29",e1:"10.0.55.1",n12:"10.0.25.0/30",e0:"10.0.25.1",n32:"10.0.255.0/28"}
];
VALSETS26.forEach(function(v){
 v.dev=["R1"];v.ifs=["e0/0","e0/1"];
 v.pri=255;v.area=0;
 v.r12If="e0/0";v.r13If="e0/1";
 /* 初期設定：R1 の 2 つのポートのアドレス（PDF の show ip interface brief の出力）。
    初期設定で作ったポートは有効になるので no shutdown は書かない */
 v.pre={R1:["interface e0/0","ip address "+v.e0+" 255.255.255.252",
            "interface e0/1","ip address "+v.e1+" 255.255.255.248"]};
});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function ridLines(pid,ip){return ["router ospf "+pid,"router-id "+ip];}
function ifospfLines(ifn,pid,area){return ["interface "+ifn,"ip ospf "+pid+" area "+area];}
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
function ifospfCheck(dev,ifn,pid,area){return function(S){return ifAll(S[dev],ifn,function(i){return !!i.ospf&&i.ospf.pid===pid&&i.ospf.area===area;});};}
function buildSim(V){
 var P=V.pid,AR=V.area,PR=V.pri,I0=V.r12If,I1=V.r13If;
 return {
 no:26,
 guide:"以下のタスクに従って、R1 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"R1":{l:40,t:4,w:18,h:15},"R2":{l:79,t:78,w:17,h:14},"R3":{l:3,t:77,w:17,h:14}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1716×1348。図_SIM26_600.png の文字位置の実測値）。
    斜めの表記は rot（実測の角度を整数に丸めた値）。R3–R2 の線には札が無い（図にポート名が書かれていないため） */
 topo:{w:1716,h:1348,
  ports:{},
  links:[
   {ports:["R1 "+I1],x1:747,y1:260,x2:190,y2:1037,label:{x:374,y:644},labelPad:0},
   {ports:["R1 "+I0],x1:901,y1:260,x2:1451,y2:1043,label:{x:1271,y:655},labelPad:0},
   {ports:[],x1:345,y1:1132,x2:1354,y2:1143,label:{x:897,y:1087},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:0,rot:-55,lines:[[{t:V.n13,v:"ip"}]]},
   {link:1,rot:53,lines:[[{t:V.n12,v:"ip"}]]},
   {link:2,lines:[[{t:V.n32,v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"R1でOSPFを次のように構成します。プロセスID "+P+"を使用する／ルーターIDとしてE0/1のIPアドレスを使用する。",
   steps:[
    {text:"R1で show ip interface brief を打ち、"+I1+" のアドレスを調べます",
     ref:["ルーターIDとしてE0/1のIPアドレスを使用する"],
     dev:"R1",kind:"show",lines:["show ip interface brief"],
     vals:[{k:"R1 の "+I1,v:V.e1},{k:"R1 の "+I0,v:V.e0}],
     check:function(S){return S.R1.shown["show-ip-brief"]===true;}},
    {text:"R1の OSPF "+P+" で、ルーター ID を "+V.e1+"（"+I1+" のアドレス）にします",
     ref:["ルーターIDとしてE0/1のIPアドレスを使用する","プロセスID "+P+"を使用する"],
     dev:"R1",lines:ridLines(P,V.e1),check:ridCheck("R1",P,V.e1)}],
   answer:{R1:ridLines(P,V.e1)}},
  {id:"t2",text:"R1は、エリア"+AR+"のDRとなるようにします。OSPFプロセスのネットワークステートメントは使用しないでください。",
   steps:[
    {text:"R1の "+I0+" で、OSPF "+P+" のエリア "+AR+" を有効にします",
     ref:["OSPFプロセスのネットワークステートメントは使用しないでください"],
     dev:"R1",lines:ifospfLines(I0,P,AR),check:ifospfCheck("R1",I0,P,AR)},
    {text:"R1の "+I0+" の OSPF 優先度を "+PR+" にします",
     ref:["エリア"+AR+"のDRとなるように"],
     dev:"R1",lines:priLines(I0,PR,false),check:priCheck("R1",I0,PR)},
    {text:"R1の "+I1+" で、OSPF "+P+" のエリア "+AR+" を有効にします",
     ref:["OSPFプロセスのネットワークステートメントは使用しないでください"],
     dev:"R1",lines:ifospfLines(I1,P,AR),check:ifospfCheck("R1",I1,P,AR)},
    {text:"R1の "+I1+" の OSPF 優先度を "+PR+" にし、OSPF プロセスをリセットします（問いに y と答えます）",
     ref:["エリア"+AR+"のDRとなるように"],
     dev:"R1",lines:priLines(I1,PR,true),check:priCheck("R1",I1,PR)}],
   /* 模範解答は原文どおり、同じポートに続けて打つ 2 行の前の interface を 1 回だけにする */
   answer:{R1:["interface "+I0,"ip ospf "+P+" area "+AR,"ip ospf priority "+PR,
               "interface "+I1,"ip ospf "+P+" area "+AR,"ip ospf priority "+PR,
               "clear ip ospf process"]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM26_600.png の文字位置の実測値） */
function setPorts(sim,V){
 var P={};
 P["R1 "+V.r12If]={x:1049,y:264};P["R1 "+V.r13If]={x:596,y:268};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS26=[
 {id:"rid",name:"ルーターID",
  form:[["router ospf 〔番号〕","OSPF に入る（番号はプロセス ID）"],["router-id 〔IP〕","ルーター ID を決める"]],
  lines:function(v){return ridLines(v.pid,v.ip);},
  q:function(v){return v.dev+" の OSPF "+v.pid+" に ルーター ID "+v.ip+" を設定しなさい";},
  /* 答える機器は R1 の 1 台なので、機器を変えずに値を変えて足す（決定19 の (1)。どちらも show の出力から読める） */
  cases:function(){return [{dev:"R1",pid:VALS.pid,ip:VALS.e1},{dev:"R1",pid:VALS.pid,ip:VALS.e0}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.rid===v.ip;}},
 {id:"ospfif",name:"OSPFポート設定",
  form:[["interface 〔IF〕","ポートに入る"],["ip ospf 〔番号〕 area 〔番号〕","このポートで OSPF を使う"]],
  lines:function(v){return ifospfLines(v.if,v.pid,v.area);},
  q:function(v){return v.dev+" の "+v.if+" で OSPF "+v.pid+" の エリア "+v.area+" を有効にしなさい";},
  cases:function(){return [{dev:"R1",if:VALS.r12If,pid:VALS.pid,area:VALS.area},{dev:"R1",if:VALS.r13If,pid:VALS.pid,area:VALS.area}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return !!i.ospf&&i.ospf.pid===v.pid&&i.ospf.area===v.area;});}},
 {id:"pri",name:"OSPF優先度",post:[],
  /* お手本は形で切り替える（リセットを含む形は end のあとに clear ip ospf process → y）。
     end を form の行として持つので post は空にする（既定の POST に任せると end が二重になる） */
  form:function(v){return priForm(v.clr);},
  seq:function(v){return priSeq(v.if,v.pri,v.clr);},
  lines:function(v){return priLines(v.if,v.pri,v.clr);},
  q:function(v){return v.dev+" の "+v.if+" の OSPF 優先度を "+v.pri+" に設定しなさい"+(v.clr?"（そのあと OSPF プロセスをリセットしなさい）":"");},
  cases:function(){return [{dev:"R1",if:VALS.r12If,pri:VALS.pri},{dev:"R1",if:VALS.r13If,pri:VALS.pri,clr:true}];},
  ok:priOk}
];
CHUNKS26.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝タスク2 で続けて出る 2 組） ===================== */
var COMBOS26=[
 {id:"ifpri",name:"OSPFポート設定＋OSPF優先度",post:[],
  seq:function(v){var l=["enable","configure terminal","interface "+v.if,"ip ospf "+v.pid+" area "+v.area,"ip ospf priority "+v.pri,"end"];if(v.clr)l.push("clear ip ospf process","y");return l;},
  lines:function(v){var l=["interface "+v.if,"ip ospf "+v.pid+" area "+v.area,"ip ospf priority "+v.pri];if(v.clr)l.push("clear ip ospf process","y");return l;},
  q:function(v){return v.dev+" の "+v.if+" で OSPF "+v.pid+" の エリア "+v.area+" を有効にし、OSPF 優先度を "+v.pri+" に設定しなさい"+(v.clr?"（そのあと OSPF プロセスをリセットしなさい）":"");},
  cases:function(){return [{dev:"R1",if:VALS.r12If,pid:VALS.pid,area:VALS.area,pri:VALS.pri},
                           {dev:"R1",if:VALS.r13If,pid:VALS.pid,area:VALS.area,pri:VALS.pri,clr:true}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return !!i.ospf&&i.ospf.pid===v.pid&&i.ospf.area===v.area&&i.ospfPri===v.pri;})&&(!v.clr||st.ospfCleared===true);}},
 {id:"priif",name:"OSPF優先度＋OSPFポート設定",
  lines:function(v){return ["interface "+v.if,"ip ospf priority "+v.pri,"interface "+v.if2,"ip ospf "+v.pid+" area "+v.area];},
  q:function(v){return v.dev+" の "+v.if+" の OSPF 優先度を "+v.pri+" にし、"+v.if2+" で OSPF "+v.pid+" の エリア "+v.area+" を有効にしなさい";},
  cases:function(){return [{dev:"R1",if:VALS.r12If,if2:VALS.r13If,pid:VALS.pid,area:VALS.area,pri:VALS.pri}];},
  ok:function(st,v){return ifAll(st,v.if,function(i){return i.ospfPri===v.pri;})&&ifAll(st,v.if2,function(i){return !!i.ospf&&i.ospf.pid===v.pid&&i.ospf.area===v.area;});}}
];
COMBOS26.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[26]={name:"OSPF Configuration Sim 3",valsets:VALSETS26,build:buildSim,setPorts:setPorts,chunks:CHUNKS26,combos:COMBOS26,img:TOPO_IMGS[26]};
})();
