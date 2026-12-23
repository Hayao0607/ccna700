/* ===================== SIM 6：問題の値（文・図・採点・出題はすべてここから作る） ===================== */
(function(){
/* 値の組。組1が原典。通しで練習の「次へ」で順に切り替える */
var VALSETS6=[
 {data:{num:100,name:"Compute"},voice:{num:200,name:"Telephony"},avail:{num:99,name:"Available"},trunkIf:"e0/0",edgeIf:"e0/1"},
 {data:{num:10,name:"Sales"},voice:{num:20,name:"Voice"},avail:{num:50,name:"Guest"},trunkIf:"e0/0",edgeIf:"e0/1"},
 {data:{num:30,name:"Office"},voice:{num:40,name:"Phone"},avail:{num:77,name:"Printer"},trunkIf:"e0/0",edgeIf:"e0/1"}
];
VALSETS6.forEach(function(v){v.dev=["SW1","SW2"];v.ifs=[v.trunkIf,v.edgeIf];v.pre={SW2:[v.avail]};});
function accessCheck(dev,ifn,num){return function(S){var i=S[dev].ifs[ifn];return !!i&&i.mode==="access"&&i.access===num;};}
function accessLines(ifn,num){return ["interface "+ifn,"switchport mode access","switchport access vlan "+num];}
function buildSim(V){
 var D=V.data,VC=V.voice,A=V.avail,T=V.trunkIf,E=V.edgeIf;
 return {
 no:6,
 guide:"以下のタスクに従って、SW1 と SW2 を設定しなさい。設定は各機器で保存すること。",
 devices:V.dev,
 ifs:V.ifs,
 hot:{SW1:{l:2,t:2,w:22,h:37},SW2:{l:73,t:2,w:22,h:37}},
 /* 構成図の文字（画像から消してあり、ここの値で描く）。座標は画像の px（808×628） */
 topo:{w:808,h:628,
  ports:{},
  links:[
   {ports:["SW1 "+T,"SW2 "+T],x1:153,y1:145,x2:642,y2:145,label:{x:378,y:134},labelPad:0},
   {ports:["SW1 "+E],x1:102,y1:226,x2:102,y2:516,label:{x:228,y:455,bounds:{min:114}},labelPad:0},
   {ports:["SW2 "+E],x1:679,y1:225,x2:679,y2:514,label:{x:591,y:449,bounds:{max:667}},labelPad:0}],
  /* VLAN 表記：行ごとに語（値）を持つ。v＝値の種類（num／name／なし） */
  labels:[
   {link:0,lines:[[{t:"VLAN "},{t:String(D.num),v:"num",id:"data"}]]},
   {link:1,lines:[[{t:"VLAN "},{t:String(D.num),v:"num",id:"data"}],[{t:"VLAN "},{t:String(VC.num),v:"num",id:"voice"}]]},
   {link:2,lines:[[{t:"VLAN"}],[{t:'"'+A.name+'"',v:"name",id:"avail"}]]}]},
 tasks:[
  {id:"t1",text:"SW1に"+D.name+"という名前のVLAN "+D.num+"と"+VC.name+"という名前のVLAN "+VC.num+"を設定します。SW2に"+D.name+"という名前のVLAN"+D.num+"を設定します。",
   steps:[
    {text:"SW1に "+D.name+" という名前の VLAN "+D.num+" を設定します",ref:["SW1に"+D.name+"という名前のVLAN "+D.num],dev:"SW1",lines:["vlan "+D.num,"name "+D.name],check:function(S){return S.SW1.vlans[D.num]===D.name;}},
    {text:"SW1に "+VC.name+" という名前の VLAN "+VC.num+" を設定します",ref:[VC.name+"という名前のVLAN "+VC.num+"を設定します"],dev:"SW1",lines:["vlan "+VC.num,"name "+VC.name],check:function(S){return S.SW1.vlans[VC.num]===VC.name;}},
    {text:"SW2に "+D.name+" という名前の VLAN "+D.num+" を設定します",ref:["SW2に"+D.name+"という名前のVLAN"+D.num+"を設定します"],dev:"SW2",lines:["vlan "+D.num,"name "+D.name],check:function(S){return S.SW2.vlans[D.num]===D.name;}}],
   answer:{SW1:["vlan "+D.num,"name "+D.name,"vlan "+VC.num,"name "+VC.name],SW2:["vlan "+D.num,"name "+D.name]}},
  {id:"t2",text:"SW2の"+E.toUpperCase()+"を、"+A.name+"という名前の既存のVLANを使用するように設定します",
   steps:[
    {text:"SW2で show vlan を打ち、"+A.name+" という名前の VLAN の番号を調べます",ref:[A.name+"という名前の既存のVLAN"],dev:"SW2",kind:"show",lines:["show vlan"],vals:[{k:A.name+" の VLAN 番号",v:A.num}],check:function(S){return S.SW2.shownVlan===true;}},
    {text:"SW2の "+E+" に VLAN "+A.num+" のアクセスポートを設定します",ref:["SW2の"+E.toUpperCase()+"を、"+A.name+"という名前の既存のVLANを使用するように設定します"],dev:"SW2",lines:accessLines(E,A.num),check:accessCheck("SW2",E,A.num)}],
   answer:{SW2:accessLines(E,A.num)}},
  {id:"t3",text:"アクセスポートを使用してスイッチ間の接続を構成します",
   steps:[
    {text:"構成図で SW1 と SW2 をつなぐポートを確認します",ref:["スイッチ間の接続"],kind:"topo",focus:{l:20,t:15,w:60,h:14},vals:[{k:"SW1 と SW2 をつなぐポート",v:T}],check:function(S){return S._topo.t3===true;}},
    {text:"SW1の "+T+" に VLAN "+D.num+" のアクセスポートを設定します",ref:["アクセスポートを使用してスイッチ間の接続を構成します"],dev:"SW1",lines:accessLines(T,D.num),check:accessCheck("SW1",T,D.num)},
    {text:"SW2の "+T+" に VLAN "+D.num+" のアクセスポートを設定します",ref:["アクセスポートを使用してスイッチ間の接続を構成します"],dev:"SW2",lines:accessLines(T,D.num),check:accessCheck("SW2",T,D.num)}],
   answer:{SW1:accessLines(T,D.num),SW2:accessLines(T,D.num)}},
  {id:"t4",text:"データおよび音声VLANを使用してSW1の"+E.toUpperCase()+"を設定します",
   steps:[
    {text:"SW1の "+E+" に VLAN "+D.num+" のアクセスポートを設定します",ref:["データ","SW1の"+E.toUpperCase()+"を設定します"],dev:"SW1",lines:accessLines(E,D.num),check:accessCheck("SW1",E,D.num)},
    {text:"SW1の "+E+" に音声VLAN "+VC.num+" を設定します",ref:["音声VLAN","SW1の"+E.toUpperCase()+"を設定します"],dev:"SW1",lines:["interface "+E,"switchport voice vlan "+VC.num],check:function(S){var i=S.SW1.ifs[E];return !!i&&i.voice===VC.num;}}],
   answer:{SW1:accessLines(E,D.num).concat(["switchport voice vlan "+VC.num])}},
  {id:"t5",text:"Cisco独自のネイバー探索プロトコルがオフになるように、SW2 "+E.toUpperCase()+"を設定します",
   steps:[
    {text:"SW2の "+E+" で CDP を無効にします",ref:["Cisco独自のネイバー探索プロトコルがオフになるように、SW2 "+E.toUpperCase()+"を設定します"],dev:"SW2",lines:["interface "+E,"no cdp enable"],check:function(S){var i=S.SW2.ifs[E];return !!i&&i.cdp===false;}}],
   answer:{SW2:["interface "+E,"no cdp enable"]}}
 ]};
}
/* ポート名の札の位置（線の上に貼る。中心の座標） */
function setPorts(sim,V){
 var T=V.trunkIf,E=V.edgeIf,P={};
 P["SW1 "+T]={x:215,y:145};P["SW2 "+T]={x:552,y:145};P["SW1 "+E]={x:102,y:262};P["SW2 "+E]={x:679,y:262};
 sim.topo.ports=P;
}
/* ===================== 塊（この問題に出るもの） ===================== */
var CHUNKS6=[
 {id:"vlan",name:"VLAN作成",
  form:[["vlan 〔番号〕","VLANを作る"],["name 〔名前〕","VLANに名前を付ける"]],
  lines:function(v){return ["vlan "+v.num,"name "+v.name];},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成しなさい";},
  cases:function(){return [{dev:"SW1",num:VALS.data.num,name:VALS.data.name},{dev:"SW1",num:VALS.voice.num,name:VALS.voice.name},{dev:"SW2",num:VALS.data.num,name:VALS.data.name},{dev:"SW2",num:VALS.avail.num,name:VALS.avail.name}];},
  ok:function(st,v){return st.vlans[v.num]===v.name;}},
 {id:"access",name:"アクセスポート",
  form:[["interface 〔IF〕","ポートに入る"],["switchport mode access","アクセスポートにする"],["switchport access vlan 〔番号〕","所属するVLANを決める"]],
  lines:function(v){return ["interface "+v.if,"switchport mode access","switchport access vlan "+v.num];},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成しなさい";},
  cases:function(){return [{dev:"SW1",if:VALS.trunkIf,num:VALS.data.num},{dev:"SW2",if:VALS.trunkIf,num:VALS.data.num},{dev:"SW1",if:VALS.edgeIf,num:VALS.data.num},{dev:"SW2",if:VALS.edgeIf,num:VALS.avail.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"voice",name:"音声VLAN",
  form:[["interface 〔IF〕","ポートに入る"],["switchport voice vlan 〔番号〕","電話用のVLANを足す"]],
  lines:function(v){return ["interface "+v.if,"switchport voice vlan "+v.num2];},
  q:function(v){return v.dev+" の "+v.if+" に音声VLAN "+v.num2+" を設定しなさい";},
  cases:function(){return [{dev:"SW1",if:VALS.edgeIf,num2:VALS.voice.num},{dev:"SW1",if:VALS.trunkIf,num2:VALS.voice.num},{dev:"SW2",if:VALS.edgeIf,num2:VALS.voice.num},{dev:"SW2",if:VALS.trunkIf,num2:VALS.voice.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.voice===v.num2;}},
 {id:"nocdp",name:"CDPポート無効",
  form:[["interface 〔IF〕","ポートに入る"],["no cdp enable","このポートのCDPを止める"]],
  lines:function(v){return ["interface "+v.if,"no cdp enable"];},
  q:function(v){return v.dev+" の "+v.if+" で CDP を無効にしなさい";},
  cases:function(){return [{dev:"SW2",if:VALS.edgeIf},{dev:"SW1",if:VALS.edgeIf},{dev:"SW1",if:VALS.trunkIf},{dev:"SW2",if:VALS.trunkIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.cdp===false;}}
];
/* 出題：この問題に実際に出る組み合わせから引く。前回と同じものは避ける */
CHUNKS6.forEach(function(c){c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
/* ===================== 複合（練習するにだけ出る。この問題に実際に出る組み合わせ） ===================== */
var COMBOS6=[
 {id:"vlanaccess",name:"VLAN作成＋アクセスポート",
  lines:function(v){return ["vlan "+v.num,"name "+v.name,"interface "+v.if,"switchport mode access","switchport access vlan "+v.num];},
  q:function(v){return v.dev+" に "+v.name+" という名前の VLAN "+v.num+" を作成し、"+v.if+" をその VLAN のアクセスポートにしなさい";},
  cases:function(){var D=VALS.data;return [{dev:"SW1",num:D.num,name:D.name,if:VALS.trunkIf},{dev:"SW2",num:D.num,name:D.name,if:VALS.trunkIf},{dev:"SW1",num:D.num,name:D.name,if:VALS.edgeIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return st.vlans[v.num]===v.name&&!!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"showaccess",name:"show vlan＋アクセスポート",
  seq:function(v){return ["enable","show vlan","configure terminal","interface "+v.if,"switchport mode access","switchport access vlan "+v.num,"end"];},
  lines:function(v){return ["show vlan","interface "+v.if,"switchport mode access","switchport access vlan "+v.num];},
  q:function(v){return v.dev+" で "+v.name+" という名前の VLAN の番号を調べ、"+v.if+" をその VLAN のアクセスポートにしなさい";},
  cases:function(){var A=VALS.avail;return [{dev:"SW2",num:A.num,name:A.name,if:VALS.edgeIf}];},
  ok:function(st,v){var i=st.ifs[v.if];return st.shownVlan===true&&!!i&&i.mode==="access"&&i.access===v.num;}},
 {id:"accessvoice",name:"アクセスポート＋音声VLAN",
  lines:function(v){return ["interface "+v.if,"switchport mode access","switchport access vlan "+v.num,"switchport voice vlan "+v.num2];},
  q:function(v){return v.dev+" の "+v.if+" に VLAN "+v.num+" のアクセスポートを作成し、音声VLAN "+v.num2+" を設定しなさい";},
  cases:function(){return [{dev:"SW1",if:VALS.edgeIf,num:VALS.data.num,num2:VALS.voice.num}];},
  ok:function(st,v){var i=st.ifs[v.if];return !!i&&i.mode==="access"&&i.access===v.num&&i.voice===v.num2;}}
];
COMBOS6.forEach(function(c){c.combo=true;c.draw=function(prev){var all=c.cases(),cs=all.filter(function(x){return !prev||JSON.stringify(x)!==JSON.stringify(prev);});return pick(cs.length?cs:all);};});
PROBLEMS[6]={name:"Voice VLAN Configuration",valsets:VALSETS6,build:buildSim,setPorts:setPorts,chunks:CHUNKS6,combos:COMBOS6,img:TOPO_IMGS[6]};
})();
