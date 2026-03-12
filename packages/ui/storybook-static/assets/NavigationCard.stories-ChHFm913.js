import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{c as a}from"./cn-DOIGBiOF.js";import{m as u,a as H,h}from"./motion-CixTNNrJ.js";import{c as S}from"./createLucideIcon-WR8a8HO1.js";import{F as A}from"./file-text-Cus2dimL.js";import{H as N}from"./home-BfyvkT-0.js";import"./index-yBjzXJbu.js";import"./index-BioFo8Zg.js";const L=S("ChevronRight",[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]]);function w({label:T,description:i,icon:q,onClick:D,className:o,active:n,to:c,href:d}){const F=d||c?"a":"button",l={whileHover:{y:h.translateY,scale:h.scale},transition:{duration:H.base}},m=e.jsxs(e.Fragment,{children:[e.jsx("div",{className:a("flex h-10 w-10 shrink-0 items-center justify-center rounded-japhub-md",n?"bg-japhub-gray-dark/20 text-japhub-gray-dark":"bg-japhub-gray-light text-japhub-gray-dark"),children:e.jsx(q,{className:"h-5 w-5"})}),e.jsxs("div",{className:"min-w-0 flex-1",children:[e.jsx("p",{className:"font-semibold text-sm text-japhub-black",children:T}),i&&e.jsx("p",{className:"text-xs text-japhub-gray-medium mt-0.5",children:i})]}),e.jsx(L,{className:"h-4 w-4 shrink-0 text-japhub-gray-medium"})]}),p=a("flex w-full items-center gap-3 rounded-japhub-lg border-2 p-4 text-left transition-all duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2",n?"border-japhub-gray-dark bg-japhub-gray-dark text-japhub-white":"border-neutral-200 bg-japhub-white text-japhub-black hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-md");return F==="a"?e.jsx(u.a,{href:d??c,className:a(p,o),...l,children:m}):e.jsx(u.button,{type:"button",onClick:D,className:a(p,o),...l,children:m})}w.__docgenInfo={description:"",methods:[],displayName:"NavigationCard",props:{to:{required:!1,tsType:{name:"string"},description:""},href:{required:!1,tsType:{name:"string"},description:""},label:{required:!0,tsType:{name:"string"},description:""},description:{required:!1,tsType:{name:"string"},description:""},icon:{required:!0,tsType:{name:"LucideIcon"},description:""},onClick:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:""},className:{required:!1,tsType:{name:"string"},description:""},active:{required:!1,tsType:{name:"boolean"},description:""}}};const O={title:"Data Display/NavigationCard",component:w,tags:["autodocs"]},r={args:{label:"Dashboard",description:"Visão geral e métricas",icon:N,onClick:()=>{}}},t={args:{label:"Solicitações",description:"Fluxo digitalizado",icon:A,active:!0,onClick:()=>{}}},s={args:{label:"Dashboard",description:"Visão geral",icon:N,href:"#"}};var g,b,f;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:`{
  args: {
    label: 'Dashboard',
    description: 'Visão geral e métricas',
    icon: Home,
    onClick: () => {}
  }
}`,...(f=(b=r.parameters)==null?void 0:b.docs)==null?void 0:f.source}}};var x,j,y;t.parameters={...t.parameters,docs:{...(x=t.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    label: 'Solicitações',
    description: 'Fluxo digitalizado',
    icon: FileText,
    active: true,
    onClick: () => {}
  }
}`,...(y=(j=t.parameters)==null?void 0:j.docs)==null?void 0:y.source}}};var v,k,C;s.parameters={...s.parameters,docs:{...(v=s.parameters)==null?void 0:v.docs,source:{originalSource:`{
  args: {
    label: 'Dashboard',
    description: 'Visão geral',
    icon: Home,
    href: '#'
  }
}`,...(C=(k=s.parameters)==null?void 0:k.docs)==null?void 0:C.source}}};const Y=["Default","Active","AsLink"];export{t as Active,s as AsLink,r as Default,Y as __namedExportsOrder,O as default};
