/* ===================== SIM 36：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。OSPF のプロセス ID・Loopback0 のアドレス・3 本のリンクのネットワークを一緒に変える
   （機器名・ポート名・エリア 0・優先度 255・1台だけを指すワイルドカード 0.0.0.0 は変えない）。
   プレフィックス長は 3 つの組で同じ（/32・/30・/29・/28） */
var VALSETS36=[
 {pid:111,lo:"10.110.110.110",n12:"10.0.112.0",n13:"10.0.113.0",n32:"10.0.213.0"},
 {pid:121,lo:"10.120.120.120",n12:"10.0.122.0",n13:"10.0.123.0",n32:"10.0.223.0"},
 {pid:131,lo:"10.130.130.130",n12:"10.0.132.0",n13:"10.0.133.0",n32:"10.0.233.0"}
];
VALSETS36.forEach(function(v){
 v.dev=["HQ1"];v.ifs=["e0/0","e0/1"];
 v.pri=255;v.area=0;v.wild="0.0.0.0";
 v.loIf="Loopback0";v.hq2If="e0/0";v.hq3If="e0/1";v.rangeIf="e0/0 - 1";
 v.loMask="255.255.255.255";
 v.mask12="255.255.255.252";v.wild12="0.0.0.3";
 v.mask13="255.255.255.248";v.wild13="0.0.0.7";
 v.e0=v.n12.replace(/\.0$/,".1");/* HQ2 側（/30 の最初のホスト） */
 v.e1=v.n13.replace(/\.0$/,".1");/* HQ3 側（/29 の最初のホスト） */
 /* 初期設定：ホスト名と Loopback0・e0/0・e0/1 のアドレス（show running-config で読む）。
    初期設定で作ったポートは有効になるので no shutdown は書かない */
 v.pre={HQ1:["hostname HQ1",
             "interface "+v.loIf,"ip address "+v.lo+" "+v.loMask,
             "interface "+v.hq2If,"ip address "+v.e0+" "+v.mask12,
             "interface "+v.hq3If,"ip address "+v.e1+" "+v.mask13]};
});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function isRange(ifn){return ifn.indexOf(" - ")>=0;}
function ifLine(ifn){return (isRange(ifn)?"interface range ":"interface ")+ifn;}
function ridLines(pid,ip){return ["router ospf "+pid,"router-id "+ip];}
function advLines(pid,ip,wild,area){return ["router ospf "+pid,"network "+ip+" "+wild+" area "+area];}
/* OSPF優先度（範囲形・リセットを含む形）：この問題では優先度を打つのが最後なので、続けて OSPF プロセスのリセットまで打つ（決定20） */
function priLines(ifn,pri){return [ifLine(ifn),"ip ospf priority "+pri,"clear ip ospf process","y"];}
function priSeq(ifn,pri){return ["enable","configure terminal",ifLine(ifn),"ip ospf priority "+pri,"end","clear ip ospf process","y"];}
function priForm(ifn){
 return [[isRange(ifn)?"interface range 〔IF〕":"interface 〔IF〕",isRange(ifn)?"ポートの範囲に入る":"ポートに入る"],
         ["ip ospf priority 〔番号〕","DR になりやすさ（255 が最大）"],
         ["end","特権モードに戻る"],
         ["clear ip ospf process","OSPF をやり直す"],
         ["y","問いに答える"]];
}
/* 塊の達成：リセットの y まで打ったとき */
function priOk(st,v){return ifAll(st,v.if,function(i){return i.ospfPri===v.pri;})&&st.ospfCleared===true;}
/* タスクの手順の達成：優先度の部分だけ（確認テストの要件と同じ判定。リセットは保存した設定に残らない） */
function priCheck(dev,ifn,pri){return function(S){return ifAll(S[dev],ifn,function(i){return i.ospfPri===pri;});};}
function ridCheck(dev,pid,ip){return function(S){var o=S[dev].ospf;return !!o&&o.pid===pid&&o.rid===ip;};}
function advCheck(dev,pid,ip,wild,area){return function(S){var o=S[dev].ospf;return !!o&&o.pid===pid&&o.networks.some(function(x){return x.ip===ip&&x.wild===wild&&x.area===area;});};}
function buildSim(V){
 var P=V.pid,AR=V.area,PR=V.pri,W=V.wild,R=V.rangeIf;
 var LO=V.loIf,I0=V.hq2If,I1=V.hq3If;
 return {
 no:36,
 guide:"以下のタスクに従って、HQ1 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{HQ1:{l:42,t:83,w:16,h:10},HQ2:{l:77,t:28,w:15,h:10},HQ3:{l:10,t:27,w:16,h:10}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1558×1522。図_SIM36_600.png の文字位置の実測値）。
    斜めの表記は rot（実測の角度）。図にポート名は無いので札は貼らない（アドレスとポート名は show で読む） */
 topo:{w:1558,h:1522,
  ports:{},
  links:[
   {ports:[],x1:1194,y1:498,x2:392,y2:493,label:{x:789,y:481},labelPad:0},
   {ports:["HQ1 "+I1],x1:736,y1:1259,x2:253,y2:574,label:{x:524,y:853},labelPad:0},
   {ports:["HQ1 "+I0],x1:1339,y1:573,x2:832,y2:1259,label:{x:1038,y:850},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:0,lines:[[{t:V.n32+"/28",v:"ip"}]]},
   {link:1,rot:56,lines:[[{t:V.n13+"/29",v:"ip"}]]},
   {link:2,rot:-54,lines:[[{t:V.n12+"/30",v:"ip"}]]},
   {at:{x:769,y:745},lines:[[{t:"Area "+AR}]]}]},
 tasks:[
  {id:"t1",text:"HQ1でOSPFを設定し、HQ2とHQ3がネイバーになるようにします。プロセスID "+P+"を使用します／ルータIDとしてLo0 IPを使用します／使用されているプレフィックスと一致するように逆サブネットマスクを使用して、接続されたネットワークをアドバタイズします。",
   steps:[
    {text:"HQ1で show running-config を打ち、"+LO+"・"+I0+"・"+I1+" のアドレスとサブネットマスクを調べます",
     ref:["使用されているプレフィックスと一致するように"],
     dev:"HQ1",kind:"show",lines:["show running-config"],
     vals:[{k:"HQ1 の "+LO,v:V.lo+"　サブネットマスク "+V.loMask},
           {k:"HQ1 の "+I0+"（HQ2 側）",v:V.e0+"　サブネットマスク "+V.mask12},
           {k:"HQ1 の "+I1+"（HQ3 側）",v:V.e1+"　サブネットマスク "+V.mask13}],
     check:function(S){return S.HQ1.shown["show-run"]===true;}},
    {text:I0+" と "+I1+" のアドレスとサブネットマスクから、ネットワークとワイルドカードマスクを計算します",
     ref:["使用されているプレフィックスと一致するように"],
     kind:"calc",
     vals:[{k:I0+" のネットワーク",v:V.n12},{k:I0+" のワイルドカードマスク",v:V.wild12},
           {k:I1+" のネットワーク",v:V.n13},{k:I1+" のワイルドカードマスク",v:V.wild13}]},
    {text:"HQ1の OSPF "+P+" で、ルーター ID を "+V.lo+"（"+LO+"）にします",
     ref:["プロセスID "+P+"を使用します","ルータIDとしてLo0 IPを使用します"],
     dev:"HQ1",lines:ridLines(P,V.lo),check:ridCheck("HQ1",P,V.lo)},
    {text:"HQ1の OSPF "+P+" で、"+V.lo+"（"+LO+"）を1台だけを指すワイルドカード "+W+" でエリア "+AR+" に広告します",
     ref:["逆サブネットマスクを使用して、接続されたネットワークをアドバタイズします","HQ2とHQ3がネイバーになるようにします"],
     dev:"HQ1",lines:advLines(P,V.lo,W,AR),check:advCheck("HQ1",P,V.lo,W,AR)},
    {text:"HQ1の OSPF "+P+" で、"+V.n12+"（"+I0+" のネットワーク）をワイルドカード "+V.wild12+" でエリア "+AR+" に広告します",
     ref:["逆サブネットマスクを使用して、接続されたネットワークをアドバタイズします","HQ2とHQ3がネイバーになるようにします"],
     dev:"HQ1",lines:advLines(P,V.n12,V.wild12,AR),check:advCheck("HQ1",P,V.n12,V.wild12,AR)},
    {text:"HQ1の OSPF "+P+" で、"+V.n13+"（"+I1+" のネットワーク）をワイルドカード "+V.wild13+" でエリア "+AR+" に広告します",
     ref:["逆サブネットマスクを使用して、接続されたネットワークをアドバタイズします","HQ2とHQ3がネイバーになるようにします"],
     dev:"HQ1",lines:advLines(P,V.n13,V.wild13,AR),check:advCheck("HQ1",P,V.n13,V.wild13,AR)}],
   answer:{HQ1:["router ospf "+P,"router-id "+V.lo,
                "network "+V.lo+" "+W+" area "+AR,
                "network "+V.n12+" "+V.wild12+" area "+AR,
                "network "+V.n13+" "+V.wild13+" area "+AR]}},
  {id:"t2",text:"すべてのリンクでHQ1が常にエリア"+AR+"のDRになるようにします。",
   steps:[
    {text:"HQ1で show ip interface brief を打ち、HQ2・HQ3 側のポートを確認します",
     dev:"HQ1",kind:"show",lines:["show ip interface brief"],
     vals:[{k:"HQ1 の HQ2 側のポート",v:I0},{k:"HQ1 の HQ3 側のポート",v:I1}],
     check:function(S){return S.HQ1.shown["show-ip-brief"]===true;}},
    {text:"HQ1の "+R+" の OSPF 優先度を最大値の "+PR+" にし、OSPF プロセスをリセットします（問いに y と答えます）",
     ref:["すべてのリンクでHQ1が常にエリア"+AR+"のDRになるようにします"],
     dev:"HQ1",lines:priLines(R,PR),check:priCheck("HQ1",R,PR)}],
   answer:{HQ1:[ifLine(R),"ip ospf priority "+PR,"clear ip ospf process"]}}
 ]};
}
/* ポート名の札の位置：図にポート名が無いので札は貼らない */
function setPorts(sim,V){sim.topo.ports={};}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS36=[
 {id:"rid",name:"ルーターID",
  form:[["router ospf 〔番号〕","OSPF に入る（番号はプロセス ID）"],["router-id 〔IP〕","ルーター ID を決める"]],
  lines:function(v){return ridLines(v.pid,v.ip);},
  q:function(v){return v.dev+" の OSPF "+v.pid+" に ルーター ID "+v.ip+" を設定しなさい";},
  /* 答える機器は HQ1 の 1 台なので、機器を変えずに値を変えて足す（決定19 の (1)。3 つとも show running-config の出力から読める） */
  cases:function(){return [{dev:"HQ1",pid:VALS.pid,ip:VALS.lo},{dev:"HQ1",pid:VALS.pid,ip:VALS.e0},{dev:"HQ1",pid:VALS.pid,ip:VALS.e1}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.rid===v.ip;}},
 {id:"adv",name:"アドバタイズ",
  form:[["router ospf 〔番号〕","OSPF に入る（番号はプロセス ID）"],["network 〔IP〕 〔ワイルドカード〕 area 〔番号〕","OSPF に広告する"]],
  lines:function(v){return advLines(v.pid,v.ip,v.wild,v.area);},
  q:function(v){return v.dev+" の OSPF "+v.pid+" で "+v.ip+" を ワイルドカード "+v.wild+" で エリア "+v.area+" に広告しなさい";},
  cases:function(){return [{dev:"HQ1",pid:VALS.pid,ip:VALS.lo,wild:VALS.wild,area:VALS.area},
                           {dev:"HQ1",pid:VALS.pid,ip:VALS.n12,wild:VALS.wild12,area:VALS.area},
                           {dev:"HQ1",pid:VALS.pid,ip:VALS.n13,wild:VALS.wild13,area:VALS.area}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.networks.some(function(x){return x.ip===v.ip&&x.wild===v.wild&&x.area===v.area;});}},
 {id:"pri",name:"OSPF優先度",post:[],
  /* お手本は打つ場所で切り替える（範囲なら interface range）。リセットまでが 1 つの塊（決定20）。
     end を form の行として持つので post は空にする（既定の POST に任せると end が二重になる） */
  form:function(v){return priForm(v.if);},
  seq:function(v){return priSeq(v.if,v.pri);},
  lines:function(v){return priLines(v.if,v.pri);},
  q:function(v){return v.dev+" の "+v.if+" の OSPF 優先度を "+v.pri+" に設定しなさい（そのあと OSPF プロセスをリセットしなさい）";},
  /* 打つ場所を変えて足す（決定19 の (1)。ポートは show ip interface brief から読める。優先度 255 は固定値なので変えない） */
  cases:function(){return [{dev:"HQ1",if:VALS.rangeIf,pri:VALS.pri},{dev:"HQ1",if:VALS.hq2If,pri:VALS.pri},{dev:"HQ1",if:VALS.hq3If,pri:VALS.pri}];},
  ok:priOk}
];
CHUNKS36.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝タスク1 で続けて出る 1 組） ===================== */
var COMBOS36=[
 {id:"ridadv",name:"ルーターID＋アドバタイズ",
  lines:function(v){return ["router ospf "+v.pid,"router-id "+v.rid,"network "+v.ip+" "+v.wild+" area "+v.area];},
  q:function(v){return v.dev+" の OSPF "+v.pid+" に ルーター ID "+v.rid+" を設定し、"+v.ip+" を ワイルドカード "+v.wild+" で エリア "+v.area+" に広告しなさい";},
  cases:function(){return [{dev:"HQ1",pid:VALS.pid,rid:VALS.lo,ip:VALS.lo,wild:VALS.wild,area:VALS.area}];},
  ok:function(st,v){return !!st.ospf&&st.ospf.pid===v.pid&&st.ospf.rid===v.rid&&
    st.ospf.networks.some(function(x){return x.ip===v.ip&&x.wild===v.wild&&x.area===v.area;});}}
];
COMBOS36.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[36]={name:"OSPF DR Sim",valsets:VALSETS36,build:buildSim,setPorts:setPorts,chunks:CHUNKS36,combos:COMBOS36,img:TOPO_IMGS[36]};
})();
