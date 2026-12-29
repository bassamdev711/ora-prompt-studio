export type Locale = 'ar' | 'en';
export type Category = 'commercial' | 'cinematic' | 'character' | 'decor';
export type Engine = 'chatgpt' | 'gemini' | 'grok' | 'midjourney' | 'flux';
export type Selection = Record<string, string | string[]>;
export type PromptInput = {category: Category; subject: string; engine: Engine; selections: Selection; customBackground: string; fashion: boolean};
export type SavedPrompt = {id:string; input:PromptInput; text:string; createdAt:string; name:string};
export type Option = { id:string; labelAr:string; labelEn:string; prompt:string; categories:string[]; image:string };
