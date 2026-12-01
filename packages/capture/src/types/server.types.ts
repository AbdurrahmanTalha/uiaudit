export interface IStaticServer {
  url: string;
  close(): Promise<void>;
}
