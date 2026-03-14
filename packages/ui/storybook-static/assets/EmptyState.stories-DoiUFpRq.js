import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{c as g}from"./cn-DOIGBiOF.js";import{B as b}from"./Button-ggp5Yaej.js";import{m as y,a as f}from"./motion-CixTNNrJ.js";import{F as d}from"./file-text-Cus2dimL.js";import"./index-yBjzXJbu.js";import"./index-BioFo8Zg.js";import"./createLucideIcon-WR8a8HO1.js";function l({icon:u,title:p,description:h,action:a,className:x}){return e.jsxs(y.div,{initial:{opacity:0,y:8},animate:{opacity:1,y:0},transition:{duration:f.base},className:g("rounded-japhub-xl border border-neutral-200 bg-japhub-white p-12 text-center shadow-sm",x),children:[e.jsx("div",{className:"mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100",children:e.jsx(u,{className:"h-10 w-10 text-japhub-gray-medium opacity-50","aria-hidden":!0})}),e.jsx("h3",{className:"mb-2 font-sans text-xl font-semibold text-japhub-black",children:p}),e.jsx("p",{className:"mx-auto mb-6 max-w-md text-sm text-japhub-gray-medium",children:h}),a&&e.jsx(b,{onClick:a.onClick,children:a.label})]})}l.__docgenInfo={description:"",methods:[],displayName:"EmptyState",props:{icon:{required:!0,tsType:{name:"LucideIcon"},description:""},title:{required:!0,tsType:{name:"string"},description:""},description:{required:!0,tsType:{name:"string"},description:""},action:{required:!1,tsType:{name:"signature",type:"object",raw:"{ label: string; onClick: () => void }",signature:{properties:[{key:"label",value:{name:"string",required:!0}},{key:"onClick",value:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}},required:!0}}]}},description:""},className:{required:!1,tsType:{name:"string"},description:""}}};const E={title:"Feedback/EmptyState",component:l,tags:["autodocs"]},t={args:{icon:d,title:"Nenhum item encontrado",description:"Você ainda não possui solicitações. Comece criando sua primeira solicitação de pagamento.",action:{label:"Criar solicitação",onClick:()=>{}}}},i={args:{icon:d,title:"Nenhum resultado",description:"Não há itens que correspondam aos filtros aplicados."}};var o,r,s;t.parameters={...t.parameters,docs:{...(o=t.parameters)==null?void 0:o.docs,source:{originalSource:`{
  args: {
    icon: FileText,
    title: 'Nenhum item encontrado',
    description: 'Você ainda não possui solicitações. Comece criando sua primeira solicitação de pagamento.',
    action: {
      label: 'Criar solicitação',
      onClick: () => {}
    }
  }
}`,...(s=(r=t.parameters)==null?void 0:r.docs)==null?void 0:s.source}}};var n,c,m;i.parameters={...i.parameters,docs:{...(n=i.parameters)==null?void 0:n.docs,source:{originalSource:`{
  args: {
    icon: FileText,
    title: 'Nenhum resultado',
    description: 'Não há itens que correspondam aos filtros aplicados.'
  }
}`,...(m=(c=i.parameters)==null?void 0:c.docs)==null?void 0:m.source}}};const F=["Default","WithoutAction"];export{t as Default,i as WithoutAction,F as __namedExportsOrder,E as default};
