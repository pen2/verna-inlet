/* Navigation, documents and persistent puzzle state. Positions belong to the scene that models them. */
(() => {
  'use strict';
  const areas=window.VernaAreas;
  const chapters=[
    {en:'VERNA INLET',name:'潮の消えた入り江',intro:'船は泥に腰を下ろしている。舷側には、まだ濡れた海藻が一筋。'},
    {en:'THE BATHHOUSE',name:'旧浴場',intro:'窓枠に残った硝子が鳴った。二つの浴槽を、後から取りつけた太い管がつないでいる。'},
    {en:'THE ASSEMBLY HALL',name:'廃集会所',intro:'椅子は今でも舞台を向いている。天井から垂れた幕に、窓の光が細く走る。'},
    {en:'THE FLOODED QUARTER',name:'駐在所のある通り',intro:'家々の敷居は同じ高さに並んでいる。一軒だけ、玄関の前で水が立ち上がっている。'},
    {en:'THE PUMP WORKS',name:'旧揚水場',intro:'梯子は水中に消えている。煉瓦の壁に、沈殿槽が二つ。どちらも空だ。'},
    {en:'THE ENGINE ROOM',name:'船渠の機械室',intro:'厚い扉にはゴムが張ってある。窓越しに、自分の船が見える。'},
    {en:'THE BOTTLING ROOM',name:'瓶詰室',intro:'瓶に巻いた紙の端だけが、箱の仕切りからのぞいている。'},
    {en:'THE FAN HOUSE',name:'換気室',intro:'壁を抜けてきた太い風道が、天井近くで外に折れている。'},
    {en:'VERNA INLET',name:'潮の戻った入り江',intro:'浜へ下りたときには頭上にあった桟橋を、波が洗っている。あの岩陰も、もう水の下だ。'}
  ];
  const papers={
    stone:{type:'浜での観察',title:'ブラックグラス',mark:'B.G.',text:'打ち上げられた海藻の下に、黒い欠片がいくつも、半ば埋もれている。端をつまんでみた。握りこぶしほどしかないのに、びくともしない。\n\n親指で泥をこすると、油に似た黒い筋が指の腹に残った。薄い欠け口に夕日が透ける。手帳に「ブラックグラス」と書いて、その場に置いた。'},
    lore:{type:'島の郷土誌',title:'網に掛かる石',mark:'W.S.',text:'「ウィドウストーンが網に掛かったら、舟へ上げず、その場で海に返すこと。外れなければ網を切ること。石を陸へ持ち帰った家では、人が目を覚まさなくなるという。」\n\n頁の隅に、石の薄い断面が描かれている。浜の泥に埋まっていた、あの黒い石だ。'},
    tidebook:{type:'集会所の書架・入り江の水先案内',title:'舟を寄せる目印',mark:'1928',text:'「帰港が夕方になると、崖の白樺と船着き場の家が一本に重なって見える。そこから櫂を三つ。家の二階の窓が二枚とも見えたところで、舵を切る。」\n\n頁をめくると、幼い字で舟が描き足してある。舟底が水の上へ半分も出ている。誰かが赤鉛筆で喫水を引き直し、その下に「二人乗ればここまで」と添えている。隅に小さく「エダ」と署名がある。'},
    minutes:{type:'集会所の書架・村会議事録',title:'窓を塞いだ冬',mark:'1946',text:'「十一月十八日。旧浴場の割れ窓について。板で塞ぐ提案は見送り。火を焚く日は、脱衣場まで空気が抜けるようにしておきたい、とラダ氏。」\n\n次の頁には舞台裏の浮き桟橋の修理費がある。演奏会の日だけは、潮が引いても楽器を運べる高さにしたい。費用の足りない分は椅子を直せる者が働いて返す、とある。\n\n最後の議事録には出席者が四人。いつも端に書き込まれていた次回の日取りが、そこだけ空白だった。'},
    news:{type:'集会所の新聞綴り',title:'出港欄に載った名前',mark:'1936 / 1949',text:'一九三六年九月。島を出る若者を見送った記事がある。「ヴェルナ生まれのヴェラ・コサ君は本土の大学で物理学を学ぶ」。集合写真から、彼の顔だけが四角く抜かれている。\n\n戦争を挟んで十三年後。区長が帰港欄の切り抜きを貼った。「乗客一名、ヴェラ・コサ。研究器具三箱」。'},
    letter:{type:'集会所のテレタイプ',title:'船の方へ',mark:'V. KOSA',text:'船から浜へ下りるのが見えました。ひとりで来られたんですね。\n舞台の裏に、楽器を運んだ桟橋があります。弁を回して、水を浮き桟橋の下へ送ってください。向こう岸へ渡れます。\nこの脚では、そこまで迎えに行けません。\n\nヴェラ・コサ'},
    missing:{type:'駐在所の失踪届',title:'帰宅しなかった四人',mark:'1949',table:[['10月2日','エダ・マレク','夕方、網針を置いて外出。その夜から不明。'],['10月9日','イヴォ・ラダ','コサの頼みで揚水場へ。帰宅せず。'],['10月17日','ミラ・ベルク','呼び出す紙片を台所に残し、行方不明。'],['10月26日','ヤン・ホルン','本署への定時連絡、途絶。']],text:'扉の内側にはエダの捜索願がまだ貼られている。最後の欄だけは本土からの照会電報を糊づけしたものだ。ヤン自身がこの帳面をつけていた。'},
    bottles:{type:'資料室の保管棚',title:'四本の瓶',mark:'IV',table:[['10.02','エダ・マレク','洗った跡のある空瓶'],['10.09','イヴォ・ラダ','瓶底に黒い輪'],['10.17','ミラ・ベルク','底から指二本分の黒い液'],['10.26','ヤン・ホルン','封蝋が残っている']],text:'エダの瓶だけ、古い字がうっすら透けている。指で日付をなぞると、「杏ジャム」と読めた。\n\n棚板の裏に鉛筆書きがある。「靴と上着は残る。身体を端まで変えるのに、こんなに手間取るとは思わなかった。　V」'},
    gas:{type:'揚水場の実験日誌',title:'閉め切った日の記録',mark:'V.K.',text:'「運転後、右の人差し指を曲げられなかった。まず指、次に脚。意識ははっきりしていた。」\n\n翌日からはタイプ文字になっている。「黒い液は動かすたびに減る。減ったぶんは刺激臭のあるガスになって出る。密閉した部屋で吸うと麻痺が起きる。今日は風を通して運転した。指に異常なし。」\n\n机の端に、杖を繰り返し立てかけた丸い擦れ跡がある。'},
    cargo:{type:'大学宛の積荷',title:'船に積む木箱',mark:'',text:'擦り切れた荷札を裏返す。隅に鉛筆で「K-17」。七の字の横線まで、うちの船の番号札にそっくりだ。\n\n送り主欄に「ヴェラ・コサ」。故郷の名を削り、論文の表紙と同じ大学名に書き直してある。木箱の中には研究原稿と黒い液の残り。隅に杖を収める革紐までつけてある。\n\n荷札の宛先は本土。船名の欄には私の船の登録番号が、まだ乾かないインクで書かれている。'},
    bench:{type:'瓶詰室の作業机',title:'手袋の下の覚え書き',mark:'V.K.',text:'「途中で目を覚ました。体を起こそうとして私の右手をつかんだ。手袋は裂けた。傷は浅いのに、字がひどく書きづらい。」\n\nその下には新しい紙が一枚。\n「窓のない部屋で私は立てなくなった。あの船の男はまだ、そのことを知らない。予備の瓶を一本、受け台に。」'},
    finalLetter:{type:'機械室のテレタイプ',title:'船を出す前に',mark:'V. KOSA',text:'船を結んだ綱は、今はそのままにしておいてください。\n入り江に水を戻す準備はできています。運転盤の始動器を押してください。それで船はもう一度浮くはずです。\n水が戻りきるまで、そこで待っていてください。\n\nヴェラ・コサ'},
    plan:{type:'換気室の保守図面',title:'排気機の手入れ',mark:'F–3',text:'機械室から延びる風道を、鉛筆の青い線がたどっている。出口はこの部屋の高窓だ。\n\n「床の補助盤で排気機に給電。固定梯子を上がり、高窓の把手を開く。窓が開ききると連動接点が入り、羽根が回る。送水中は補助電源を切らないこと。」\n\n誰かが朱書きで一行足した。「羽根が回り、機械室の吸込口で風を感じること」。'}
  };
  const nodes={};
  areas.forEach((a,i)=>Object.entries(a.views).forEach(([node,[p,t]])=>{nodes[node]=[i,p,t];}));
  // The three rooms at the dock have separate chapter titles but share one 3D scene.
  function sameScene(from,to){
    if(from===to)return true;
    const world=areas[from]?.world;
    return !!world && world===areas[to].world;
  }
  const initial={version:4,node:'deck',seen:{},docs:[],ending:'',tide:0,raftRide:0,power:0,bath:0,latch:0,hallPower:0,bridge:0,street:0,chain:0,drawer:0,pumpA:0,pumpB:0,selector:0,supply:0,lift:0,aux:0,catch:0,fan:0,vent:0,finalLetter:0,finalFill:0,sail:0};
  const fresh=()=>({...initial,seen:{},docs:[]});
  function restore(o){
    if(!o||o.version!==4)return null;
    const node=o.node==='platform'?'vent':o.node;
    if(!Object.hasOwn(nodes,node))return null;
    const s=fresh();
    for(const k of Object.keys(initial))if(k!=='version'&&typeof initial[k]==='number')s[k]=Number(o[k])===1?1:0;
    s.node=node;s.raftRide=Number(node==='landing');s.seen=Object.fromEntries(Object.keys(nodes).filter(n=>o.seen?.[n]).map(n=>[n,true]));
    s.docs=[...new Set((Array.isArray(o.docs)?o.docs:[]).filter(k=>Object.hasOwn(papers,k)))];
    s.ending=['lost','safe'].includes(o.ending)?o.ending:'';if(s.fan){s.catch=1;s.vent=1;}if(!s.aux)s.fan=0;
    return s;
  }
  function migrate(o){
    if(!o||o.version!==3)return null;
    const n=({gate:'stage',shore:'deck',platform:'vent'})[o.node]||o.node;
    if(!Object.hasOwn(nodes,n))return null;
    const zone=nodes[n][0];
    const s=restore({...o,version:4,node:n,tide:+!!(o.rain||zone>0||o.node==='landing'),hallPower:+!!o.hotel,bridge:+!!o.gate,fan:+!!o.vent,aux:+!!(o.aux||o.vent),vent:+!!o.vent,ending:'',finalFill:0,sail:0,finalLetter:+!!o.docs?.includes('finalLetter')});
    if(zone>=5&&o.ending){s.node='engine';s.supply=1;}
    return s;
  }
  const observe=(s,id)=>{if(!s.docs.includes(id))s.docs.push(id);};
  const say=(text,sound='metal')=>({text,sound});
  const verticalRoutes={};
  for(const [upper,lower] of [['deck','shore'],['bath','pit'],['works','middle'],['motor','middle'],['middle','lower'],['gallery','vent']]){
    verticalRoutes[upper+'>'+lower]='descend';verticalRoutes[lower+'>'+upper]='ascend';
  }
  function actions(s){
    if(s.ending)return [];
    const node=s.node,geo=areas[nodes[node][0]].spots[node];
    const make=(id,label,icon,run,travel=false,locked=false)=>{
      const pos=geo[id];if(!pos)throw Error(node+' / '+id+' の位置がありません');
      return {id,label,icon,run,travel,locked,at:typeof pos==='function'?pos(s):pos};
    };
    const go=(id,label,dest,ok=true,why='')=>{
      const returning=id==='back'||/戻る/.test(label)||['up','down'].includes(id);
      const arrow=verticalRoutes[node+'>'+dest]||'walk';
      const action=make(id,label,returning&&arrow==='walk'?'return':arrow,st=>{
        if(!ok)return say(why,'tap');
        st.node=dest;st.seen[dest]=true;st.raftRide=Number(dest==='landing');return {move:true};
      },true,!ok);
      action.returning=returning;
      action.confirmReturn=returning && !sameScene(nodes[node][0],nodes[dest][0]);
      return action;
    };
    const read=(id,label)=>make(id,label,'book',st=>{observe(st,id);return {doc:id,sound:'paper'};});
    const set=(id,label,key,feedback,icon='handle',sound='metal')=>make(id,label,icon,st=>{st[key]=1;return say(feedback,sound);});
    const toggle=(id,label,key,on,off)=>make(id,label,'valve',st=>{st[key]=1-st[key];return say(st[key]?on:off,'water');});
    const back=(name,dest)=>go('back',name,dest);
    switch(node){
      case 'deck':return [go('land','舷側の梯子を下りる','shore')];
      case 'shore':return [go('toRocks','岩陰の浜へ','rocks'),go('liftDock','浜に繫がれた筏に乗る','raft',s.tide,'筏の底が泥にはまっている。向こうの石積みの上までは、櫂を立てても届きそうにない。'),back('自分の船に戻る','deck')];
      case 'rocks':return [make('stone','海藻の下の欠片を調べる','inspect',st=>{const first=!st.tide;observe(st,'stone');st.tide=1;return {doc:'stone',reveal:first,sound:'tap'};}),back('船のそばへ戻る','shore')];
      case 'raft':return [go('untie','係留縄を解く','landing'),back('浜へ戻る','shore')];
      case 'landing':return [go('bathDoor','浴場の搬入口をくぐる','bath'),back('筏に乗って浜へ戻る','shore')];
      case 'bath':return [
        make('starter',s.power?'動いている発電機を調べる':'発電機を始動する','power',st=>{if(st.power)return say('瓶から延びた細い管が、発電機の振動に合わせて震えている。','tap');st.power=1;return say('ベルトが張り、はずみ車が回り始めた。配管の奥で水音がする。','motor');}),
        make('basins','配水レバーの送り先を切り替える','lever',st=>{if(!st.power)return say('レバーを倒しても水の音がしない。発電機はまだ静かだ。','tap');st.bath=1-st.bath;return say(st.bath?'左の槽が空になった。右の槽では、木の足場が水と一緒に上がっていく。':'水が左の槽に戻り、右の足場が下がった。','water');}),
        go('downPit','左の槽の底へ下りる','pit',s.bath,'槽の底まで水が詰まっている。'),go('onGrid','右の浮き足場へ','grating',s.bath,'足場が低く、水面まで下りられない。'),back('入り江の筏へ','landing')];
      case 'pit':return [set('latch',s.latch?'渡し板の支点を調べる':'足元の固定ピンを抜く','latch','抜けたピンが槽の底へ落ち、石に当たって鳴った。渡し板が自重で倒れていく。先端が右の足場に重なる。','handle','gate'),go('rim','槽の縁に戻る','bath')];
      case 'grating':return [go('hotelDoor','渡し板で集会所へ','lobby',s.latch&&s.bath,'短い渡し板が立ったままだ。支点は仕切りの左側、空になった槽に見える。'),go('rim','浴槽の縁へ戻る','bath')];
      case 'reading':return [read('lore','郷土誌を開く'),read('tidebook','入り江の水先案内を読む'),read('minutes','村会の議事録を開く'),back('受付へ戻る','lobby')];
      case 'lobby':return [go('toShelf','閲覧室の本棚へ','reading'),read('news','新聞の切り抜きを読む'),
        make('hallPower',s.hallPower?'通電中の配電盤を調べる':'集会所の電源を入れる','power',st=>{if(st.hallPower)return say('舞台と通信机に電気が来ている。','tap');st.hallPower=1;return say('舞台に橙色の明かりがともった。背後でベルが鳴り、受付のテレタイプが紙を送る。','type');}),
        ...(s.hallPower?[read('letter','打ち出された通信文を読む')]:[]),go('toStage','舞台裏の搬入口へ','stage'),back('浴場へ戻る','grating')];
      case 'stage':return [make('bridge',s.bridge?'浮き桟橋を下げる':'浮き桟橋に水を送る','valve',st=>{if(!st.hallPower)return say('送水機が止まっている。受付の配電盤から線が来ている。','tap');st.bridge=1-st.bridge;return say(st.bridge?'水が板の下に集まり、浮き桟橋が対岸の歩廊と同じ高さになった。':'水が横へほどけて、桟橋が下がった。','water');}),go('lane','浮き桟橋を渡る','canal',s.bridge,'桟橋は足元よりずっと低い。板の脇に送水管がある。'),back('集会所に戻る','lobby')];
      case 'canal':return [toggle('courts','家並みと中庭の間で水を移す','street','駐在所を覆っていた水の塊が崩れ、中庭へ流れ込んだ。玄関は隣家と同じ石段の上にある。','水が通りの一角に盛り上がり、駐在所の窓が再び緑に沈んだ。'),go('officeDoor','駐在所の玄関へ','office',s.street,'左右の家には入れそうだが、この戸口だけ水に包まれている。'),go('ferry','渡し舟を伝って対岸へ','ferry',s.street&&s.chain,'舟は離れたところにある。中庭の水位と、駐在所の舟着き場を確かめよう。'),back('集会所の舞台裏へ','stage')];
      case 'office':return [read('missing','机の失踪届を調べる'),go('toCleat','裏口の舟着き場に出る','cleat'),go('sideDoor','奥の資料室へ','store'),go('up','通りへ戻る','canal')];
      case 'cleat':return [set('chain',s.chain?'舟の係留具を確かめる':'目の前の舟の綱をほどく','chain','真鍮の金具から綱の輪を外した。舟は水の盛り上がりに沿ってすっと横に流れ、渡り桟橋の高さで止まった。','handle','splash'),back('駐在所の中へ','office')];
      case 'store':return [go('toCabinet','暗がりの保管棚へ','cabinet'),back('駐在所の机へ','office')];
      case 'cabinet':return [make('drawer',s.drawer?'棚の扉を閉める':'木の棚を開ける','handle',st=>{st.drawer=1-st.drawer;return say(st.drawer?'重い蝶番が鳴った。奥に、紙の札を巻いた瓶がある。':'扉をそっと押し戻した。','gate');}),...(s.drawer?[read('bottles','棚の奥の瓶を調べる')]:[]),back('資料室の入口へ戻る','store')];
      case 'ferry':return [go('toWorks','揚水場の入口へ','works'),back('通りの石段へ戻る','canal')];
      case 'works':return [go('toMotor','発電機の運転台へ','motor'),go('labDoor','上段の測定室に入る','lab'),go('descend','梯子を下りて踊り場へ','middle',s.pumpA,'梯子は水面の下に続いている。壁際の一番槽はまだ空だ。'),back('住宅街の渡し舟へ','ferry')];
      case 'motor':return [make('runPump',s.selector?'二番槽へ送水する':'一番槽へ送水する','power',st=>{const key=st.selector?'pumpB':'pumpA';if(st[key])return say('送り先の槽はいっぱいだ。配管は下の踊り場に続いている。','tap');st[key]=1;return say(st.selector?'二番槽が満ちた。水の引いた底に、梯子の終わりと鉄の扉が見える。':'弁室の水が一番槽に上り、梯子の途中に踊り場が現れた。','pump');}),go('directDown','梯子を下りて踊り場へ','middle',s.pumpA,'まだ梯子が水没している。'),back('上段の通路に戻る','works')];
      case 'middle':return [make('selector','分岐管の送り先を切り替える','lever',st=>{st.selector=1-st.selector;if(st.selector&&st.pumpA){st.pumpB=1;return say('回り続けていたポンプの音が変わった。二番槽へ水が移り、下の鉄扉が現れた。','pump');}return say('柄を一番槽の側に戻した。','relay');}),go('lower','弁室の底へ下りる','lower',s.pumpB,'まだ水が深い。空いている二番槽へ送り先を替えよう。'),go('up','上段の通路に上る','works')];
      case 'lower':return [make('supply',s.supply?'通路の鉄扉を閉める':'通路の鉄扉を押し開ける','handle',st=>{st.supply=1-st.supply;return say(st.supply?'水の跡がある鉄扉を肩で押した。敷居の向こうへ、乾いた通路が続いている。':'扉が枠に当たり、鈍い音を立てた。','door');}),go('toEngine','通路を抜けて機械室へ','engine',s.supply,'目の前の鉄扉が閉まっている。'),go('up','梯子で踊り場へ上る','middle')];
      case 'lab':return [read('gas','実験机の日誌を読む'),back('上段の通路に戻る','works')];
      case 'engine':return [make('startFinal','運転盤から発電機を始動する','power',()=>({confirm:true})),read('finalLetter','テレタイプの通信文を読む'),go('toBottles','ガラス戸の向こうへ','bottling'),go('toService','脇の鉄扉を開ける','vent'),back('揚水場の本管へ','lower')];
      case 'bottling':return [make('reserve','桟に積まれた黒い石を調べる','inspect',()=>say('棚の下から上まで、藁を挟んで同じ石が積んである。木の桟が重みでたわんでいる。いくつかの薄い縁だけが、窓の光を通した。','tap')),read('cargo','木箱の荷札を調べる'),read('bench','受け台のメモを読む'),back('機械室に戻る','engine')];
      case 'vent':return [make('circuit',s.aux?'補助電源を切る':'補助電源を入れる','power',st=>{st.aux=1-st.aux;st.fan=Number(!!(st.aux&&st.vent));return say(st.fan?'上で羽根が回り出した。鉄扉の隙間で空気が鳴る。':st.aux?'緑の小灯がついた。ケーブルは梯子の先、高窓のモーターまで延びている。':'接点が切れ、緑の小灯が消えた。','relay');}),read('plan','壁の保守図面を読む'),go('ascend','固定梯子を上って高窓へ','gallery'),back('機械室に戻る','engine')];
      case 'gallery':return [make('shutter',s.vent?'高窓の把手を閉じる':'高窓の把手を開く','handle',st=>{st.vent=1-st.vent;st.catch=st.vent;st.fan=Number(!!(st.aux&&st.vent));return say(st.fan?'窓が開ききると、接点が鳴った。回り出した羽根に引かれて、布切れが風道のほうへなびく。':st.vent?'高窓が開いた。羽根は静かなままだ。下の補助盤に消えた表示灯がある。':'把手を戻すと窓が閉まり、風がやんだ。','relay');}),go('down','固定梯子を下りる','vent')];
      case 'mooring':return [go('board','自分の船に乗り込む','aboard')];
      case 'aboard':return [make('sail','手元の綱を解き、船を出す','handle',st=>{st.sail=1;st.ending='safe';return {ending:'safe'};}),back('桟橋に戻る','mooring')];
      default:return [];
    }
  }
  function launch(s){
    if(s.node!=='engine'||s.finalFill||s.ending||!s.supply)return false;
    s.finalFill=1;
    if(s.aux&&s.vent&&s.fan){s.node='mooring';s.seen.mooring=true;}else s.ending='lost';
    return true;
  }
  function objective(s){
    const zone=nodes[s.node][0];
    if(s.node==='raft')return '筏をつなぐ縄を解く';
    if(zone===0)return s.node==='deck'?'舷側の梯子から、浜へ下りる':!s.tide?'干上がった浜を歩いてみる':'筏に乗り、対岸の高い足場へ渡る';
    if(zone===1)return !s.power?'古い浴場に電気を戻す':!s.bath?'二つの浴槽の水を移す':!s.latch?'空になった槽で渡し板の支点を探す':'右の浮き足場から渡し板へ';
    if(zone===2)return !s.hallPower?'集会所の受付を調べる':!s.bridge?'舞台裏から対岸への道を探す':'浮き桟橋を渡って家並みへ';
    if(zone===3)return !s.street?'駐在所を覆う水の行き先を探す':!s.chain?'駐在所の裏の舟着き場を探す':'渡し舟を伝って揚水場へ';
    if(zone===4)return !s.pumpA?'一番槽へ水を移し、梯子を出す':!s.pumpB?'踊り場で送り先を替え、二番槽を満たす':!s.supply?'水の引いた底で通路の鉄扉を開く':'通路を抜けて船渠の機械室へ';
    if(zone===5)return '船を浮かべる方法を確かめる';
    if(zone===6)return '荷札と作業机を調べる';
    if(zone===7)return s.fan?'風道の音を聞きながら機械室へ戻る':'高窓まで延びる風道をたどる';
    return s.node==='mooring'?'桟橋から自分の船に乗る':'綱を解いて、入り江を出る';
  }
  function epilogue(s){
    const read=id=>s.docs.includes(id);
    const entries=[
      ['帰港の翌日', '港務所で、嵐にあってからのことを話した。船が座礁したところまでは、係の男もすらすらと書き取ってくれた。\n「それで、潮が満ちるのを待ったんですね」\nそこで話がつかえた。駐在所の戸口を覆っていた水のことを、机の上で両手を立てて説明してみた。隣の家の石段は乾いていたのだ。話すうちに、自分でも、ずいぶん妙な話をしていると思った。'],
      ['六日目', '今朝、船底を洗うのに、岸壁から海水をひと桶くみ上げた。途中で一度、縄を持ち替えた。\nあの島では、レバーひとつで水が上がり、下がった。あれだけの水を、いったい何が支えていたのだろう。浜でつまんだ黒い石は、拳ほどの大きさで、びくともしなかった。あの石の重みと、水が坂の途中でぴたりと止まっていたことが、どうも私にはひと続きのことに思える。'],
      ['十日目', '漁をしていた頃、潮待ちで一晩を棒に振るたび、好きなときに港の水を深くできたらと思ったものだ。ヴェラ・コサも、あの入り江で育った。物理を学んで島に帰ってきたとき、彼はあの石で何をしようとしていたのだろう。'+
        (read('minutes')?'\n村会の議事録に、干潮でも楽器を運べるようにしたいとあった。舞台裏の桟橋を初めて浮かせた日には、きっと誰かが喜んだだろう。':'')],
      ['二週間ほどして', '夜中に窓が鳴って、機械室の吸い込み口で紙が震えていたのを思い出した。最後に、換気をしてから発電機を動かした。順序が逆なら、私はガスにやられて、指一本動かせなくなっていただろう。\n'+
        (read('finalLetter')?'「水が戻りきるまで、そこで待っていてください。」\n':'')+
        'あの男には私の船が要った。'+(read('cargo')?'本土へ送る木箱には、もう私の船の番号が書き込んであった。':'')+'島の秘密を知った私は、彼にとって邪魔者だったに違いない。']
    ];
    const bottle=read('bottles')
      ? 'ふと、エダ・マレクの瓶に、古い字で「杏ジャム」とあったのを思い出した。'+
        (read('missing')?'あのとき、四本の瓶の札を失踪届と照らし合わせた。四人とも、名前と日付がぴたりと合った。':'')
      : '浴場の発電機が回りだしたとき、瓶から延びた細い管が震えていた。今頃になって、あの瓶の中身が気にかかる。';
    entries.push(['ひと月後',bottle+'\nあの島で暮らしていた人たちは、本当に、瓶の中の黒い液に変えられてしまったのだろうか。\n'+
      (read('tidebook')&&read('bottles')
        ? '手帳にエダの名を書き写していて、集会所で見た、子供の描いた舟を思い出した。舟腹を横切る赤鉛筆の線。その下の「二人乗ればここまで」という字。\nあの子に舟の沈み具合を教えたのは、誰だったのだろう。'
        : 'あの日、船が浮いたとき、私はただ、これで帰れると思った。\nあのとき、瓶の中の液がどれだけ減ったのか。今になって、そんなことばかり考えている。')]);
    return entries;
  }
  window.InletScenes=areas.map(a=>a.build);
  window.InletStory={chapters,papers,nodes,fresh,restore,migrate,actions,launch,objective,sameScene,epilogue};
})();

