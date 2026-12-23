/* ===================== コマンド文法 =====================
   設定モード直下のコマンド（lldp run、ntp、ip nat inside source、username など）は、実機と同じく interface などの中からも打てる（at:CFG） */
function W(f,m){return {k:"w",f:f,m:m||f};}
var S_NUM={k:"s",n:"番号",re:/^\d{1,4}$/,parse:function(x){return parseInt(x,10);}};
var S_NAME={k:"s",n:"名前",re:/^\S+$/,parse:function(x){return x;}};
/* ---------- ポート名 ----------
   受け付け：型の語は正式名の前方一致（e／eth／ethernet → Ethernet、g／gi → GigabitEthernet、lo → Loopback、vl／vlan → Vlan、po／port-channel → Port-channel。大文字小文字は問わない）。
   機器の中の名前（ifs のキー・data の値）は短い形：e0/0、e0/0.10、g0/0、Po44、Vlan101、Loopback0。表示（お手本・模範解答・show）は ifFull() で正式名 */
var IF_TYPES=[["Ethernet","e"],["GigabitEthernet","g"],["Loopback","Loopback"],["Port-channel","Po"],["Vlan","Vlan"]];
var IF_NUM=/^\d+(?:\/\d+)*(?:\.\d+)?$/;
function ifTypeOf(pre){pre=pre.toLowerCase();var hits=IF_TYPES.filter(function(t){return t[0].toLowerCase().indexOf(pre)===0;});return hits.length===1?hits[0]:null;}
function ifParse(word){var m=word.match(/^([a-z][a-z-]*?)(\d.*)$/i);if(!m||!IF_NUM.test(m[2]))return null;var t=ifTypeOf(m[1]);return t?t[1]+m[2]:null;}
/* interface range の範囲。1ポートだけの range（`interface range Ethernet0/1`）も実機と同じく受ける（e0/1 - 1 として持つ） */
function ifParseRange(word){var m=word.match(/^([a-z][a-z-]*?)(\d+\/)(\d+)(?:-(\d+))?$/i);if(!m)return null;var t=ifTypeOf(m[1]);return t?t[1]+m[2]+m[3]+" - "+(m[4]!==undefined?m[4]:m[3]):null;}
/* 短い形 → 正式名（e0/0 → Ethernet0/0、e0/1 - 3 → Ethernet0/1 - 3、Po44 → Port-channel44。Vlan・Loopback はそのまま） */
function ifFull(s){if(!s)return s;var m=String(s).match(/^(e|g|Po)(\d.*)$/);if(!m)return s;return {e:"Ethernet",g:"GigabitEthernet",Po:"Port-channel"}[m[1]]+m[2];}
function ifTypeIdx(full){for(var i=0;i<IF_TYPES.length;i++)if(full.indexOf(IF_TYPES[i][0])===0)return i;return IF_TYPES.length;}
var IF_OPTS=IF_TYPES.map(function(t){return t[0];});
var S_IF={k:"s",n:"IF",re:{test:function(w){return ifParse(w)!==null;}},parse:ifParse,opts:IF_OPTS,nosp:true};
var S_IFR={k:"s",n:"IF",re:{test:function(w){return ifParseRange(w)!==null;}},parse:ifParseRange,opts:IF_OPTS,nosp:true};/* interface range の範囲（e0/1 - 3）*/
var S_IP={k:"s",n:"IP",re:/^\d{1,3}(\.\d{1,3}){3}$/,parse:function(x){return x;}};
var S_MASK={k:"s",n:"マスク",re:/^\d{1,3}(\.\d{1,3}){3}$/,parse:function(x){return x;}};
var S_WILD={k:"s",n:"ワイルドカード",re:/^\d{1,3}(\.\d{1,3}){3}$/,parse:function(x){return x;}};
var S_IPV6={k:"s",n:"IPv6",re:/^[0-9a-f:]*:[0-9a-f:]*\/\d{1,3}$/i,parse:function(x){return x.toLowerCase();}};/* プレフィックス長つき */
var S_USER={k:"s",n:"ユーザ",re:/^\S+$/,parse:function(x){return x;}};
var S_PW={k:"s",n:"パスワード",re:/^\S+$/,parse:function(x){return x;}};
var S_TIME={k:"s",n:"時刻",re:/^\d{1,2}:\d{2}:\d{2}$/,parse:function(x){return x;}};
var S_DAY={k:"s",n:"日",re:/^\d{1,2}$/,parse:function(x){return parseInt(x,10);}};
var S_MON={k:"s",n:"月",re:/^[A-Za-z]{3,9}$/,parse:function(x){return x.slice(0,3).charAt(0).toUpperCase()+x.slice(1,3).toLowerCase();}};
var S_YEAR={k:"s",n:"年",re:/^\d{4}$/,parse:function(x){return parseInt(x,10);}};
var S_MODE={k:"s",n:"モード",re:/^(active|passive)$/i,parse:function(x){return x.toLowerCase();},opts:["active","passive"]};/* LACP のモード */
var S_VLIST={k:"s",n:"番号",re:/^\d{1,4}(,\d{1,4})*$/,parse:function(x){return x;}};/* 許可 VLAN の一覧（210／110,210。, 区切り） */
var S_IPV6A={k:"s",n:"IPv6",re:/^[0-9a-f:]*:[0-9a-f:]*$/i,parse:function(x){return x.toLowerCase();}};/* 宛先（長さなし） */
/* 同じ種類の値が1行に2つ以上あるとき、位置ごとに名前を分ける（〔IP〕〔IP〕→〔宛先〕〔ネクストホップ〕） */
var S_NH={k:"s",n:"ネクストホップ",re:S_IP.re,parse:S_IP.parse};
var S_NH6={k:"s",n:"ネクストホップ",re:S_IPV6A.re,parse:S_IPV6A.parse};
var S_DST={k:"s",n:"宛先",re:S_IP.re,parse:S_IP.parse};
var S_DST6={k:"s",n:"宛先",re:S_IPV6.re,parse:S_IPV6.parse};
var S_DST6A={k:"s",n:"宛先",re:S_IPV6A.re,parse:S_IPV6A.parse};/* 長さなし（ping・traceroute の相手） */
var S_NET={k:"s",n:"IP",re:S_IP.re,parse:S_IP.parse};/* OSPF で広告するネットワーク */
var S_ALG={k:"s",n:"種類",re:/^(md5|scrypt|sha256)$/i,parse:function(x){return x.toLowerCase();},opts:["md5","scrypt","sha256"]};/* algorithm-type */
var S_PROTO={k:"s",n:"プロトコル",re:/^(ip|tcp|udp|icmp|ospf)$/i,parse:function(x){return x.toLowerCase();},opts:["icmp","ip","ospf","tcp","udp"]};/* 拡張 ACL のプロトコル（画面には候補だけ出る） */
var S_PORT={k:"s",n:"番号",re:/^(\d{1,5}|telnet|www|bootpc|bootps|ssh|ftp|domain|http|https|smtp|tftp|ntp|snmp|syslog)$/i,parse:function(x){return x.toLowerCase();}};/* eq の番号・名前 */
/* ===== 値の種類ごとの決めごと =====
   fig     ＝ 図のどの表記と突き合わせるか（null は図に出ない値）
   nocase  ＝ 大文字小文字を無視して探す
   asName  ＝ 問題文はポート名のまま探す（Vlan101・Ethernet0/1）
   anyLink ＝ 図で線を限定しない（宛先のように、自分につながっていない先を指す値） */
function slotHi(t,fig,o){t.fig=fig||null;if(o)for(var k in o)t[k]=o[k];return t;}
slotHi(S_NUM,"num");slotHi(S_VLIST,"num");
slotHi(S_NAME,"name");
slotHi(S_IF,"if",{asName:true});slotHi(S_IFR,"if",{asName:true});
slotHi(S_IP,"ip");slotHi(S_NH,"ip");slotHi(S_DST,"ip",{anyLink:true});
slotHi(S_IPV6,"ip6",{nocase:true});slotHi(S_IPV6A,"ip6",{nocase:true});
slotHi(S_NH6,"ip6",{nocase:true});slotHi(S_DST6,"ip6",{nocase:true,anyLink:true});
slotHi(S_DST6A,"ip6",{nocase:true,anyLink:true,always:true});
/* 言い換え：この値のときは、問題文でこの言葉を探して光らせる */
slotHi(S_MASK,null,{alias:{"255.255.255.255":"ホストルート","0.0.0.0":"デフォルトルート"}});
slotHi(S_DST,"ip",{anyLink:true,always:true,alias:{"0.0.0.0":"デフォルトルート"}});
slotHi(S_NET,"ip",{anyLink:true,always:true});
slotHi(S_DST6,"ip6",{nocase:true,anyLink:true,always:true,alias:{"::/0":"デフォルトルート"}});
slotHi(S_WILD,null);slotHi(S_PORT,null);
slotHi(S_USER,null);slotHi(S_PW,null);slotHi(S_ALG,null);slotHi(S_PROTO,null);
slotHi(S_MODE,null);slotHi(S_TIME,null);slotHi(S_DAY,null);slotHi(S_MON,null);slotHi(S_YEAR,null);
var VIO_OPTS=["protect","restrict","shutdown"];function vioOf(w){var h=VIO_OPTS.filter(function(o){return o.indexOf(w.toLowerCase())===0;});return h.length===1?h[0]:null;}
var S_VIO={k:"s",n:"モード",re:{test:function(w){return vioOf(w)!==null;}},parse:vioOf,opts:VIO_OPTS};/* port-security violation（前方一致：pr → protect） */
var CFG=["(config)#","(config-vlan)#","(config-if)#","(config-if-range)#","(config-std-nacl)#","(config-ext-nacl)#","(dhcp-config)#","(config-line)#","(config-router)#"];
var IFM=["(config-if)#","(config-if-range)#"];/* interface の中（range も同じコマンドが打てる） */
var GRAMMAR=[
 {id:"enable",at:[">"],toks:[W("enable","en")],after:"#"},
 {id:"conft",at:["#"],toks:[W("configure","conf"),W("terminal","t")],after:"(config)#"},
 {id:"end",at:CFG,toks:[W("end","end")],after:"#"},
 {id:"exit",at:["(config)#"],toks:[W("exit","ex")],after:"#"},
 {id:"exit",at:["(config-vlan)#","(config-if)#","(config-if-range)#","(config-std-nacl)#","(config-ext-nacl)#","(dhcp-config)#","(config-line)#","(config-router)#"],toks:[W("exit","ex")],after:"(config)#"},
 {id:"show-vlan",at:["#"],toks:[W("show","sh"),W("vlan","vl")],after:"#"},
 {id:"show-vlan",at:["#"],toks:[W("show","sh"),W("vlan","vl"),W("brief","br")],after:"#"},
 {id:"show-ip-brief",at:["#"],toks:[W("show","sh"),W("ip","ip"),W("interface","int"),W("brief","br")],after:"#"},
 {id:"show-ip-vlan",at:["#"],toks:[W("show","sh"),W("ip","ip"),W("interface","int"),W("vlan","vl"),S_NUM],after:"#"},
 {id:"show-ipv6-brief",at:["#"],toks:[W("show","sh"),W("ipv6","ipv6"),W("interface","int"),W("brief","br")],after:"#"},
 {id:"show-run",at:["#"],toks:[W("show","sh"),W("running-config","run")],after:"#"},
 {id:"save",at:["#"],toks:[W("copy","cop"),W("running-config","run"),W("startup-config","start")],after:"#"},
 {id:"save",at:["#"],toks:[W("write","wr"),W("memory","mem")],after:"#"},
 {id:"save",at:["#"],toks:[W("write","wr")],after:"#"},
 {id:"vlan",at:CFG,toks:[W("vlan","vl"),S_NUM],after:"(config-vlan)#"},
 {id:"name",at:["(config-vlan)#"],toks:[W("name","na"),S_NAME],after:"(config-vlan)#"},
 {id:"interface",at:CFG,toks:[W("interface","int"),S_IF],after:"(config-if)#"},
 {id:"interface-range",at:CFG,toks:[W("interface","int"),W("range","ra"),S_IFR],after:"(config-if-range)#"},
 {id:"mode-access",at:IFM,toks:[W("switchport","sw"),W("mode","mo"),W("access","acc")],after:null},
 {id:"access-vlan",at:IFM,toks:[W("switchport","sw"),W("access","acc"),W("vlan","vl"),S_NUM],after:null},
 {id:"voice-vlan",at:IFM,toks:[W("switchport","sw"),W("voice","vo"),W("vlan","vl"),S_NUM],after:null},
 {id:"trunk-encap",at:IFM,toks:[W("switchport","sw"),W("trunk","tr"),W("encapsulation","enc"),W("dot1q","dot")],after:null},
 {id:"mode-trunk",at:IFM,toks:[W("switchport","sw"),W("mode","mo"),W("trunk","tr")],after:null},
 {id:"allowed-vlan",at:IFM,toks:[W("switchport","sw"),W("trunk","tr"),W("allowed","al"),W("vlan","vl"),S_VLIST],after:null},
 {id:"allowed-add",at:IFM,toks:[W("switchport","sw"),W("trunk","tr"),W("allowed","al"),W("vlan","vl"),W("add","ad"),S_NUM],after:null},
 {id:"tag-native",at:CFG,toks:[W("vlan","vl"),W("dot1q","dot"),W("tag","ta"),W("native","na")],after:"(config)#"},
 {id:"native-vlan",at:IFM,toks:[W("switchport","sw"),W("trunk","tr"),W("native","na"),W("vlan","vl"),S_NUM],after:null},
 {id:"channel-group",at:IFM,toks:[W("channel-group","ch"),S_NUM,W("mode","mo"),S_MODE],after:null},
 {id:"psec",at:IFM,toks:[W("switchport","sw"),W("port-security","port-s")],after:null},
 {id:"psec-max",at:IFM,toks:[W("switchport","sw"),W("port-security","port-s"),W("maximum","max"),S_NUM],after:null},
 {id:"psec-vio",at:IFM,toks:[W("switchport","sw"),W("port-security","port-s"),W("violation","vi"),S_VIO],after:null},
 {id:"psec-sticky",at:IFM,toks:[W("switchport","sw"),W("port-security","port-s"),W("mac-address","mac"),W("sticky","s")],after:null},
 {id:"lldp",at:CFG,toks:[W("lldp","ll"),W("run","ru")],after:"(config)#"},
 {id:"lldp-tx",at:IFM,toks:[W("lldp","ll"),W("transmit","tr")],after:null},
 {id:"lldp-rx",at:IFM,toks:[W("lldp","ll"),W("receive","re")],after:null},
 {id:"no-lldp-tx",at:IFM,toks:[W("no","no"),W("lldp","ll"),W("transmit","tr")],after:null},
 {id:"no-lldp-rx",at:IFM,toks:[W("no","no"),W("lldp","ll"),W("receive","re")],after:null},
 {id:"cdp-run",at:CFG,toks:[W("cdp","cdp"),W("run","ru")],after:"(config)#"},
 {id:"no-cdp",at:IFM,toks:[W("no","no"),W("cdp","cdp"),W("enable","en")],after:null},
 {id:"cdp",at:IFM,toks:[W("cdp","cdp"),W("enable","en")],after:null},
 {id:"no-shut",at:IFM,toks:[W("no","no"),W("shutdown","shut")],after:null},
 {id:"shutdown",at:IFM,toks:[W("shutdown","shut")],after:null},
 {id:"no-sw",at:IFM,toks:[W("no","no"),W("switchport","sw")],after:null},
 {id:"ip-addr",at:IFM,toks:[W("ip","ip"),W("address","add"),S_IP,S_MASK],after:null},
 {id:"ipv6-addr",at:IFM,toks:[W("ipv6","ipv6"),W("address","add"),S_IPV6],after:null},
 {id:"ipv6-eui",at:IFM,toks:[W("ipv6","ipv6"),W("address","add"),S_IPV6,W("eui-64","eui")],after:null},
 {id:"helper",at:IFM,toks:[W("ip","ip"),W("helper-address","hel"),S_IP],after:null},
 {id:"acl-group",at:IFM,toks:[W("ip","ip"),W("access-group","access-g"),S_NAME,W("in","in")],after:null},
 {id:"ospf-pri",at:IFM,toks:[W("ip","ip"),W("ospf","ospf"),W("priority","pri"),S_NUM],after:null},
 {id:"ospf-p2p",at:IFM,toks:[W("ip","ip"),W("ospf","ospf"),W("network","net"),W("point-to-point","p")],after:null},
 {id:"ospf-if",at:IFM,toks:[W("ip","ip"),W("ospf","ospf"),S_NUM,W("area","ar"),S_NUM],after:null},
 {id:"snoop-trust",at:IFM,toks:[W("ip","ip"),W("dhcp","dh"),W("snooping","sn"),W("trust","tr")],after:null},
 {id:"ping",at:["#"],toks:[W("ping","pi"),S_DST],after:"#"},
 {id:"ping6",at:["#"],toks:[W("ping","pi"),W("ipv6","ipv6"),S_DST6A],after:"#"},
 {id:"ping6",at:["#"],toks:[W("ping","pi"),S_DST6A],after:"#"},
 {id:"traceroute",at:["#"],toks:[W("traceroute","tr"),S_DST],after:"#"},
 {id:"traceroute",at:["#"],toks:[W("traceroute","tr"),S_DST6A],after:"#"},
 {id:"ospf-clear",at:["#"],toks:[W("clear","cl"),W("ip","ip"),W("ospf","ospf"),W("process","pr")],after:"#"},
 {id:"ospf-yes",at:["#"],toks:[W("yes","y")],after:"#"},/* 問い（Reset ALL OSPF processes? [no]:）の直後の1行だけ受け付ける（parseDev） */
 {id:"ospf-no",at:["#"],toks:[W("no","n")],after:"#"},
 {id:"acl-std",at:CFG,toks:[W("ip","ip"),W("access-list","access-l"),W("standard","st"),S_NAME],after:"(config-std-nacl)#"},
 {id:"permit",at:["(config-std-nacl)#"],toks:[W("permit","pe"),S_IP],after:"(config-std-nacl)#"},
 {id:"acl-ext",at:CFG,toks:[W("ip","ip"),W("access-list","access-l"),W("extended","ex"),S_NAME],after:"(config-ext-nacl)#"},
 {id:"acl-num",at:CFG,toks:[W("access-list","access-l"),S_NUM,W("permit","pe"),S_IP,S_WILD],after:"(config)#"},
 {id:"acl-num",at:CFG,toks:[W("access-list","access-l"),S_NUM,W("deny","de"),S_IP,S_WILD],after:"(config)#"},
 {id:"nat-in",at:IFM,toks:[W("ip","ip"),W("nat","nat"),W("inside","in")],after:null},
 {id:"nat-out",at:IFM,toks:[W("ip","ip"),W("nat","nat"),W("outside","out")],after:null},
 {id:"pat",at:CFG,toks:[W("ip","ip"),W("nat","nat"),W("inside","in"),W("source","so"),W("list","li"),S_NUM,W("interface","int"),S_IF,W("overload","ov")],after:"(config)#"},/* 番号形（先に置く） */
 {id:"pat",at:CFG,toks:[W("ip","ip"),W("nat","nat"),W("inside","in"),W("source","so"),W("list","li"),S_NAME,W("interface","int"),S_IF,W("overload","ov")],after:"(config)#"},
 {id:"nat-pool",at:CFG,toks:[W("ip","ip"),W("nat","nat"),W("pool","po"),S_NAME,S_IP,S_IP,W("netmask","net"),S_MASK],after:"(config)#"},
 {id:"nat-src-pool",at:CFG,toks:[W("ip","ip"),W("nat","nat"),W("inside","in"),W("source","so"),W("list","li"),S_NAME,W("pool","po"),S_NAME],after:"(config)#"},
 {id:"ntp-master",at:CFG,toks:[W("ntp","ntp"),W("master","mas")],after:"(config)#"},
 {id:"ntp-master",at:CFG,toks:[W("ntp","ntp"),W("master","mas"),S_NUM],after:"(config)#"},
 {id:"ntp-source",at:CFG,toks:[W("ntp","ntp"),W("source","so"),S_IF],after:"(config)#"},
 {id:"ntp-server",at:CFG,toks:[W("ntp","ntp"),W("server","se"),S_IP],after:"(config)#"},
 {id:"clock-set",at:["#"],toks:[W("clock","cl"),W("set","se"),S_TIME,S_DAY,S_MON,S_YEAR],after:"#"},
 {id:"dhcp-pool",at:CFG,toks:[W("ip","ip"),W("dhcp","dh"),W("pool","po"),S_NAME],after:"(dhcp-config)#"},
 {id:"dhcp-net",at:["(dhcp-config)#"],toks:[W("network","net"),S_IP,S_MASK],after:"(dhcp-config)#"},
 {id:"dhcp-ex",at:CFG,toks:[W("ip","ip"),W("dhcp","dh"),W("excluded-address","ex"),S_IP,S_IP],after:"(config)#"},
 {id:"ip-dhcp",at:IFM,toks:[W("ip","ip"),W("address","add"),W("dhcp","dh")],after:null},
 {id:"snoop",at:CFG,toks:[W("ip","ip"),W("dhcp","dh"),W("snooping","sn")],after:"(config)#"},
 {id:"snoop-vlan",at:CFG,toks:[W("ip","ip"),W("dhcp","dh"),W("snooping","sn"),W("vlan","vl"),S_VLIST],after:"(config)#"},/* , 区切りの一覧（102,202）も受ける。2行に分けても同じ */
 {id:"snoop-verify",at:CFG,toks:[W("ip","ip"),W("dhcp","dh"),W("snooping","sn"),W("verify","ve"),W("mac-address","ma")],after:"(config)#"},
 {id:"no-snoop-opt",at:CFG,toks:[W("no","no"),W("ip","ip"),W("dhcp","dh"),W("snooping","sn"),W("information","inf"),W("option","op")],after:"(config)#"},
 {id:"ip-route",at:CFG,toks:[W("ip","ip"),W("route","ro"),S_DST,S_MASK,S_NH],after:"(config)#"},
 {id:"ip-route-oif",at:CFG,toks:[W("ip","ip"),W("route","ro"),S_DST,S_MASK,S_IF],after:"(config)#"},/* 出口がポートの形（SIM 34）。ネクストホップ形とは別物 */
 {id:"ip-routing",at:CFG,toks:[W("ip","ip"),W("routing","routi")],after:"(config)#"},/* 初期設定に入れる行 */
 {id:"def-info",at:["(config-router)#"],toks:[W("default-information","default-i"),W("originate","or")],after:"(config-router)#"},/* 同 */
 {id:"def-router",at:["(dhcp-config)#"],toks:[W("default-router","default-r"),S_IP],after:"(dhcp-config)#"},/* 同 */
 {id:"encap-dot1q",at:IFM,toks:[W("encapsulation","enc"),W("dot1q","dot"),S_NUM],after:null},/* サブインターフェースのタグ付け（同） */
 {id:"ip-route-ad",at:CFG,toks:[W("ip","ip"),W("route","ro"),S_DST,S_MASK,S_NH,S_NUM],after:"(config)#"},
 {id:"ipv6-route",at:CFG,toks:[W("ipv6","ipv6"),W("route","ro"),S_DST6,S_NH6],after:"(config)#"},
 {id:"ipv6-route-ad",at:CFG,toks:[W("ipv6","ipv6"),W("route","ro"),S_DST6,S_NH6,S_NUM],after:"(config)#"},
 {id:"router-ospf",at:CFG,toks:[W("router","router"),W("ospf","o"),S_NUM],after:"(config-router)#"},
 {id:"router-id",at:["(config-router)#"],toks:[W("router-id","router-id"),S_IP],after:"(config-router)#"},
 {id:"ospf-network",at:["(config-router)#"],toks:[W("network","net"),S_NET,S_WILD,W("area","ar"),S_NUM],after:"(config-router)#"},
 {id:"hostname",at:CFG,toks:[W("hostname","host"),S_NAME],after:"(config)#"},
 {id:"domain",at:CFG,toks:[W("ip","ip"),W("domain-name","domain-n"),S_NAME],after:"(config)#"},
 {id:"ssh-ver",at:CFG,toks:[W("ip","ip"),W("ssh","ssh"),W("version","ver"),S_NUM],after:"(config)#"},
 {id:"line-vty",at:CFG,toks:[W("line","li"),W("vty","v"),S_NUM,S_NUM],after:"(config-line)#"},
 {id:"transport-ssh",at:["(config-line)#"],toks:[W("transport","tr"),W("input","in"),W("ssh","ssh")],after:"(config-line)#"},
 {id:"transport-telnet",at:["(config-line)#"],toks:[W("transport","tr"),W("input","in"),W("telnet","te")],after:"(config-line)#"},
 {id:"login-local",at:["(config-line)#"],toks:[W("login","logi"),W("local","lo")],after:"(config-line)#"},
 {id:"username",at:CFG,toks:[W("username","user"),S_USER,W("password","pas"),S_PW],after:"(config)#"},
 {id:"username-pp",at:CFG,toks:[W("username","user"),S_USER,W("privilege","pri"),S_NUM,W("password","pas"),S_PW],after:"(config)#"},
 {id:"username-ps",at:CFG,toks:[W("username","user"),S_USER,W("privilege","pri"),S_NUM,W("secret","sec"),S_PW],after:"(config)#"},
 {id:"username-pa",at:CFG,toks:[W("username","user"),S_USER,W("privilege","pri"),S_NUM,W("algorithm-type","alg"),S_ALG,W("secret","sec"),S_PW],after:"(config)#"},
 {id:"rsa",at:CFG,toks:[W("crypto","cry"),W("key","k"),W("generate","gen"),W("rsa","rsa"),W("modulus","mod"),S_NUM],after:"(config)#"}
];
/* 拡張 ACL の行：permit｜deny プロトコル 送信元 宛先 [eq 番号｜echo] [log-input]（送信元・宛先＝any／host IP／IP ワイルドカード）。組み合わせを規則として生やす */
(function(){
  var ADDR=[[W("any","an")],[W("host","ho"),S_IP],[S_IP,S_WILD]];
  var TAIL=[[],[W("eq","eq"),S_PORT],[W("echo","ec")],[W("log-input","log-i")],[W("eq","eq"),S_PORT,W("log-input","log-i")],[W("echo","ec"),W("log-input","log-i")]];
  [["permit","pe"],["deny","de"]].forEach(function(a){ADDR.forEach(function(s){ADDR.forEach(function(d){TAIL.forEach(function(t){
    GRAMMAR.push({id:"acl-ext-entry",at:["(config-ext-nacl)#"],toks:[W(a[0],a[1]),S_PROTO].concat(s,d,t),after:"(config-ext-nacl)#"});
  });});});});
  /* 番号付きの拡張 ACL（初期設定の access-list 192 permit ip … any） */
  [["permit","pe"],["deny","de"]].forEach(function(a){ADDR.forEach(function(s){ADDR.forEach(function(d){
    GRAMMAR.push({id:"acl-num-ext",at:CFG,toks:[W("access-list","access-l"),S_NUM,W(a[0],a[1]),S_PROTO].concat(s,d),after:"(config)#"});
  });});});
})();
var PARSE_MODES=[];GRAMMAR.forEach(function(r){if(PARSE_MODES.indexOf(r.at[0])<0)PARSE_MODES.push(r.at[0]);});
function kwMatch(tok,word){word=word.toLowerCase();return tok.f.indexOf(word)===0&&word.length>=tok.m.length;}
function tokOk(t,w){return t.k==="w"?kwMatch(t,w):t.re.test(w);}
/* 語に分ける。範囲「e0/1 - 3」は1語に、interface の直後の「vlan 101」「port-channel 44」「loopback 0」は「vlan101」のように1語にまとめる（正式名 Vlan101 と同じ扱い） */
function splitWords(line){
  var words=line.trim().replace(/(\d)\s*-\s*(\d)/g,"$1-$2").split(/\s+/).filter(Boolean);
  if(words.length>=3&&kwMatch(W("interface","int"),words[0])){
    var j=kwMatch(W("range","ra"),words[1])&&words.length>=4?2:1;
    if(/^[a-z][a-z-]*$/i.test(words[j])&&ifTypeOf(words[j])&&/^\d+(\/\d+)*(\.\d+)?(-\d+)?$/.test(words[j+1]))words.splice(j,2,words[j]+words[j+1]);
  }
  return words;
}
/* 行の解釈：{ok:true,rule,vals} / {ok:false,reason:"place",rule} / {ok:false,reason:"word"|"short"|"long",pos,tok,rule} */
function parseLine(line,mode){
  var words=splitWords(line);
  if(!words.length)return {ok:false,reason:"empty",words:words,pos:0};
  var place=null;
  for(var i=0;i<GRAMMAR.length;i++){
    var r=GRAMMAR[i];if(r.toks.length!==words.length)continue;
    var vals={},good=true;
    for(var j=0;j<r.toks.length;j++){var t=r.toks[j];if(!tokOk(t,words[j])){good=false;break;}if(t.k==="s")vals[vals[t.n]===undefined?t.n:t.n+"2"]=t.parse(words[j]);}
    if(good){if(r.at.indexOf(mode)>=0)return {ok:true,rule:r,vals:vals,words:words};if(!place)place={ok:false,reason:"place",rule:r,vals:vals,words:words,pos:0};}
  }
  if(place)return place;
  /* 文法にない：いちばん長く一致する規則を探し、最初に外れた語を返す（今の場所の規則を優先） */
  var best=null;
  GRAMMAR.forEach(function(r){
    var n=0;while(n<Math.min(words.length,r.toks.length)&&tokOk(r.toks[n],words[n]))n++;
    var here=r.at.indexOf(mode)>=0?1:0;
    if(!best||n>best.n||(n===best.n&&here>best.here))best={n:n,here:here,rule:r};
  });
  var pos=Math.min(best.n,words.length-1);
  if(best.n===words.length&&words.length<best.rule.toks.length)return {ok:false,reason:"short",rule:best.rule,pos:words.length,tok:best.rule.toks[words.length],words:words};
  if(best.n===best.rule.toks.length&&words.length>best.rule.toks.length)return {ok:false,reason:"long",rule:best.rule,pos:best.rule.toks.length,words:words};
  return {ok:false,reason:"word",rule:best.rule,pos:pos,tok:best.rule.toks[Math.min(best.n,best.rule.toks.length-1)],words:words};
}
/* どこかの場所で通る行として解釈する（場所ごとに試す） */
function parseAny(line){for(var i=0;i<PARSE_MODES.length;i++){var p=parseLine(line,PARSE_MODES[i]);if(p.ok)return p;}return parseLine(line,"#");}
/* 機器で打った行の解釈：y／n は OSPF の問いの直後だけ受け付ける */
function parseDev(d,line){
  var p=parseLine(line,d.mode);
  if(p.ok&&(p.rule.id==="ospf-yes"||p.rule.id==="ospf-no")&&!d.state.ospfAsk)return {ok:false,reason:"word",rule:p.rule,pos:0,tok:p.rule.toks[0],words:p.words};
  return p;
}
/* 行の正規形（語は正式な綴り、値は解釈した値）。拡張 ACL の行の記録と show running-config に使う */
function canonLine(p){return p.rule.toks.map(function(t,i){return t.k==="w"?t.f:String(t.parse(p.words[i]));}).join(" ");}
/* 表示用：ポート名だけ正式名にした行（そのほかの語・値は元のまま）。interface vlan 101 → interface Vlan101 */
function fmtLine(line){
  var p=parseAny(line);if(!p.ok)return line;
  return p.rule.toks.map(function(t,i){return (t===S_IF||t===S_IFR)?ifFull(t.parse(p.words[i])):p.words[i];}).join(" ");
}
/* お手本の form の表示：interface port-channel 〔番号〕 → interface Port-channel〔番号〕、interface vlan 〔番号〕 → interface Vlan〔番号〕 */
function fmtForm(s){return s.replace(/^interface (port-channel|vlan) 〔番号〕$/i,function(m,t){return "interface "+(t.toLowerCase()==="vlan"?"Vlan":"Port-channel")+"〔番号〕";});}
function psecOf(i){if(!i.psec)i.psec={on:false,max:null,violation:null,sticky:false};return i.psec;}
function applyLine(dev,p){
  var st=dev.state,r=p.rule,v=p.vals;
  switch(r.id){
    case "vlan":st.curVlan=v["番号"];if(st.vlans[v["番号"]]===undefined)st.vlans[v["番号"]]="";break;
    case "name":st.vlans[st.curVlan]=v["名前"];break;
    case "interface":st.curIf=v.IF;if(!st.ifs[v.IF])st.ifs[v.IF]=newIf();break;
    case "interface-range":st.curIf=v.IF;ifList(v.IF).forEach(function(i){if(!st.ifs[i])st.ifs[i]=newIf();});break;
    case "allowed-add":eachIf(st,function(i){i.allowedAdd.push(v["番号"]);});break;/* add で足した番号は別に持つ（allowed は置き換えの一覧のまま。SIM 32 t1「VLAN 10 のみ」の判定を崩さない） */
    case "tag-native":st.tagNative=true;break;
    case "native-vlan":eachIf(st,function(i){i.native=v["番号"];});break;
    case "channel-group":eachIf(st,function(i){i.cg={num:v["番号"],mode:v["モード"]};});if(!st.ifs["Po"+v["番号"]])st.ifs["Po"+v["番号"]]=newIf();break;
    case "mode-access":eachIf(st,function(i){i.mode="access";});break;
    case "access-vlan":eachIf(st,function(i){i.access=v["番号"];});break;
    case "voice-vlan":eachIf(st,function(i){i.voice=v["番号"];});break;
    case "trunk-encap":eachIf(st,function(i){i.encap="dot1q";});break;
    case "mode-trunk":eachIf(st,function(i){i.mode="trunk";});break;
    case "allowed-vlan":eachIf(st,function(i){i.allowed=v["番号"];});break;
    case "psec":eachIf(st,function(i){psecOf(i).on=true;});break;
    case "psec-max":eachIf(st,function(i){psecOf(i).max=v["番号"];});break;
    case "psec-vio":eachIf(st,function(i){psecOf(i).violation=v["モード"];});break;
    case "psec-sticky":eachIf(st,function(i){psecOf(i).sticky=true;});break;
    case "no-cdp":eachIf(st,function(i){i.cdp=false;});break;
    case "cdp":eachIf(st,function(i){i.cdp=true;});break;
    case "lldp":st.lldp=true;break;
    case "lldp-tx":eachIf(st,function(i){i.lldpTx=true;});break;
    case "lldp-rx":eachIf(st,function(i){i.lldpRx=true;});break;
    case "no-lldp-tx":eachIf(st,function(i){i.lldpTx=false;});break;
    case "no-lldp-rx":eachIf(st,function(i){i.lldpRx=false;});break;
    case "cdp-run":st.cdp=true;break;
    case "no-shut":eachIf(st,function(i){i.shut=false;i.shutCmd=false;});break;
    case "shutdown":eachIf(st,function(i){i.shut=true;i.shutCmd=true;});break;/* 打ったときだけ true（初期値の shut:true とは別） */
    case "no-sw":eachIf(st,function(i){i.l3=true;});break;
    case "ip-addr":eachIf(st,function(i){i.ip=v.IP;i.mask=v["マスク"];});break;
    case "ipv6-addr":eachIf(st,function(i){i.ipv6=v.IPv6;i.ipv6Raw=p.words[2];i.eui=false;});break;
    case "ipv6-eui":eachIf(st,function(i){i.ipv6=v.IPv6;i.ipv6Raw=p.words[2];i.eui=true;});break;
    case "helper":eachIf(st,function(i){i.helper=v.IP;});break;
    case "acl-group":eachIf(st,function(i){i.aclIn=v["名前"];});break;
    case "ospf-pri":eachIf(st,function(i){i.ospfPri=v["番号"];});break;
    case "ospf-p2p":eachIf(st,function(i){i.ospfNet="p2p";});break;
    case "ospf-if":eachIf(st,function(i){i.ospf={pid:v["番号"],area:v["番号2"]};});break;
    case "snoop-trust":eachIf(st,function(i){i.snoopTrust=true;});break;
    case "ping":case "ping6":st.pinged[v["宛先"]]=pingOk(dev,v["宛先"]);break;
    case "traceroute":st.traced[v["宛先"]]=true;break;
    case "ospf-clear":break;/* 問いを出す（ospfAsk は下で立てる） */
    case "ospf-yes":if(st.ospfAsk)st.ospfCleared=true;break;
    case "ospf-no":break;
    case "acl-std":st.curAcl=v["名前"];if(!st.acls[v["名前"]])st.acls[v["名前"]]={type:"standard",entries:[]};break;
    case "permit":if(st.acls[st.curAcl].entries.indexOf(v.IP)<0)st.acls[st.curAcl].entries.push(v.IP);break;
    case "acl-ext":st.curAcl=v["名前"];if(!st.acls[v["名前"]])st.acls[v["名前"]]={type:"extended",entries:[]};break;
    case "acl-ext-entry":{var a=st.acls[st.curAcl],e=canonLine(p);if(a&&a.entries.indexOf(e)<0)a.entries.push(e);}break;/* 行は正規形の文字列で、打った順に */
    case "acl-num":case "acl-num-ext":{var k=String(v["番号"]),ty=r.id==="acl-num"?"std-num":"ext-num";if(!st.acls[k])st.acls[k]={type:ty,entries:[]};var en=canonLine(p).split(" ").slice(2).join(" ");if(st.acls[k].entries.indexOf(en)<0)st.acls[k].entries.push(en);}break;
    case "nat-in":eachIf(st,function(i){i.nat="inside";});break;
    case "nat-out":eachIf(st,function(i){i.nat="outside";});break;
    case "pat":st.pat={list:v["番号"]!==undefined?v["番号"]:v["名前"],if:v.IF};break;
    case "nat-pool":st.natpools[v["名前"]]={from:v.IP,to:v.IP2,mask:v["マスク"]};break;
    case "nat-src-pool":st.natmap={list:v["名前"],pool:v["名前2"]};break;
    case "ntp-master":st.ntp.master=v["番号"]!==undefined?v["番号"]:true;break;/* 番号なしは true（「番号なしで打った」） */
    case "ntp-source":st.ntp.source=v.IF;break;
    case "ntp-server":st.ntp.server=v.IP;break;
    case "clock-set":st.clock=v["時刻"]+" "+v["日"]+" "+v["月"]+" "+v["年"];break;
    case "dhcp-pool":st.curPool=v["名前"];if(!st.dhcp.pools[v["名前"]])st.dhcp.pools[v["名前"]]={};break;
    case "dhcp-net":st.dhcp.pools[st.curPool].net=v.IP;st.dhcp.pools[st.curPool].mask=v["マスク"];break;
    case "dhcp-ex":st.dhcp.excluded[v.IP+" "+v.IP2]=true;break;
    case "ip-dhcp":eachIf(st,function(i){i.dhcp=true;});break;
    case "snoop":st.snoop.on=true;break;
    case "snoop-vlan":String(v["番号"]).split(",").forEach(function(x){var n=parseInt(x,10);if(st.snoop.vlans.indexOf(n)<0)st.snoop.vlans.push(n);});break;/* , 区切りは分けて持つ（2行に分けて打っても同じ） */
    case "snoop-verify":st.snoop.verify=true;break;
    case "no-snoop-opt":st.snoop.opt82=false;break;/* 打ったときだけ false */
    case "ip-route":st.routes.push({dst:v["宛先"],mask:v["マスク"],nh:v["ネクストホップ"],oif:null,ad:null});break;
    case "ip-route-oif":st.routes.push({dst:v["宛先"],mask:v["マスク"],nh:null,oif:v.IF,ad:null});break;
    case "ip-routing":st.ipRouting=true;break;
    case "def-info":if(st.ospf)st.ospf.defInfo=true;break;
    case "def-router":st.dhcp.pools[st.curPool].router=v.IP;break;
    case "encap-dot1q":eachIf(st,function(i){i.encap1q=v["番号"];});break;
    case "ip-route-ad":st.routes.push({dst:v["宛先"],mask:v["マスク"],nh:v["ネクストホップ"],oif:null,ad:v["番号"]});break;
    case "ipv6-route":st.routes6.push({dst:v["宛先"],nh:v["ネクストホップ"],ad:null});break;
    case "ipv6-route-ad":st.routes6.push({dst:v["宛先"],nh:v["ネクストホップ"],ad:v["番号"]});break;
    case "router-ospf":if(!st.ospf||st.ospf.pid!==v["番号"])st.ospf={pid:v["番号"],rid:null,networks:[],defInfo:false};break;
    case "router-id":if(st.ospf)st.ospf.rid=v.IP;break;
    case "ospf-network":if(st.ospf)st.ospf.networks.push({ip:v.IP,wild:v["ワイルドカード"],area:v["番号"]});break;
    case "hostname":st.hostname=v["名前"];break;
    case "domain":st.domain=v["名前"];break;
    case "ssh-ver":st.sshVer=v["番号"];break;
    case "line-vty":st.vty={from:v["番号"],to:v["番号2"],transport:null,login:null};break;
    case "transport-ssh":st.vty.transport="ssh";break;
    case "transport-telnet":st.vty.transport="telnet";break;
    case "login-local":st.vty.login="local";break;
    case "username":st.users[v["ユーザ"]]=v["パスワード"];st.userInfo[v["ユーザ"]]={priv:null,kind:"password",alg:null};break;
    case "username-pp":st.users[v["ユーザ"]]=v["パスワード"];st.userInfo[v["ユーザ"]]={priv:v["番号"],kind:"password",alg:null};break;
    case "username-ps":st.users[v["ユーザ"]]=v["パスワード"];st.userInfo[v["ユーザ"]]={priv:v["番号"],kind:"secret",alg:null};break;
    case "username-pa":st.users[v["ユーザ"]]=v["パスワード"];st.userInfo[v["ユーザ"]]={priv:v["番号"],kind:"secret",alg:v["種類"]};break;
    case "rsa":st.rsa=v["番号"];break;
    case "show-vlan":st.shownVlan=true;break;
    case "show-ip-brief":case "show-ipv6-brief":case "show-run":st.shown[r.id]=true;break;
    case "show-ip-vlan":st.shown[r.id]=true;st.shownVlanIf=v["番号"];break;
    case "save":dev.saved=JSON.parse(JSON.stringify(st));break;
  }
  st.ospfAsk=(r.id==="ospf-clear");/* 問いは直後の1行だけ */
  if(r.after!==null)dev.mode=r.after;/* after が null の行は今の場所のまま（interface と range の両方で打てる行） */
}
/* 今いるポート（range なら全部）*/
function ifList(cur){var m=cur&&cur.match(/^([eg]\d+\/)(\d+) - (\d+)$/);if(!m)return cur?[cur]:[];var a=[];for(var k=parseInt(m[2],10);k<=parseInt(m[3],10);k++)a.push(m[1]+k);return a;}
function eachIf(st,f){ifList(st.curIf).forEach(function(n){if(!st.ifs[n])st.ifs[n]=newIf();f(st.ifs[n],n);});}
function ifAll(st,cur,f){var l=ifList(cur);return l.length>0&&l.every(function(n){return !!st.ifs[n]&&f(st.ifs[n]);});}
/* ポートの状態の入れ物。cdp・lldpTx・lldpRx・shutCmd・snoopTrust は「打つまで未設定（null）」：cdp enable／no cdp enable、lldp transmit／no lldp transmit、shutdown／no shutdown のどちらを打ったかで true／false になる（実機の既定値では判定しない） */
function newIf(){return {mode:null,access:1,voice:null,encap:null,encap1q:null,allowed:null,allowedAdd:[],native:null,cg:null,cdp:null,shut:true,shutCmd:null,l3:false,ip:null,mask:null,ipv6:null,ipv6Raw:null,eui:false,nat:null,dhcp:false,lldpTx:null,lldpRx:null,helper:null,aclIn:null,ospfPri:null,ospfNet:null,ospf:null,psec:null,snoopTrust:null};}
/* 到達確認：宛先のアドレスが、同じ画面のほかの機器のポート（no shutdown 済み）に入っていれば応答あり。
   ほかの機器が無い画面（覚える・ランダムテスト）では、問題の図のアドレスなら応答あり */
function addrOf(st){var a=[];Object.keys(st.ifs).forEach(function(k){var i=st.ifs[k];if(i.shut)return;if(i.ip)a.push(i.ip);if(i.ipv6)a.push(i.ipv6.replace(/\/\d+$/,""));});return a;}
/* SIM.hosts＝機器タブに無い相手（図だけの Server・PC など）のアドレス。ほかの機器がいる画面でも常に応答あり */
function pingOk(dev,target){
  var others=(typeof pingPeers==="function")?pingPeers(dev):[],t=String(target).toLowerCase();
  var low=function(a){return (a||[]).map(function(x){return String(x).toLowerCase();});};
  var host=low(SIM.hosts).indexOf(t)>=0;
  if(!others.length)return low(SIM.addrs).indexOf(t)>=0||host;
  var up=addrOf(dev.state).length>0;
  return up&&(others.some(function(d){return addrOf(d.state).indexOf(target)>=0;})||host);
}
function pingText(target,ok){
  var r=ok?"!!!!!":".....";
  return "Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to "+target+", timeout is 2 seconds:\n"+r+"\nSuccess rate is "+(ok?"100 percent (5/5)":"0 percent (0/5)");
}
/* 経路確認の返し：問題データの hops（アドレスの配列。宛先ごとに分けるときは {宛先:[…]}） */
function traceText(target){
  var hops=SIM.hops||[];if(!Array.isArray(hops))hops=hops[String(target).toLowerCase()]||hops[target]||[];
  var out="Type escape sequence to abort.\nTracing the route to "+target+"\n";
  hops.forEach(function(h,i){out+="\n  "+(i+1)+" "+h+" 1 msec 1 msec 1 msec";});
  return out;
}
/* 機器を作る。初期設定 pre：{num,name}（VLAN）・{acl,type,entries}（文法に無い行を含む ACL）・文字列（設定モードから打つ行）を混ぜられる。入れたあとプロンプトは > */
function newDevice(name){
  var d={name:name,mode:">",lines:[],typed:[],hist:[],histIdx:0,saved:null,state:{vlans:{},ifs:{},curVlan:null,curIf:null,shownVlan:false,shown:{},shownVlanIf:null,lldp:false,cdp:null,tagNative:false,pinged:{},traced:{},acls:{},curAcl:null,pat:null,natpools:{},natmap:null,ntp:{},clock:null,dhcp:{pools:{},excluded:{}},curPool:null,vty:null,users:{},userInfo:{},rsa:null,routes:[],routes6:[],ospf:null,ospfAsk:false,ospfCleared:false,snoop:{on:false,vlans:[],verify:false,opt82:null},hostname:null,domain:null,sshVer:null,ipRouting:false}};
  d.mode="(config)#";
  ((VALS.pre&&VALS.pre[name])||[]).forEach(function(v){
    if(typeof v==="string"){var p=parseLine(v,d.mode);if(!p.ok)p=parseLine(v,"(config)#");if(p.ok)applyLine(d,p);}
    else if(v.acl!==undefined){/* 初期設定の ACL：行は文字列のまま持つ（文法に無い行もそのまま。show running-config で1段下げて返す） */
      var a=d.state.acls[v.acl]||(d.state.acls[v.acl]={type:v.type||"extended",entries:[]});
      (v.entries||[]).forEach(function(e){if(a.entries.indexOf(e)<0)a.entries.push(e);});}
    else d.state.vlans[v.num]=v.name;
  });
  /* 初期設定で作ったポートは有効（up）。無効のまま始めたいときは pre に `shutdown` と書く */
  Object.keys(d.state.ifs).forEach(function(k){var i=d.state.ifs[k];if(i.shutCmd!==true)i.shut=false;});
  d.mode=">";d.state.curIf=null;d.state.curVlan=null;d.state.curAcl=null;d.state.curPool=null;d.state.ospfAsk=false;
  return d;
}
/* ポートの一覧（正式名の順：Ethernet → GigabitEthernet → Loopback → Port-channel → Vlan、番号順） */
function ifKeysSorted(st){return Object.keys(st.ifs).sort(function(a,b){var A=ifFull(a),B=ifFull(b),ta=ifTypeIdx(A),tb=ifTypeIdx(B);if(ta!==tb)return ta-tb;return A.localeCompare(B,undefined,{numeric:true});});}
function pad(s,n){s=String(s);while(s.length<n)s+=" ";return s;}
function showVlanText(dev){
  var st=dev.state,rows=[[1,"default"]];
  Object.keys(st.vlans).sort(function(a,b){return a-b;}).forEach(function(k){rows.push([k,st.vlans[k]||("VLAN"+("000"+k).slice(-4))]);});
  var out="VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------";
  rows.forEach(function(r){
    var ports=Object.keys(st.ifs).filter(function(i){return /^[eg]\d/.test(i)&&st.ifs[i].mode==="access"&&st.ifs[i].access==r[0];}).map(function(i){return (i.charAt(0)==="g"?"Gi":"Et")+i.slice(1);}).join(", ");
    out+="\n"+(r[0]+"    ").slice(0,5)+(r[1]+"                                 ").slice(0,33)+"active    "+ports;
  });
  return out;
}
function showIpBriefText(dev){
  var st=dev.state,out="Interface                  IP-Address      OK? Method Status                Protocol";
  ifKeysSorted(st).forEach(function(k){var i=st.ifs[k];out+="\n"+pad(ifFull(k),27)+pad(i.ip||"unassigned",16)+"YES "+pad(i.ip?"manual":(i.dhcp?"DHCP":"unset"),7)+pad(i.shut?"administratively down":"up",22)+(i.shut?"down":"up");});
  return out;
}
function showIpv6BriefText(dev){
  var st=dev.state,out="";
  ifKeysSorted(st).forEach(function(k){var i=st.ifs[k];out+=(out?"\n":"")+pad(ifFull(k),23)+(i.shut?"[administratively down/down]":"[up/up]")+"\n    "+(i.ipv6?(i.ipv6Raw||i.ipv6).replace(/\/\d+$/,""):"unassigned");});
  return out||"";
}
function maskLen(m){return m.split(".").reduce(function(n,o){var b=parseInt(o,10);while(b){n+=b&1;b>>=1;}return n;},0);}
function showIpVlanText(dev,num){
  var i=dev.state.ifs["Vlan"+num],name="Vlan"+num;
  if(!i)return name+" is down, line protocol is down";
  var out=name+" is "+(i.shut?"administratively down":"up")+", line protocol is "+(i.shut?"down":"up");
  if(i.ip)out+="\n  Internet address is "+i.ip+"/"+maskLen(i.mask);
  return out;
}
/* show running-config：機器の状態から作る（初期設定と打った設定の行。ポート名は正式名） */
function showRunText(dev){
  var st=dev.state,L=[];
  function push(x){L.push(x);}
  if(st.hostname){push("hostname "+st.hostname);push("!");}
  if(st.ipRouting)push("ip routing");
  if(st.domain)push("ip domain-name "+st.domain);
  if(st.sshVer)push("ip ssh version "+st.sshVer);
  Object.keys(st.users).forEach(function(u){var f=st.userInfo[u]||{priv:null,kind:"password",alg:null};push("username "+u+(f.priv!==null?" privilege "+f.priv:"")+(f.alg?" algorithm-type "+f.alg:"")+" "+f.kind+" "+st.users[u]);});
  Object.keys(st.dhcp.excluded).forEach(function(x){push("ip dhcp excluded-address "+x);});
  Object.keys(st.dhcp.pools).forEach(function(n){push("ip dhcp pool "+n);var o=st.dhcp.pools[n];if(o.net)push(" network "+o.net+" "+o.mask);if(o.router)push(" default-router "+o.router);});
  if(st.snoop.on)push("ip dhcp snooping");if(st.snoop.vlans.length)push("ip dhcp snooping vlan "+st.snoop.vlans.join(","));if(st.snoop.opt82===false)push("no ip dhcp snooping information option");if(st.snoop.verify)push("ip dhcp snooping verify mac-address");
  if(st.lldp)push("lldp run");if(st.cdp===true)push("cdp run");if(st.tagNative)push("vlan dot1q tag native");
  Object.keys(st.vlans).sort(function(a,b){return a-b;}).forEach(function(k){push("vlan "+k);if(st.vlans[k])push(" name "+st.vlans[k]);});
  if(L.length)push("!");
  ifKeysSorted(st).forEach(function(k){var i=st.ifs[k];push("interface "+ifFull(k));
    if(i.l3)push(" no switchport");
    if(i.mode==="access")push(" switchport mode access");if(i.mode==="access"&&i.access!==1)push(" switchport access vlan "+i.access);if(i.voice!==null)push(" switchport voice vlan "+i.voice);
    if(i.encap)push(" switchport trunk encapsulation "+i.encap);if(i.allowed!==null)push(" switchport trunk allowed vlan "+i.allowed);i.allowedAdd.forEach(function(x){push(" switchport trunk allowed vlan add "+x);});if(i.native!==null)push(" switchport trunk native vlan "+i.native);if(i.mode==="trunk")push(" switchport mode trunk");
    if(i.psec){push(" switchport port-security");if(i.psec.max!==null)push(" switchport port-security maximum "+i.psec.max);if(i.psec.violation)push(" switchport port-security violation "+i.psec.violation);if(i.psec.sticky)push(" switchport port-security mac-address sticky");}
    if(i.encap1q!==null)push(" encapsulation dot1Q "+i.encap1q);
    if(i.ip)push(" ip address "+i.ip+" "+i.mask);if(i.dhcp)push(" ip address dhcp");if(i.ipv6)push(" ipv6 address "+(i.ipv6Raw||i.ipv6)+(i.eui?" eui-64":""));
    if(i.helper)push(" ip helper-address "+i.helper);if(i.aclIn)push(" ip access-group "+i.aclIn+" in");if(i.nat)push(" ip nat "+i.nat);
    if(i.ospf)push(" ip ospf "+i.ospf.pid+" area "+i.ospf.area);if(i.ospfPri!==null)push(" ip ospf priority "+i.ospfPri);if(i.ospfNet==="p2p")push(" ip ospf network point-to-point");
    if(i.snoopTrust)push(" ip dhcp snooping trust");if(i.cg)push(" channel-group "+i.cg.num+" mode "+i.cg.mode);
    if(i.cdp===false)push(" no cdp enable");if(i.cdp===true)push(" cdp enable");if(i.lldpTx===true)push(" lldp transmit");if(i.lldpTx===false)push(" no lldp transmit");if(i.lldpRx===true)push(" lldp receive");if(i.lldpRx===false)push(" no lldp receive");
    if(i.shutCmd===true)push(" shutdown");
    push("!");});
  if(st.ospf){push("router ospf "+st.ospf.pid);if(st.ospf.rid)push(" router-id "+st.ospf.rid);st.ospf.networks.forEach(function(n){push(" network "+n.ip+" "+n.wild+" area "+n.area);});if(st.ospf.defInfo)push(" default-information originate");push("!");}
  if(st.pat)push("ip nat inside source list "+st.pat.list+" interface "+ifFull(st.pat.if)+" overload");
  Object.keys(st.natpools).forEach(function(n){var o=st.natpools[n];push("ip nat pool "+n+" "+o.from+" "+o.to+" netmask "+o.mask);});
  if(st.natmap)push("ip nat inside source list "+st.natmap.list+" pool "+st.natmap.pool);
  st.routes.forEach(function(r){push("ip route "+r.dst+" "+r.mask+" "+(r.oif?ifFull(r.oif):r.nh)+(r.ad!==null?" "+r.ad:""));});
  st.routes6.forEach(function(r){push("ipv6 route "+r.dst+" "+r.nh+(r.ad!==null?" "+r.ad:""));});
  Object.keys(st.acls).forEach(function(n){var a=st.acls[n];
    if(a.type==="standard"){push("ip access-list standard "+n);a.entries.forEach(function(e){push(" permit "+e);});}
    else if(a.type==="extended"){push("ip access-list extended "+n);a.entries.forEach(function(e){push(" "+e);});}
    else a.entries.forEach(function(e){push("access-list "+n+" "+e);});});
  if(st.ntp.master!==undefined)push("ntp master"+(st.ntp.master===true?"":" "+st.ntp.master));if(st.ntp.source)push("ntp source "+ifFull(st.ntp.source));if(st.ntp.server)push("ntp server "+st.ntp.server);
  if(st.vty){push("line vty "+st.vty.from+" "+st.vty.to);if(st.vty.login)push(" login "+st.vty.login);if(st.vty.transport)push(" transport input "+st.vty.transport);}
  push("!");push("end");
  var body=L.join("\n");
  return "Building configuration...\n\nCurrent configuration : "+(body.length+40)+" bytes\n!\n"+body;
}
