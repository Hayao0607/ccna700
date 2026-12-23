/* ===================== SIM 13：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。VLAN の番号・名前と、図の表（R1 のサブインターフェース・アドレス）・PC の IP を
   一緒に変える（機器名・ポート名・表の見出しは変えない） */
var VALSETS13=[
 {v1:{num:35,name:"SALES"},v2:{num:39,name:"MARKETING"}},
 {v1:{num:45,name:"SUPPORT"},v2:{num:49,name:"FINANCE"}},
 {v1:{num:55,name:"DESIGN"},v2:{num:59,name:"ADMIN"}}
];
VALSETS13.forEach(function(v){
 v.r1If="e0/0";v.lnkIf="e0/1";v.pcIf="e0/2";
 v.dev=["SW-1","SW-2"];v.ifs=[v.r1If,v.lnkIf,v.pcIf];v.pre={};
 /* 図の表と PC の表記（番号から作る。R1 のサブインターフェースとアドレス、PC のアドレス） */
 v.v1.sub="E0/0.";v.v2.sub="E0/1.";
 v.v1.rip="10."+v.v1.num+".1.1";v.v2.rip="10."+v.v2.num+".1.1";
 v.v1.pcip="10."+v.v1.num+".1.99";v.v2.pcip="10."+v.v2.num+".1.99";
});
/* 打つ行（手順と塊で同じ関数から作る＝文字列が完全に一致する） */
function vlanLines(num,name){return ["vlan "+num,"name "+name];}
function accessLines(ifn,num){return ["interface "+ifn,"switchport mode access","switchport access vlan "+num];}
function lldpLines(){return ["lldp run"];}
function nolldpLines(ifn){return ["interface "+ifn,"no lldp transmit","no lldp receive"];}
function vlanCheck(dev,num,name){return function(S){return S[dev].vlans[num]===name;};}
function accessCheck(dev,ifn,num){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.mode==="access"&&i.access===num;};}
function lldpCheck(dev){return function(S){return S[dev].lldp===true;};}
function nolldpCheck(dev,ifn){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.lldpTx===false&&i.lldpRx===false;};}
function buildSim(V){
 var A=V.v1,B=V.v2,R1=V.r1If,LK=V.lnkIf,PC=V.pcIf;
 return {
 no:13,
 guide:"以下のタスクに従って、SW-1 と SW-2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"R1":{l:40,t:18,w:16,h:9},"SW-1":{l:12,t:53,w:12,h:11},"SW-2":{l:75,t:53,w:12,h:11},"PC1":{l:10,t:80,w:13,h:8},"PC2":{l:74,t:80,w:12,h:8}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1022×1119。図_SIM13.png の文字位置の実測値）。
    表のセルは devs で強調先の機器を指定（1行目＝SW-1 側の VLAN、2行目＝SW-2 側の VLAN。書き足しはしない） */
 topo:{w:1022,h:1119,
  ports:{},
  links:[
   {ports:["R1 "+R1,"SW-1 "+R1],x1:406,y1:301,x2:224,y2:594,label:{x:315,y:447},labelPad:0},
   {ports:["R1 "+LK,"SW-2 "+R1],x1:578,y1:301,x2:761,y2:594,label:{x:669,y:447},labelPad:0},
   {ports:["SW-1 "+LK,"SW-2 "+LK],x1:245,y1:656,x2:769,y2:656,label:{x:507,y:656},labelPad:0},
   {ports:["SW-1 "+PC],x1:182,y1:714,x2:183,y2:892,label:{x:182,y:803},labelPad:0},
   {ports:["SW-2 "+PC],x1:830,y1:713,x2:830,y2:891,label:{x:830,y:802},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {link:4,lines:[]},
   {at:{x:285,y:50},anchor:"start",lines:[[{t:"Interface"}]]},
   {at:{x:443,y:50},anchor:"start",lines:[[{t:"VLAN"}]]},
   {at:{x:553,y:50},anchor:"start",lines:[[{t:"IP Address"}]]},
   {at:{x:285,y:92},anchor:"start",devs:["SW-1"],lines:[[{t:A.sub},{t:String(A.num),v:"num"}]]},
   {at:{x:444,y:92},anchor:"start",devs:["SW-1"],lines:[[{t:String(A.num),v:"num"}]]},
   {at:{x:554,y:91},anchor:"start",devs:["SW-1"],lines:[[{t:A.rip,v:"ip"}]]},
   {at:{x:285,y:133},anchor:"start",devs:["SW-2"],lines:[[{t:B.sub},{t:String(B.num),v:"num"}]]},
   {at:{x:444,y:133},anchor:"start",devs:["SW-2"],lines:[[{t:String(B.num),v:"num"}]]},
   {at:{x:554,y:132},anchor:"start",devs:["SW-2"],lines:[[{t:B.rip,v:"ip"}]]},
   {at:{x:479,y:186},lines:[[{t:"R1"}]]},
   {at:{x:61,y:660},lines:[[{t:"SW-1"}]]},
   {at:{x:953,y:660},lines:[[{t:"SW-2"}]]},
   {at:{x:90,y:938},lines:[[{t:"PC1"}]]},
   {at:{x:935,y:937},lines:[[{t:"PC2"}]]},
   {link:3,at:{x:158,y:1057},lines:[[{t:"VLAN "},{t:String(A.num),v:"num"}],[{t:"IP: "},{t:A.pcip,v:"ip"}]]},
   {link:4,at:{x:806,y:1056},lines:[[{t:"VLAN "},{t:String(B.num),v:"num"}],[{t:"IP: "},{t:B.pcip,v:"ip"}]]}]},
 tasks:[
  {id:"t1",text:"SW-1をVLAN "+A.num+"で設定し、"+A.name+"というラベルを付ける",
   steps:[
    {text:"SW-1に "+A.name+" という名前の VLAN "+A.num+" を設定します",
     ref:["SW-1をVLAN "+A.num+"で設定し、"+A.name+"というラベルを付ける"],
     dev:"SW-1",lines:vlanLines(A.num,A.name),check:vlanCheck("SW-1",A.num,A.name)}],
   answer:{"SW-1":vlanLines(A.num,A.name)}},
  {id:"t2",text:"SW-2をVLAN "+B.num+"で設定し、"+B.name+"とラベルを付ける",
   steps:[
    {text:"SW-2に "+B.name+" という名前の VLAN "+B.num+" を設定します",
     ref:["SW-2をVLAN "+B.num+"で設定し、"+B.name+"とラベルを付ける"],
     dev:"SW-2",lines:vlanLines(B.num,B.name),check:vlanCheck("SW-2",B.num,B.name)}],
   answer:{"SW-2":vlanLines(B.num,B.name)}},
  {id:"t3",text:"SW-1で、PC1に接続するスイッチポートを構成する。1つのVLANのみ許可する。",
   steps:[
    {text:"構成図で PC1 がつながるポートと、PC1 の VLAN を確認します",
     ref:["PC1に接続するスイッチポート"],kind:"topo",focus:{l:5,t:50,w:23,h:42},
     vals:[{k:"PC1 がつながるポート",v:"SW-1 の "+PC},{k:"PC1 の VLAN",v:A.num}],
     check:function(S){return S._topo.t3===true;}},
    {text:"SW-1の "+PC+" に VLAN "+A.num+" のアクセスポートを設定します",
     ref:["構成する。1つのVLANのみ許可する"],
     dev:"SW-1",lines:accessLines(PC,A.num),check:accessCheck("SW-1",PC,A.num)}],
   answer:{"SW-1":accessLines(PC,A.num)}},
  {id:"t4",text:"SW-2で、PC2に接続するスイッチポートを構成する。1つのVLANのみ許可する。",
   steps:[
    {text:"構成図で PC2 がつながるポートと、PC2 の VLAN を確認します",
     ref:["PC2に接続するスイッチポート"],kind:"topo",focus:{l:69,t:50,w:23,h:42},
     vals:[{k:"PC2 がつながるポート",v:"SW-2 の "+PC},{k:"PC2 の VLAN",v:B.num}],
     check:function(S){return S._topo.t4===true;}},
    {text:"SW-2の "+PC+" に VLAN "+B.num+" のアクセスポートを設定します",
     ref:["構成する。1つのVLANのみ許可する"],
     dev:"SW-2",lines:accessLines(PC,B.num),check:accessCheck("SW-2",PC,B.num)}],
   answer:{"SW-2":accessLines(PC,B.num)}},
  {id:"t5",text:"業界標準プロトコルを使用してSW-1とSW-2をユニバーサルネイバーディスカバリ用に構成し、PC1に接続するインターフェースで無効にします",
   steps:[
    {text:"構成図で PC1 がつながるポートを確認します",
     ref:["PC1に接続するインターフェースで無効にします"],kind:"topo",focus:{l:5,t:50,w:23,h:42},
     vals:[{k:"PC1 がつながるポート",v:"SW-1 の "+PC}],
     check:function(S){return S._topo.t5===true;}},
    {text:"SW-1で LLDP を有効にします",
     ref:["業界標準プロトコルを使用してSW-1とSW-2をユニバーサルネイバーディスカバリ用に構成し"],
     dev:"SW-1",lines:lldpLines(),check:lldpCheck("SW-1")},
    {text:"SW-1の "+PC+" で LLDP の送信と受信を止めます",
     ref:["PC1に接続するインターフェースで無効にします"],
     dev:"SW-1",lines:nolldpLines(PC),check:nolldpCheck("SW-1",PC)},
    {text:"SW-2で LLDP を有効にします",
     ref:["業界標準プロトコルを使用してSW-1とSW-2をユニバーサルネイバーディスカバリ用に構成し"],
     dev:"SW-2",lines:lldpLines(),check:lldpCheck("SW-2")}],
   /* 模範解答は原文の順（no lldp receive → no lldp transmit）。手順・お手本は塊の順 */
   answer:{"SW-1":["lldp run","interface "+PC,"no lldp receive","no lldp transmit"],"SW-2":["lldp run"]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM13.png の文字位置の実測値） */
function setPorts(sim,V){
 var P={};
 P["R1 "+V.r1If]={x:363,y:300};P["R1 "+V.lnkIf]={x:624,y:299};
 P["SW-1 "+V.r1If]={x:196,y:572};P["SW-2 "+V.r1If]={x:789,y:576};
 P["SW-1 "+V.lnkIf]={x:276,y:636};P["SW-2 "+V.lnkIf]={x:729,y:636};
 P["SW-1 "+V.pcIf]={x:148,y:741};P["SW-2 "+V.pcIf]={x:792,y:740};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの。教材仕様書 §4.4） ===================== */
var CHUNKS13=[
 {id:"vlan",name:"VLAN作成",
  form:[["vlan 〔番号〕","VLANを作る"],["name 〔名前〕","VLANに名前を付ける"]],
  lines:function(v){return vlanLines(v.num,v.name);},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成しなさい";},
  cases:function(){return [{dev:"SW-1",num:VALS.v1.num,name:VALS.v1.name},{dev:"SW-2",num:VALS.v2.num,name:VALS.v2.name}];},
  ok:function(st,v){return st.vlans[v.num]===v.name;}},
 {id:"access",name:"アクセスポート",
  form:[["interface 〔IF〕","ポートに入る"],["switchport mode access","アクセスポートにする"],["switchport access vlan 〔番号〕","所属するVLANを決める"]],
  lines:function(v){return accessLines(v.if,v.num);},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.pcIf,num:VALS.v1.num},{dev:"SW-2",if:VALS.pcIf,num:VALS.v2.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"lldp",name:"LLDP有効",
  form:[["lldp run","機器全体でLLDPを使う"]],
  lines:function(v){return lldpLines();},
  q:function(v){return v.dev+" で LLDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.lldp===true;}},
 {id:"nolldpport",name:"LLDP送受信停止",
  form:[["interface 〔IF〕","ポートに入る"],["no lldp transmit","このポートでLLDPを送らない"],["no lldp receive","このポートでLLDPを受けない"]],
  lines:function(v){return nolldpLines(v.if);},
  q:function(v){return v.dev+" の "+v.if+" で LLDP の送信と受信を止めなさい";},
  /* 値の無い塊なので機器とポートを変えて4通りに足す（決定19 の (3)） */
  cases:function(){return [{dev:"SW-1",if:VALS.pcIf},{dev:"SW-1",if:VALS.r1If},{dev:"SW-2",if:VALS.pcIf},{dev:"SW-2",if:VALS.r1If}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.lldpTx===false&&i.lldpRx===false;}}
];
CHUNKS13.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝タスク5で SW-1 に続けて出る1組） ===================== */
var COMBOS13=[
 {id:"lldpnolldp",name:"LLDP有効＋LLDP送受信停止",
  lines:function(v){return lldpLines().concat(nolldpLines(v.if));},
  q:function(v){return v.dev+" で LLDP を有効にし、"+v.if+" で LLDP の送信と受信を止めなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.pcIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return st.lldp===true&&!!i&&i.lldpTx===false&&i.lldpRx===false;}}
];
COMBOS13.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[13]={name:"VLAN & LLDP",valsets:VALSETS13,build:buildSim,setPorts:setPorts,chunks:CHUNKS13,combos:COMBOS13,img:TOPO_IMGS[13]};
})();
