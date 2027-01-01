/** Flows shared by ambient plates and scene photographs. Failures are retryable. */
export class AssetCache<T> {
  private readonly decode: (name:string)=>Promise<T>;
  private readonly requests=new Map<string,Promise<T>>();

  constructor(decode:(name:string)=>Promise<T>){
    this.decode=decode;
  }

  get(name:string):Promise<T>{
    const pending=this.requests.get(name);
    if(pending)return pending;
    const request=Promise.resolve().then(()=>this.decode(name)).catch(error=>{
      this.requests.delete(name);
      throw error;
    });
    this.requests.set(name,request);
    return request;
  }
}
