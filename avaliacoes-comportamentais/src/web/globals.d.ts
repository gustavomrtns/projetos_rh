export {};
declare global {interface Window {
 GTModuleBoot?:{ready:()=>void;fail:()=>void};
 GTTestData?:{register:(id:string,adapter:{count:()=>number;insert:()=>void;remove:()=>void})=>void};
}}
