const $=q=>document.querySelector(q),view=$('#view'),modal=$('dialog')
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const labels=['单段制作','批量制作','审美实验','视觉风格','配色库','案例与组件','运镜与转场','音效试听','审美反馈','项目记录']
const icons=['M5 3h14v18H5z M10 8l5 4-5 4z','M3 3h14v14H3z M7 21h14V7','M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8','M3 17L12 3l9 14z M3 21h18','M12 2a10 10 0 1 0 0 20c6 0-2-7 5-7s6-13-5-13M7 9h1m3-3h1m3 3h1','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 17C13 17 11 7 21 7M16 3l5 4-5 4M3 7h4m10 10h4','M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4','M3 4h18v13H9l-6 4z M7 9h10m-10 4h6','M4 4v6h6M4 10a9 9 0 1 1 2 8M12 7v6l4 2']
const modes={quick:'快速制作',premium:'精品制作',experiment:'审美实验'}
const status={pending:'待评价',approved:'满意',mixed:'一般',disliked:'不喜欢','improved-unapproved':'进步但未认可'}
const styles=['极简视觉艺术','程序化艺术','混合媒介','高级动态排版','电影级数字艺术','工程可视化','微缩游戏世界','产品动态展示']
const desc=['单焦点与留白，沿同一条基线阅读','让粒子方向和密度解释关系','实拍与图形匹配透视、光源与遮挡','以字腔、基线和重音组织视线','用轮廓光、雾和焦深分离空间','把量纲和结构关系放回画面','用固定尺度和跟随镜头串起操作','一个主角，一次动作，一个结果']
let db,page=2,current=0,filters={},limit=18,focusCase='',timer
const draft={style:styles[0],mode:'quick',palette:['#132429','#F4F1E9','#EAA775'],text:'',seconds:6,alpha:false,material:'哑光墨色',brief:'',refs:[]}
function toast(t){const o=$('output');(modal.open?modal:document.body).append(o);o.textContent=t;o.hidden=false;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,4200)}
async function api(url,d){
 const r=await fetch(url,d===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})
 const j=await r.json();if(!r.ok)throw Error(j.error);return j
}
window.onunhandledrejection=e=>toast(e.reason.message)
const options=(obj,v)=>Object.entries(obj).map(([key,text])=>'<option value="'+esc(key)+'" '+(key===v?'selected':'')+'>'+esc(text)+'</option>').join('')
const list=a=>Object.fromEntries(a.map(t=>[t,t]))
const bars=(a,c='bars')=>'<div class="'+c+'">'+a.filter(x=>/^#[0-9a-f]{6}$/i.test(x)).map(x=>'<i style="background:'+x+'" title="'+x+'"></i>').join('')+'</div>'
function head(name,sub){return '<h1>'+esc(name)+'</h1><p>'+esc(sub)+'</p>'}
function show(html){$('article').innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.onclose=()=>{$('article').innerHTML=''}
$('#close').onclick=()=>modal.close()
$('nav').innerHTML=labels.map((t,i)=>(['制作','','','素材与灵感','','','','','工作记录',''][i]?'<small>'+['制作','','','素材与灵感','','','','','工作记录',''][i]+'</small>':'')+'<button data-page="'+i+'"><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+t+'</button>').join('')
async function refresh(){db=await api('/data');for(const r of db.rows)r.rating=status[db.feedback.find(x=>x.case===r.id)?.status||'pending']}
function go(i){
 page=+i;if(page<2)draft.batch=page===1;modal.close();window.scrollTo(0,0)
 document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('active',j===page))
 $('#crumb').textContent='工作台　/　'+labels[page]
 if(page<2)form()
 if(page===2)lab()
 if(page===3)view.innerHTML=head('视觉风格','选择一种视觉语言，带入当前制作草稿。')+'<div class="grid">'+styles.map((s,i)=>'<button class="item" data-style="'+i+'">'+bars(Object.values(db.palettes)[i]||draft.palette,'swatches')+'<h3>'+s+'</h3><p>'+desc[i]+'</p></button>').join('')+'</div>'
 if(page===4)view.innerHTML=head('配色库','选中色板后可调整底色、文字和强调色。')+'<div class="grid">'+Object.values(db.palettes).map((v,i)=>'<button class="item" data-palette="'+i+'">'+bars(v,'swatches')+'<b>'+v.join(' · ')+'</b></button>').join('')+'</div>'
 if(page>=5&&page<=7)library()
 if(page===8)feedback()
 if(page===9)projects()
}
function lab(){
 const last=db.feedback.filter(x=>x.note.startsWith("已选择此方向")&&x.case.startsWith(db.experiment?.name+" · ")).sort((a,b)=>b.time.localeCompare(a.time))[0]
 const e=db.experiment
 if(!e){view.innerHTML=head('审美实验','新建实验任务，记录需要对比的设计变量。')+'<button id="newexp">创建实验</button>';return}
 view.innerHTML='<div class="spread"><div>'+head(e.name+' 开场研究','按最新评价判断方向。选择只作记录，不批准制作或复用。')+'</div><span class="tag">方向记录　·　'+esc(last?.case||'待选择')+'</span></div><div class="grid">'+e.directions.map((d,i)=>'<button class="direction" data-dir="'+i+'"><canvas aria-label="'+esc(d.title)+'"></canvas><div class="row"><span class="letter">'+String.fromCharCode(i+65)+'</span><h2>'+esc(d.title)+'</h2><small>'+esc(d.style)+'</small></div>'+bars(d.palette)+'</button>').join('')+'</div><div id="detail"></div><details><summary>查看口播原文与来源</summary><pre>'+esc(e.text)+'</pre><small>'+esc(e.source)+'</small></details>'
 document.querySelectorAll('canvas').forEach(plate)
 detail(current)
}
function detail(i){
 current=+i;const d=db.experiment.directions[current]
 document.querySelectorAll('.direction').forEach((b,j)=>b.classList.toggle('chosen',current===j))
 const feedback=db.feedback.find(x=>x.case===db.experiment.name+' · '+d.title)
 $('#detail').innerHTML='<div class="detail"><div><h3>画面与叙事</h3><p>'+esc(d.action)+'</p><p>'+esc(d.material)+'</p></div><div><h3>镜头与声音</h3><p>'+esc(d.camera+d.sound)+(feedback?' · '+esc(feedback.note):'')+'</p><div class="row"><button id="choose" class="hot" '+(feedback?.reuse==='stop-current'?'disabled>已停用 · ':'>选择')+esc(d.title)+'</button><button id="comment">记录意见</button></div></div></div>'
}
function form(){
 view.innerHTML=head(labels[page],page?'以空行分段。每段生成一个独立 Composition 与输出文件。':'填写口播，导出可在 Codex 继续执行的任务文件。')+
 '<form id="create" class="form"><div><div class="row">'+Object.entries(modes).map(([k,t])=>'<button type="button" data-mode="'+k+'" class="'+(draft.mode===k?'active':'')+'">'+t+'</button>').join('')+'</div><div class="stack"><label>口播原文<textarea name="text" rows="9" required placeholder="'+(page?'第一段口播&#10;&#10;第二段口播':'输入口播原文…')+'">'+esc(draft.text)+'</textarea></label><label>视觉与运镜说明<textarea name="brief" placeholder="先写隐喻、重心、尺度、色彩比例、层次和运动叙事。">'+esc(draft.brief)+'</textarea></label><div id="refs">'+draft.refs.map((id,i)=>'<button type="button" data-remove="'+i+'">'+esc(id)+' ×</button>').join('')+'</div></div></div><div class="panel"><h3>输出设置</h3><div class="stack"><label>视觉风格<select name="style">'+options(list(styles),draft.style)+'</select></label><label>材质<input required name="material" value="'+esc(draft.material)+'"></label><div class="row">'+['底色','文字','强调'].map((t,i)=>'<label>'+t+'<input style="padding:2px;width:62px;height:34px" type="color" name="c'+i+'" value="'+draft.palette[i]+'"></label>').join('')+'</div><label>每段秒数<input name="seconds" type="number" value="'+draft.seconds+'" min="1" max="3600" step=".1" required></label><label class="row"><input name="alpha" type="checkbox" '+(draft.alpha?'checked':'')+'>透明 MOV</label><p>1920 × 1080　·　30 fps　·　内部使用</p><p>口播仅供理解和估时。无配音、配乐或底部字幕。动画只用必要同步音效，录屏保留原声。</p><p>'+(draft.mode==='quick'?'生成正式制作任务，提交后可预览并锁定。':'仅创建概念计划，确认后再进入制作。')+'</p><button class="hot">生成任务与提示词</button></div></div></form>'
 const f=$('#create')
 f.oninput=()=>{for(const k of ['text','style','material','brief','seconds'])draft[k]=f.elements[k].value;draft.alpha=f.elements.alpha.checked;draft.palette=[0,1,2].map(i=>f.elements['c'+i].value)}
 f.onsubmit=async e=>{e.preventDefault();f.oninput();await result(await api('/create',{...draft,batch:page===1}))}
}
async function result(r){
 await refresh()
 const q=r.plan
 show('<h2>'+(q.seal?'已锁定计划':'任务已保存')+'</h2><p>'+esc(modes[q.mode])+' · '+q.compositions.length+' 段 · '+q.stage+'</p><pre>'+esc(r.dir)+'</pre><div class="row"><button id="export" class="hot">导出 JSON</button><button id="copy">复制提示词</button><button id="prompt">下载提示词</button>'+(!q.seal?'<button id="seal">确认并锁定计划</button>':'')+'</div><h3 style="margin-top:22px">Codex 提示词</h3><pre>'+esc(r.prompt)+'</pre><details open><summary>完整计划</summary><pre>'+esc(JSON.stringify(q,null,2))+'</pre></details>')
 const download=(text,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 $('#export').onclick=()=>download(JSON.stringify(q,null,2),'production-plan.json')
 $('#prompt').onclick=()=>download(r.prompt,'codex.txt')
 $('#copy').onclick=async()=>{await navigator.clipboard.writeText(r.prompt);toast('提示词已复制')}
 if($('#seal'))$('#seal').onclick=async()=>result(await api('/seal',{key:r.key}))
 if(page===9)projects()
}
$('#import').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)await result(await api('/import',JSON.parse((await f.text()).replace(/^\uFEFF/,''))))}
function projects(){
 view.innerHTML=head('项目记录','按时间查看任务。还原时保持原计划和提示词。')+db.projects.map(x=>'<div class="result spread"><div><strong>'+esc(x.title)+'</strong><p>'+new Date(Number(x.key.slice(0,13))).toLocaleString()+' · '+modes[x.mode]+' · '+x.count+' 段</p></div><button data-project="'+x.key+'">还原任务</button></div>').join('')+(db.projects.length?'':'<p>暂无记录。提交或导入计划后将在此显示。</p>')
}
let subset=[]
const src=(r,k='media')=>'/'+k+'?id='+encodeURIComponent(r.id)
function library(){
 subset=db.rows.filter(r=>page===7?r.origin==='SFX':page===6?['运镜','转场'].includes(r.ability):r.origin!=='SFX')
 const kinds={origin:'来源',style:'风格',ability:'能力',scene:'场景',rights:'授权',rating:'评价',preview:'预览'}
 view.innerHTML=head(labels[page],!db.rows.length?'未配置可选资源库，仍可创建和校验任务。':page===7?'按类别试听音效，核对逐文件来源和许可。':'点击查看原版预览、实现路径与复用条件。分类为自动建议。')+
 '<div class="filters"><input placeholder="检索名称或关键词" id="query">'+Object.entries(kinds).map(([k,t])=>'<select aria-label="'+t+'" name="'+k+'"><option value="">全部'+t+'</option>'+options(list([...new Set(subset.map(r=>r[k]).filter(Boolean))]))+'</select>').join('')+'<button id="clear">重置</button></div><p id="count"></p><div id="items" class="grid"></div><div class="row" style="margin-top:20px"><button id="more">查看更多</button></div>'
 filters={};limit=18
 $('.filters').oninput=()=>{limit=18;draw()}
 $('#clear').onclick=()=>library()
 $('#more').onclick=()=>{limit+=18;draw()}
 draw()
}
function draw(){
 document.querySelectorAll('.filters select').forEach(el=>filters[el.name]=el.value)
 const q=$('#query').value.toLowerCase()
 const items=subset.filter(r=>Object.keys(filters).every(k=>!filters[k]||r[k]===filters[k])&&[r.name,r.id,...r.tags].join(' ').toLowerCase().includes(q))
 $('#count').textContent=items.length+' 项结果'
 $('#more').hidden=items.length<=limit
 $('#items').innerHTML=items.slice(0,limit).map(r=>{
 const thumb=r.poster?'<img loading="lazy" src="'+src(r,'poster')+'" alt="">':r.media?'<video muted preload="metadata" src="'+src(r)+'#t=0.25"></video>':'<span class="preview">仅外部链接</span>'
 return '<div class="item">'+(page===7?'<audio controls preload="none" style="width:100%" src="'+src(r)+'"></audio>':thumb)+'<p>'+esc(r.origin+'　·　'+r.preview+'　·　'+r.rights)+'</p><b>'+esc(r.name)+'</b><div class="spread" style="margin-top:10px"><small>'+esc(r.ability)+'</small><button data-open="'+esc(r.id)+'">查看详情</button></div></div>'
 }).join('')
 document.querySelectorAll('.item').forEach(el=>el.onclick=e=>{if(!e.target.closest('button,audio'))el.querySelector('button').click()})
}
function inspect(id){
 const r=db.rows.find(x=>x.id===id)
 focusCase=id
 show('<h2>'+esc(r.name)+'</h2><p>'+esc([r.origin,r.style,r.ability,r.scene,r.rating].join(' · '))+'</p>'+
 (r.media?(page===7?'<audio':'<video')+' controls preload="metadata" src="'+src(r)+'">'+(page===7?'</audio>':'</video>'):r.poster?'<img src="'+src(r,'poster')+'" alt="静态海报">':'<p>本地无预览</p>')+
 '<h3>'+esc(r.rights)+'</h3><p>'+esc(r.license)+'</p><p>'+esc(r.reuse)+'</p><pre>'+esc(r.code.join('\n')||'无本地案例源码')+'</pre><div class="row">'+(page!==7&&r.paths.length?'<button id="use" class="hot">加入制作参考</button>':'')+'<button id="rate">记录评价</button>'+(/^https:\/\//.test(r.original)?'<a rel="noreferrer" target="_blank" href="'+esc(r.original)+'">原始来源 ↗</a>':'')+'</div>')
}
function feedback(){
 const exp=db.experiment&&focusCase.startsWith(db.experiment.name+' · ')
 view.innerHTML=head('审美反馈','按案例和版本追加原话，保留来源。技术通过不会自动标记满意。')+'<form class="panel stack" id="record"><div class="row"><input name="subject" placeholder="案例与版本" value="'+esc(focusCase)+'" required><select name="rating">'+options(Object.fromEntries(Object.entries(status).filter(([k])=>!exp||k!=='approved')))+'</select></div><textarea required name="note" placeholder="哪些设计有效，哪些需要调整？"></textarea><button class="hot">保存反馈</button></form>'+db.feedback.slice().reverse().map(r=>'<div class="result"><div class="spread"><strong>'+esc(r.case)+'</strong><span class="tag">'+esc(status[r.status])+'</span></div><p>'+esc(r.note)+'</p><small>'+esc(r.source)+'　'+esc(r.time||'')+'</small></div>').join('')
 $('#record').onsubmit=async e=>{e.preventDefault();const f=e.target.elements;await api('/feedback',{case:f.subject.value.trim(),status:f.rating.value,note:f.note.value});await refresh();focusCase='';feedback();toast('已追加评价')}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.page!==undefined){focusCase='';go(d.page)}
 if(d.dir!==undefined)detail(d.dir)
 if(d.mode){draft.mode=d.mode;form()}
 if(d.style!==undefined){draft.style=styles[d.style];go(draft.batch?1:0)}
 if(d.palette!==undefined){const colors=[...Object.values(db.palettes)[d.palette]];const lum=x=>[1,3,5].reduce((a,i,j)=>a+parseInt(x.slice(i,i+2),16)*[.21,.72,.07][j],0);const bg=colors.shift();colors.sort((a,b)=>Math.abs(lum(b)-lum(bg))-Math.abs(lum(a)-lum(bg)));draft.palette=[bg,colors.shift(),colors[0]];go(draft.batch?1:0)}
 if(d.open)inspect(d.open)
 if(d.project)await result(await api('/project?id='+d.project))
 if(d.remove!==undefined){draft.refs.splice(+d.remove,1);form()}
 if(b.id==='use'){if(!draft.refs.includes(focusCase))draft.refs.push(focusCase);go(draft.batch?1:0)}
 if(b.id==='rate')go(8)
 if(b.id==='comment'){focusCase=db.experiment.name+' · '+db.experiment.directions[current].title;go(8)}
 if(b.id==='newexp'){draft.mode='experiment';go(0)}
 if(b.id==='choose'){
  const dir=db.experiment.directions[current]
  show('<h2>'+esc(dir.title)+'</h2><p>确认后只记录你的方向选择，保留已有评价。不会自动渲染或批准成片。</p><pre>'+esc(db.experiment.text)+'</pre><button id="confirmDir" class="hot">确认选择此方向</button>')
 }
 if(b.id==='confirmDir'){
  const dir=db.experiment.directions[current]
  await api('/feedback',{case:db.experiment.name+' · '+dir.title,status:'pending',note:'已选择此方向，下一步仅制作 3–5 秒样片。'})
  await refresh();modal.close();go(8)
 }
})
refresh().then(()=>go(db.experiment?2:0))
