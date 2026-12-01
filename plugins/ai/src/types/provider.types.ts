export type TProviderName = 'anthropic' | 'openai' | 'ollama' | 'recorded';
export type TUpstreamProviderName = Exclude<TProviderName, 'recorded'>;
export type TFetch = typeof fetch;

export interface ITextPart {
  kind: 'text';
  text: string;
  cache?: boolean;
}

export interface IImagePart {
  kind: 'image';
  mediaType: string;
  base64: string;
}

export type TPromptPart = ITextPart | IImagePart;

export interface ILlmRequest {
  system: ITextPart[];
  user: TPromptPart[];
  temperature: number;
  maxTokens: number;
  run: number;
  jsonSchema?: Record<string, unknown>;
}

export interface ILlmResponse {
  text: string;
  raw?: unknown;
}

export interface ILlmProvider {
  name: string;
  model: string;
  send(request: ILlmRequest): Promise<ILlmResponse>;
}

export interface IHttpProviderOptions {
  model?: string;
  apiKey?: string;
  baseUrl?: string;
  fetch?: TFetch;
}

export interface IRecordedProviderOptions {
  recordings: string;
  model?: string;
  record?: boolean;
  upstream?: ILlmProvider;
}

export interface IProviderSelection extends IHttpProviderOptions {
  provider: TProviderName;
  recordings?: string;
  record?: boolean;
  upstream?: TUpstreamProviderName;
}
