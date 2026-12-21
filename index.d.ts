export type Mode='nfc'|'exact'
export type Sample={readonly id:string,readonly value:string,readonly detail?:string}
export type Options={mode?:Mode,cases?:readonly Sample[]}
export type Comparison={ok:boolean,reason:string,firstDifference:null|{index:number,expected:string|null,actual:string|null}}
export type Result=Comparison & {id:string}
export type RoundTrip=(name:string,id:string)=>string|Promise<string>
export const samples:readonly Sample[]
export function codePoints(value:string):string[]
export function compareName(input:string,output:string,mode?:Mode):Comparison
export function testNames(roundTrip:RoundTrip,options?:Options):Promise<Result[]>
export function assertNames(roundTrip:RoundTrip,options?:Options):Promise<Result[]>
