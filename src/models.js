import {shortName} from './cloud.js'

// The displayed name is derived from the exact route, including after company.json edits.
const labels=new Map([
 ['openai:openai/gpt-6.3-astra','GPT-6.3 Astra'],
 ['anthropic:anthropic/claude-opus-5-6','Claude Opus 5.6'],
 ['anthropic:anthropic/claude-fable-5-2','Claude Fable 5.2'],
 ['google:google/gemini-4-carbon','Gemini 4 Carbon'],
 ['openrouter:meta/muse-wonder','Muse Wonder'],
 ['openrouter:deepseek/deepseek-v4.1-flash-1214','DeepSeek V4.1 Flash 1214'],
 ['openrouter:bytedance-seed/seed-2-1-turbo','Seed 2.1 Turbo'],
 ['minimax:minimax/minimax-m4','MiniMax M4'],
 ['moonshotai:moonshotai/kimi-k3.1-pro','Kimi K3.1 Pro'],
 ['openrouter:moonshotai/kimi-k3.2-flash','Kimi K3.2 Flash'],
 ['alibaba:qwen/qwen4-max','Qwen4-Max']
])
export const displayName=model=>labels.get(model)||shortName(model)
export const alternatives={
 kimi:['moonshotai:moonshotai/kimi-k3.1-pro','openrouter:moonshotai/kimi-k3.2-flash'],
 claude:['anthropic:anthropic/claude-opus-5-6','anthropic:anthropic/claude-fable-5-2']
}
