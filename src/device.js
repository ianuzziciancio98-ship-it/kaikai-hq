// On-device Qwen via a disposable browser worker. The model is selected explicitly.
function runQwen(){
  let tokenizer, model
  const send = status => self.postMessage({ status })
  async function load(){
    send('正在加载本机推理组件…')
    const { AutoTokenizer, AutoModelForCausalLM, env } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
    env.allowLocalModels = false
    env.useBrowserCache = !!self.caches
    env.backends.onnx.wasm.numThreads = 1
    const id = 'onnx-community/Qwen2.5-0.5B-Instruct'
    const revision = '22942cb7d7ba4cc81bb4673549ca4d4614469b5e'
    let percent = -1
    function progress_callback(event){
      if (!event.file?.endsWith('.onnx')) return
      if (event.status === 'download') send('正在读取千问模型，首次约 550 MB…')
      if (event.status === 'progress'){
        const n = Math.min(100, Math.floor(event.loaded / (event.total || 512096557) * 100))
        if (n > percent){ percent = n; send('正在加载千问模型 · ' + n + '%') }
      }
      if (event.status === 'done') send('正在初始化本机模型…')
    }
    tokenizer = await AutoTokenizer.from_pretrained(id,{revision})
    model = await AutoModelForCausalLM.from_pretrained(id,{revision,device:'wasm',dtype:'q8',progress_callback})
  }
  self.onmessage = async e => {
    let reason = '本机模型加载失败。请检查 Hugging Face、jsDelivr 连通性和设备可用内存，或手动选择其他方式。'
    try {
      if (!model) await load()
      reason = '本机推理失败，请在内存充足的桌面浏览器重试，或手动选择其他方式。'
      const messages = [{role:'system',content:'You are Qwen, created by Alibaba Cloud. You are a helpful assistant. 请以'+e.data.role+'的视角，直接用简体中文给出答案。'},{role:'user',content:e.data.prompt}]
      const input = tokenizer.apply_chat_template(messages,{tokenize:false,add_generation_prompt:true})
      const tensors = tokenizer(input,{add_special_tokens:false})
      const length = tensors.input_ids.dims.at(-1)
      if (length > 2048) {
        self.postMessage({error:'本机模型收到 ' + length + ' 个词元，超过本页上限 2048。请缩短问题或新建任务。'})
        return
      }
      send('千问正在这台设备上生成答复…')
      const output = await model.generate({...tensors,max_new_tokens:384,do_sample:false})
      const tokens = output.tolist()[0].slice(length)
      const text = tokenizer.decode(tokens,{skip_special_tokens:true}).trim()
      if(!text) { self.postMessage({error:'本机模型未生成有效答复，请修改问题后重试。'});return }
      const partial = tokens.length===384 && ![151643,151645].includes(Number(tokens.at(-1)))
      self.postMessage({text:text + (partial ? '\n\n【已达到本机输出上限，答复可能不完整。】' : '')})
    } catch {
      self.postMessage({error:reason,reset:true})
    }
  }
}
let instance = null, busy = false, idle
function release(){
  instance?.terminate()
  instance = null
  clearTimeout(idle)
}
function createWorker(){
  const src = URL.createObjectURL(new Blob(['('+runQwen.toString()+')()'],{type:'text/javascript'}))
  try { return new Worker(src,{type:'module'}) } finally { URL.revokeObjectURL(src) }
}
export async function askDevice(prompt, signal, onProgress, role='助理'){
  if (busy) throw Error('本机模型正忙，请在当前答复结束后再试。')
  if (signal?.aborted) throw new DOMException('已停止','AbortError')
  if (!globalThis.isSecureContext || !globalThis.Worker || !globalThis.WebAssembly) throw Error('需要支持 WebAssembly 的新版浏览器和 HTTPS 页面。')
  clearTimeout(idle)
  try { instance ||= createWorker() } catch { throw Error('浏览器无法启动本机推理，请检查安全设置。') }
  busy = true
  return new Promise((resolve,reject)=>{
    const onAbort = () => finish(new DOMException('已停止','AbortError'),null,true)
    const timer = setTimeout(()=>finish(Error('本机模型加载或生成超时，请检查网络和设备。'),null,true),900000)
    function finish(error,result,reset){
      if(!busy)return
      busy = false
      clearTimeout(timer)
      signal?.removeEventListener('abort',onAbort)
      instance.onmessage = instance.onerror = instance.onmessageerror = null
      if(reset)release()
      else idle=setTimeout(release,120000)
      if(error)reject(error)
      else resolve(result)
    }
    signal?.addEventListener('abort',onAbort,{once:true})
    instance.onmessage = ({data})=>{
      if (data.status) onProgress?.(data.status)
      else finish(data.error ? Error(data.error) : null, data.text, data.reset)
    }
    instance.onerror = instance.onmessageerror = () => finish(Error('本机推理进程中断，请检查内存和浏览器兼容性。'),null,true)
    instance.postMessage({prompt,role})
  })
}

