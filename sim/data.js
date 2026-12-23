/* ===================== 問題の登録 ===================== */
/* 1問＝{name, valsets, build, setPorts, chunks, combos, img}。useProblem(no) でその問題の値・図・塊を使う */
var PROBLEMS={};
var VALSETS,VALS,SIM,CHUNKS,COMBOS,TOPO_IMG;
/* ===================== 共通 ===================== */
var PRE=[["enable","特権モードに入る"],["configure terminal","設定モードに入る"]],POST=[["end","特権モードに戻る"]];
function pick(a){return a[Math.floor(Math.random()*a.length)];}
/* 問題を選ぶ：その問題の値・図・塊・複合を使う */
function useProblem(no){
  var P=PROBLEMS[no];G.pno=no;
  VALSETS=P.valsets;CHUNKS=P.chunks;COMBOS=P.combos;TOPO_IMG=P.img;
  useValSet(0);
}
/* 値の組を切り替える（文・図・採点・初期VLAN・出題がすべて変わる） */
function useValSet(i){
  var P=PROBLEMS[G.pno];VALS=VALSETS[i%VALSETS.length];SIM=P.build(VALS);P.setPorts(SIM,VALS);
  SIM.tasks.forEach(function(t){t.check=function(S){return t.steps.every(function(s){return s.kind?true:s.check(S);});};});
}
/* ランダムテスト：★の数で段階が上がる。★0＝単体のみ（種類を1回ずつ、余りはまだ出ていない単体）。
   ★1以上＝まだ出ていない組み合わせから5問（複合を先に、次に単体）。全部出たら記録を空にして最初から（startDrill）。
   ★の上限＝組み合わせの総数÷5 の切り上げ。上限の回数だけ受ければ全通りが出る */
/* 組み合わせの識別：値ではなく一覧の中の順番で表す（値の組が変わっても同じ組み合わせとみなす） */
function caseKey(c,v){var all=c.cases(),j=JSON.stringify(v);for(var i=0;i<all.length;i++)if(JSON.stringify(all[i])===j)return c.id+":"+i;return c.id+":"+j;}
function allCaseKeys(){var ks=[];CHUNKS.concat(COMBOS).forEach(function(c){c.cases().forEach(function(v){ks.push(caseKey(c,v));});});return ks;}
function drawCase(c,used){
  var all=c.cases(),fresh=all.filter(function(v){return !used[caseKey(c,v)];});
  return pick(fresh.length?fresh:all);
}
function drawDrill(stage,used){
  used=used||{};
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function unusedCount(c){return c.cases().filter(function(v){return !used[caseKey(c,v)];}).length;}
  function most(list){/* まだ出ていない値が多い種類から */return shuffle(list.slice()).sort(function(a,b){return unusedCount(b)-unusedCount(a);});}
  var qs=[];
  function add(c){var v=drawCase(c,used);used[caseKey(c,v)]=1;qs.push({c:c,v:v,dev:v.dev});}
  if(stage<=0){
    most(CHUNKS).slice(0,5).forEach(add);/* 種類を1回ずつ（5種を超えるときは、まだ出ていない値が多い5種） */
    while(qs.length<5)add(most(CHUNKS)[0]);/* 余りは、まだ出ていない単体 */
  }else{
    while(qs.length<5){
      var cs=most(COMBOS.filter(function(c){return unusedCount(c)>0;}));/* まだ出ていない複合を先に */
      if(!cs.length)cs=most(CHUNKS.filter(function(c){return unusedCount(c)>0;}));/* 次に、まだ出ていない単体 */
      if(!cs.length)cs=[pick(COMBOS.length?COMBOS:CHUNKS)];/* 全部出ていれば任意（次回は記録が空になる） */
      add(cs[0]);
    }
  }
  return shuffle(qs);
}

/* ルートの問題文。マスクが 255.255.255.255 ならホストルート、宛先とマスクが 0.0.0.0 ならデフォルトルート
   （どちらも実践問題の手順文で使っている言い方に合わせる） */
function routeQ(v,o){
  o=o||{};
  var t;
  if(o.v6)t=(v.dst==="::/0")?"IPv6 のデフォルトルート":"宛先 "+v.dst+" の IPv6 のルート";
  else if(v.dst==="0.0.0.0"&&v.mask==="0.0.0.0")t="デフォルトルート";
  else if(v.mask==="255.255.255.255")t="宛先 "+v.dst+" のホストルート";
  else t="宛先 "+v.dst+" "+v.mask+" のルート";
  var to=o.oif?("出口のポート "+v.oif):("ネクストホップ "+v.nh);
  return v.dev+" に、"+t+"を、"+to+(o.ad?"、管理距離 "+v.ad:"")+" で設定しなさい";
}
/* ルートのお手本。決まっている値はそのまま出し、変わる値だけ〔 〕にする
   （デフォルトルートの 0.0.0.0 0.0.0.0、ホストルートの 255.255.255.255、IPv6 の ::/0） */
function routeForm(v,o){
  o=o||{};
  var last=o.oif?"〔IF〕":"〔ネクストホップ〕",ad=o.ad?" 〔番号〕":"",cmd,w;
  if(o.v6){
    if(v.dst==="::/0"){cmd="ipv6 route ::/0 "+last;w=o.ad?"宛先は ::/0。番号は管理距離":"デフォルトルートは 宛先が ::/0";}
    else{cmd="ipv6 route 〔宛先〕 "+last;w=o.ad?"管理距離。大きいほど後回し":"宛先とネクストホップ";}
  }else if(v.dst==="0.0.0.0"&&v.mask==="0.0.0.0"){
    cmd="ip route 0.0.0.0 0.0.0.0 "+last;
    w=o.ad?"宛先もマスクも 0.0.0.0。番号は管理距離":"デフォルトルートは 宛先もマスクも 0.0.0.0";
  }else if(v.mask==="255.255.255.255"){
    cmd="ip route 〔宛先〕 255.255.255.255 "+last;
    w=o.ad?"マスクは 255.255.255.255。番号は管理距離":"ホストルートはマスクが 255.255.255.255";
  }else{
    cmd="ip route 〔宛先〕 〔マスク〕 "+last;
    w=o.ad?"管理距離。大きいほど後回し":(o.oif?"宛先・マスク・出口のポートの順で経路を書く":"宛先・マスク・ネクストホップの順");
  }
  return [[cmd+ad,w]];
}
