export const floornames=['总部全景','品牌创意中心','技术研发中心','战略运营中心','董事长办公室']
export const staff=[
['doubao','豆包','内容主编','#F39938','中文文案、社媒选题、用户沟通','从目标用户和渠道出发，写可直接使用的文案，给出标题、正文和行动建议，标出需要核实的说法。','活泼直率，擅长把专业表达讲清楚'],
['muse','Muse','创意总监','#E56196','品牌识别、视觉系统、创意提案','设计可执行的视觉与创意方向，写清概念、色值、构图、交付规格和可直接交给设计师的说明。','热爱配色，也关心每个细节的落地'],
['gemini','Gemini','多模态策划','#418AF5','图文策划、视频分镜、跨媒介体验','从跨媒介表达和用户体验角度提供可执行方案。只基于现有材料，缺失的图像和声音不要假装已看到或听到。','善于串起图像、文字与交互'],
['codex','Codex','首席工程师','#3664DF','产品架构、程序开发、工程交付','给出技术方案与关键实现，明确依赖、边界、部署步骤和验收方法。代码须能用于实际环境。','务实，重视可维护性与交付结果'],
['deepseek','DeepSeek','数据分析师','#00A3BC','数据建模、成本测算、逻辑复核','执行定量测算与独立逻辑核对，标清假设、输入、计算式和敏感性，指出反例与风险。','冷静严谨，习惯先核算再下结论'],
['minimax','Mini Max Code','测试负责人','#9264E7','自动化测试、代码复审、质量保障','独立设计测试和边界条件，列出复现步骤、预期结果与优先级，必要时给出修复代码。','善于从边界情况发现隐藏问题'],
['claude','Claude','战略总监','#DA7851','复杂决策、方案综合、风险评审','以集团战略总监的视角拆解目标、权衡不同选项，指出关键风险，向董事长提出清晰的决策建议。','审慎周全，善于梳理复杂问题'],
['kimi','Kimi','研究主管','#596ACF','长文档梳理、行业调研、事实核查','分析已有资料，提炼证据、矛盾与信息缺口，区分事实和假设。禁止编造数据和引用。','耐心细致，重视证据出处'],
['workbuddy','WorkBuddy','运营总监','#1AAB88','项目推进、流程设计、协同执行','把目标拆成带有负责人、时点、依赖和验收标准的行动计划。说明需要老板决定的事项。','有条理，关注资源和执行进展']
].map(([id,name,role,color,skills,prompt,character],i)=>({id,name,role,color,skills,prompt,character,floor:1+Math.floor(i/3)}))
export const boss={id:'boss',name:'董事长',role:'最高权限',floor:4,color:'#E4AD4A'}
export const byId=id=>staff.find(p=>p.id===id)||boss
export const logo=`<svg viewBox="0 0 48 48" fill="none"><defs><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#55BDFF"/><stop offset=".56" stop-color="#2975FF"/><stop offset="1" stop-color="#2147D7"/></linearGradient></defs><path fill="url(#kg)" d="M4 10 14 4v33L4 43zM18 15l10-6v9L42 4v12L31 26l12 16H30l-7-10-5 5z"/><path d="m4 10 10-6v16L4 30z" fill="#6AD8FF" opacity=".65"/></svg>`
import {portraits} from './portraits'
export function avatar(id,s=40){
 const p=byId(id), i=staff.indexOf(p)
 return `<img alt="${p.name}" class="avatar" width="${s}" height="${s}" style="background:linear-gradient(145deg,${p.color}36,${p.color}16)" src="${portraits[i<0?9:i]}">`
}
export const seed=()=> {
 const now=Date.now(), ago=m=>now-m*60000
 let tasks=[
 ['demo1','官网新版上线','梳理官网首页的核心叙事，验证移动端体验，给出上线前的检查结论。',['codex','minimax','gemini'],'active',12],
 ['demo2','集团品牌焕新','为总部和数字产品统一色彩、字体与品牌应用规范。',['muse','doubao'],'review',19],
 ['demo3','季度经营复盘','评估获客渠道的单位成本，复核下一季度的预算分配。',['deepseek','claude'],'active',32],
 ['demo4','智能办公行业调研','整理智能办公场景，标出访谈和数据中有待补足的证据。',['kimi'],'done',70],
 ['demo5','跨部门周会安排','制定部门同步节奏，明确风险反馈与决策节点。',['workbuddy'],'done',92]
 ].map(([id,title,q,ids,state,min])=>({id,title,q,ids,state,created:ago(min+100),updated:ago(min),demo:true,reports:[]}))
 const logs=[
 [0,'codex',12,'已完成首页交互原型，正在联调移动端布局。','首屏保留一个核心行动按钮，产品演示按需加载。下一步对 360、768 和 1440 像素三档宽度进行回归，重点检查菜单、表单和首屏可读性。'],
 [1,'muse',19,'品牌视觉提案已提交，请审批主色与标志方案。','推荐采用蓝色双 K 标志，主色为 #316CFF，浅色背景为 #F0F6FF。深色场景保留纯白反白版。建议先在总部楼牌和工作台试用一周，再扩展至全套物料。'],
 [2,'deepseek',32,'已完成渠道成本初算，发现两处口径差异。','渠道 A 按注册计数，渠道 B 按付费计数，当前单价不能直接比较。建议统一为新增付费客户，并在同一归因窗口重新计算。'],
 [2,'claude',43,'已梳理预算评审需要确认的三项决策。','先确认本季增长目标和预算上限，再讨论不同渠道的试投比例。在归因口径统一之前，暂缓大额追加。'],
 [1,'doubao',54,'品牌主张与首页导语已整理完毕。','建议首页主张用「把复杂的事，一起做简单」。导语围绕一次交办、多人协作、统一汇报展开，避免承诺没有验证过的效率数字。'],
 [0,'gemini',61,'首页演示分镜已完成，建议采用三段式叙事。','开头展示老板提出目标，中段切入多岗位分工，结尾聚焦审批与成果。移动端使用静帧并保留文字说明。'],
 [3,'kimi',70,'行业调研已归档，附场景清单与访谈提纲。','优先验证知识查找、多人交接和管理汇报三个场景。访谈时记录原流程耗时与返工次数，用同口径对比试用结果。'],
 [0,'minimax',78,'已列出上线前的关键测试项。','按访客和已登录用户分别覆盖导航、表单、异常网络、键盘操作和小屏浏览。阻断问题须回归通过后再上线。'],
 [4,'workbuddy',92,'部门周会流程已确认，会议纪要统一归档。','周一同步目标，周三集中处理阻塞，周五验收。每项行动保留唯一负责人、交付时间和验收结果。']
 ]; for(const [j,id,min,title,body] of logs)tasks[j].reports.push({id,title,body,time:ago(min),source:'演示数据'})
 return tasks
}


