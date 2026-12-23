/* ===================== SIM 24：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。VLAN の番号・名前と、図の表・PC の IP（第3オクテット＝VLAN 番号）を一緒に変える（機器名・ポート名は変えない） */
var VALSETS24=[
 {v1:{num:15,name:"OPS",rip:"172.16.15.1",pcip:"172.16.15.10"},v2:{num:66,name:"ENGINEERING",rip:"192.168.66.1",pcip:"192.168.66.50"}},
 {v1:{num:25,name:"SALES",rip:"172.16.25.1",pcip:"172.16.25.10"},v2:{num:77,name:"SUPPORT",rip:"192.168.77.1",pcip:"192.168.77.50"}},
 {v1:{num:35,name:"ADMIN",rip:"172.16.35.1",pcip:"172.16.35.10"},v2:{num:88,name:"DESIGN",rip:"192.168.88.1",pcip:"192.168.88.50"}}
];
VALSETS24.forEach(function(v){v.linkIf="e0/0";v.pcIf="e0/1";v.upIf="e0/2";v.dev=["SW-1","SW-2"];v.ifs=[v.linkIf,v.pcIf,v.upIf];v.pre={};});
function accessLines(ifn,num){return ["interface "+ifn,"switchport mode access","switchport access vlan "+num];}
function accessCheck(dev,ifn,num){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.mode==="access"&&i.access===num;};}
function buildSim(V){
 var A=V.v1,B=V.v2,LK=V.linkIf,PC=V.pcIf,UP=V.upIf;
 /* タスク5：機器ごとに6手順（LLDP有効→CDP有効→e0/2 の LLDP送受信→e0/2 の CDPポート無効→e0/0 の LLDP送受信停止→e0/0 の CDPポート有効） */
 function nbSteps(dev){
  return [
   {text:dev+"で LLDP を有効にします",ref:["ベンダーに依存しない標準プロトコルを使用して",dev],dev:dev,lines:["lldp run"],check:function(S){return S[dev].lldp===true;}},
   {text:dev+"で CDP を有効にします",ref:["シスコ独自のプロトコルを使用していること",dev],dev:dev,lines:["cdp run"],check:function(S){return S[dev].cdp===true;}},
   {text:dev+"の "+UP+" で LLDP の送信と受信を許可します",ref:["E0/2接続をネイバー探索用に設定し",dev],dev:dev,lines:["interface "+UP,"lldp transmit","lldp receive"],check:function(S){var i=S[dev].ifs[UP];return !!i&&i.lldpTx===true&&i.lldpRx===true;}},
   {text:dev+"の "+UP+" で CDP を無効にします",ref:["ベンダーに依存しない標準プロトコルを使用して","E0/2接続",dev],dev:dev,lines:["interface "+UP,"no cdp enable"],check:function(S){var i=S[dev].ifs[UP];return !!i&&i.cdp===false;}},
   {text:dev+"の "+LK+" で LLDP の送信と受信を止めます",ref:["両方のスイッチのe0/0がシスコ独自のプロトコルを使用していること"],dev:dev,lines:["interface "+LK,"no lldp transmit","no lldp receive"],check:function(S){var i=S[dev].ifs[LK];return !!i&&i.lldpTx===false&&i.lldpRx===false;}},
   {text:dev+"の "+LK+" で CDP を有効にします",ref:["両方のスイッチのe0/0がシスコ独自のプロトコルを使用していること"],dev:dev,lines:["interface "+LK,"cdp enable"],check:function(S){var i=S[dev].ifs[LK];return !!i&&i.cdp===true;}}];
 }
 var nbAns=["lldp run","cdp run","interface "+UP,"lldp transmit","lldp receive","no cdp enable","interface "+LK,"no lldp transmit","no lldp receive","cdp enable"];
 return {
 no:24,
 guide:"以下のタスクに従って、SW-1 と SW-2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{"SW-1":{l:2,t:52,w:23,h:13},"SW-2":{l:74,t:52,w:24,h:13}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（1048×1150。図_SIM24.png の文字位置の実測値）。
    表のセルは devs で強調先の機器を指定（R1 の行＝SW-1 側の VLAN、R2 の行＝SW-2 側の VLAN。書き足しはしない） */
 topo:{w:1048,h:1150,
  ports:{},
  links:[
   {ports:["SW-1 "+UP],x1:190,y1:322,x2:190,y2:608,label:{x:214,y:470,anchor:"start"},labelPad:0},
   {ports:["SW-1 "+LK,"SW-2 "+LK],x1:252,y1:674,x2:786,y2:674,label:{x:519,y:648},labelPad:0},
   {ports:["SW-1 "+PC],x1:189,y1:736,x2:189,y2:912,label:{x:214,y:830,anchor:"start"},labelPad:0},
   {ports:["SW-2 "+PC],x1:847,y1:736,x2:847,y2:912,label:{x:823,y:830,anchor:"end"},labelPad:0},
   {ports:["SW-2 "+UP],x1:848,y1:322,x2:848,y2:608,label:{x:824,y:470,anchor:"end"},labelPad:0}],
  labels:[
   {link:0,lines:[]},
   {link:1,lines:[]},
   {link:2,lines:[]},
   {link:3,lines:[]},
   {link:4,lines:[]},
   {link:2,at:{x:158,y:1082},lines:[[{t:"VLAN "},{t:String(A.num),v:"num",id:"v1"}],[{t:"IP: "},{t:A.pcip,v:"ip"}]]},
   {link:3,at:{x:821,y:1086},lines:[[{t:"VLAN "},{t:String(B.num),v:"num",id:"v2"}],[{t:"IP: "},{t:B.pcip,v:"ip"}]]},
   {at:{x:293,y:58},anchor:"start",lines:[[{t:"Device"}]]},
   {at:{x:422,y:58},anchor:"start",lines:[[{t:"VLAN"}]]},
   {at:{x:535,y:58},anchor:"start",lines:[[{t:"IP Address"}]]},
   {at:{x:293,y:101},anchor:"start",lines:[[{t:"R1"}]]},
   {at:{x:427,y:101},anchor:"start",devs:["SW-1"],lines:[[{t:String(A.num),v:"num"}]]},
   {at:{x:535,y:101},anchor:"start",devs:["SW-1"],lines:[[{t:A.rip,v:"ip"}]]},
   {at:{x:293,y:144},anchor:"start",lines:[[{t:"R2"}]]},
   {at:{x:422,y:144},anchor:"start",devs:["SW-2"],lines:[[{t:String(B.num),v:"num"}]]},
   {at:{x:535,y:144},anchor:"start",devs:["SW-2"],lines:[[{t:B.rip,v:"ip"}]]},
   {at:{x:187,y:189},lines:[[{t:"R1"}]]},
   {at:{x:844,y:190},lines:[[{t:"R2"}]]},
   {at:{x:148,y:360},lines:[[{t:"e0/0"}]]},
   {at:{x:812,y:363},lines:[[{t:"e0/0"}]]},
   {at:{x:67,y:676},lines:[[{t:"SW-1"}]]},
   {at:{x:975,y:679},lines:[[{t:"SW-2"}]]},
   {at:{x:92,y:959},lines:[[{t:"PC1"}]]},
   {at:{x:954,y:964},lines:[[{t:"PC2"}]]}]},
 tasks:[
  {id:"t1",text:"SW-1をVLAN "+A.num+"で設定し、"+A.name+"と正確にラベル付けする",
   steps:[
    {text:"SW-1に "+A.name+" という名前の VLAN "+A.num+" を設定します",ref:["SW-1をVLAN "+A.num+"で設定し、"+A.name+"と正確にラベル付けする"],dev:"SW-1",lines:["vlan "+A.num,"name "+A.name],check:function(S){return S["SW-1"].vlans[A.num]===A.name;}}],
   answer:{"SW-1":["vlan "+A.num,"name "+A.name]}},
  {id:"t2",text:"SW-2をVLAN "+B.num+"で設定し、"+B.name+"とラベル付けする",
   steps:[
    {text:"SW-2に "+B.name+" という名前の VLAN "+B.num+" を設定します",ref:["SW-2をVLAN "+B.num+"で設定し、"+B.name+"とラベル付けする"],dev:"SW-2",lines:["vlan "+B.num,"name "+B.name],check:function(S){return S["SW-2"].vlans[B.num]===B.name;}}],
   answer:{"SW-2":["vlan "+B.num,"name "+B.name]}},
  {id:"t3",text:"PC1に接続するスイッチポートを構成する",
   steps:[
    {text:"構成図で PC1 がつながるポートと VLAN を確認します",ref:["PC1に接続するスイッチポート"],kind:"topo",focus:{l:2,t:63,w:26,h:35},vals:[{k:"PC1 がつながるポート",v:"SW-1 の "+PC},{k:"PC1 の VLAN",v:A.num}],check:function(S){return S._topo.t3===true;}},
    {text:"SW-1の "+PC+" に VLAN "+A.num+" のアクセスポートを設定します",ref:["スイッチポートを構成する"],dev:"SW-1",lines:accessLines(PC,A.num),check:accessCheck("SW-1",PC,A.num)}],
   answer:{"SW-1":accessLines(PC,A.num)}},
  {id:"t4",text:"PC2に接続するスイッチポートを構成する",
   steps:[
    {text:"構成図で PC2 がつながるポートと VLAN を確認します",ref:["PC2に接続するスイッチポート"],kind:"topo",focus:{l:66,t:63,w:31,h:35},vals:[{k:"PC2 がつながるポート",v:"SW-2 の "+PC},{k:"PC2 の VLAN",v:B.num}],check:function(S){return S._topo.t4===true;}},
    {text:"SW-2の "+PC+" に VLAN "+B.num+" のアクセスポートを設定します",ref:["スイッチポートを構成する"],dev:"SW-2",lines:accessLines(PC,B.num),check:accessCheck("SW-2",PC,B.num)}],
   answer:{"SW-2":accessLines(PC,B.num)}},
  {id:"t5",text:"ベンダーに依存しない標準プロトコルを使用して、SW-1とSW-2のE0/2接続をネイバー探索用に設定し、両方のスイッチのe0/0がシスコ独自のプロトコルを使用していることを確認します",
   steps:nbSteps("SW-1").concat(nbSteps("SW-2")),
   answer:{"SW-1":nbAns.slice(),"SW-2":nbAns.slice()}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標。図_SIM24.png の文字位置の実測値） */
function setPorts(sim,V){
 var P={};
 P["SW-1 "+V.upIf]={x:155,y:590};P["SW-1 "+V.linkIf]={x:285,y:653};P["SW-1 "+V.pcIf]={x:152,y:760};
 P["SW-2 "+V.upIf]={x:810,y:593};P["SW-2 "+V.linkIf]={x:746,y:656};P["SW-2 "+V.pcIf]={x:810,y:765};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの。どの塊も2通り出るので足さない＝教材仕様書 §4.4） ===================== */
var CHUNKS24=[
 {id:"vlan",name:"VLAN作成",
  form:[["vlan 〔番号〕","VLANを作る"],["name 〔名前〕","VLANに名前を付ける"]],
  lines:function(v){return ["vlan "+v.num,"name "+v.name];},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成しなさい";},
  cases:function(){return [{dev:"SW-1",num:VALS.v1.num,name:VALS.v1.name},{dev:"SW-2",num:VALS.v2.num,name:VALS.v2.name}];},
  ok:function(st,v){return st.vlans[v.num]===v.name;}},
 {id:"access",name:"アクセスポート",
  form:[["interface 〔IF〕","ポートに入る"],["switchport mode access","アクセスポートにする"],["switchport access vlan 〔番号〕","所属するVLANを決める"]],
  lines:function(v){return ["interface "+v.if,"switchport mode access","switchport access vlan "+v.num];},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.pcIf,num:VALS.v1.num},{dev:"SW-2",if:VALS.pcIf,num:VALS.v2.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"lldp",name:"LLDP有効",
  form:[["lldp run","機器全体でLLDPを使う"]],
  lines:function(v){return ["lldp run"];},
  q:function(v){return v.dev+" で LLDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.lldp===true;}},
 {id:"cdprun",name:"CDP有効",
  form:[["cdp run","機器全体でCDPを使う"]],
  lines:function(v){return ["cdp run"];},
  q:function(v){return v.dev+" で CDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.cdp===true;}},
 {id:"lldpport",name:"LLDP送受信",
  form:[["interface 〔IF〕","ポートに入る"],["lldp transmit","このポートでLLDPを送る"],["lldp receive","このポートでLLDPを受ける"]],
  lines:function(v){return ["interface "+v.if,"lldp transmit","lldp receive"];},
  q:function(v){return v.dev+" の "+v.if+" で LLDP の送信と受信を許可しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-2",if:VALS.upIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.lldpTx===true&&i.lldpRx===true;}},
 {id:"nocdp",name:"CDPポート無効",
  form:[["interface 〔IF〕","ポートに入る"],["no cdp enable","このポートのCDPを止める"]],
  lines:function(v){return ["interface "+v.if,"no cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-2",if:VALS.upIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.cdp===false;}},
 {id:"nolldpport",name:"LLDP送受信停止",
  form:[["interface 〔IF〕","ポートに入る"],["no lldp transmit","このポートでLLDPを送らない"],["no lldp receive","このポートでLLDPを受けない"]],
  lines:function(v){return ["interface "+v.if,"no lldp transmit","no lldp receive"];},
  q:function(v){return v.dev+" の "+v.if+" で LLDP の送信と受信を止めなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.linkIf},{dev:"SW-2",if:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.lldpTx===false&&i.lldpRx===false;}},
 {id:"cdpport",name:"CDPポート有効",
  form:[["interface 〔IF〕","ポートに入る"],["cdp enable","このポートでCDPを使う"]],
  lines:function(v){return ["interface "+v.if,"cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で CDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.linkIf},{dev:"SW-2",if:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.cdp===true;}}
];
CHUNKS24.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（この問題に実際に出る組み合わせだけ＝タスク5で続けて出る5組×2機器） ===================== */
var COMBOS24=[
 {id:"lldpcdp",name:"LLDP有効＋CDP有効",
  lines:function(v){return ["lldp run","cdp run"];},
  q:function(v){return v.dev+" で LLDP と CDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1"},{dev:"SW-2"}];},
  ok:function(st,v){return st.lldp===true&&st.cdp===true;}},
 {id:"cdplldpport",name:"CDP有効＋LLDP送受信",
  lines:function(v){return ["cdp run","interface "+v.if,"lldp transmit","lldp receive"];},
  q:function(v){return v.dev+" で CDP を有効にし、"+v.if+" で LLDP の送信と受信を許可しなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-2",if:VALS.upIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return st.cdp===true&&!!i&&i.lldpTx===true&&i.lldpRx===true;}},
 {id:"lldpportnocdp",name:"LLDP送受信＋CDPポート無効",
  lines:function(v){return ["interface "+v.if,"lldp transmit","lldp receive","no cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で LLDP の送信と受信を許可し、CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf},{dev:"SW-2",if:VALS.upIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.lldpTx===true&&i.lldpRx===true&&i.cdp===false;}},
 {id:"nocdpnolldp",name:"CDPポート無効＋LLDP送受信停止",
  lines:function(v){return ["interface "+v.if,"no cdp enable","interface "+v.if2,"no lldp transmit","no lldp receive"];},
  q:function(v){return v.dev+" の "+v.if+" で CDP を無効にし、"+v.if2+" で LLDP の送信と受信を止めなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.upIf,if2:VALS.linkIf},{dev:"SW-2",if:VALS.upIf,if2:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if],j=st.ifs[v.if2];return !!i&&i.cdp===false&&!!j&&j.lldpTx===false&&j.lldpRx===false;}},
 {id:"nolldpcdp",name:"LLDP送受信停止＋CDPポート有効",
  lines:function(v){return ["interface "+v.if,"no lldp transmit","no lldp receive","cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で LLDP の送信と受信を止め、CDP を有効にしなさい";},
  cases:function(){return [{dev:"SW-1",if:VALS.linkIf},{dev:"SW-2",if:VALS.linkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.lldpTx===false&&i.lldpRx===false&&i.cdp===true;}}
];
COMBOS24.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[24]={name:"VLAN CDP & LLDP",valsets:VALSETS24,build:buildSim,setPorts:setPorts,chunks:CHUNKS24,combos:COMBOS24,img:TOPO_IMGS[24]};
})();
