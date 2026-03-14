import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{c as x}from"./cn-DOIGBiOF.js";import"./index-yBjzXJbu.js";const j={sm:"h-6 w-6",md:"h-10 w-10",lg:"h-14 w-14"};function s({children:i,size:h="md",className:f}){return e.jsx("div",{className:x("inline-flex items-center justify-center text-japhub-gray-dark",j[h],f),role:"status","aria-label":"Carregando",children:i?e.jsx("span",{className:"animate-[japhub-spin]",children:i}):e.jsxs("svg",{className:"animate-[japhub-spin]",viewBox:"0 0 24 24",fill:"none","aria-hidden":!0,children:[e.jsx("circle",{className:"opacity-25",cx:"12",cy:"12",r:"10",stroke:"currentColor",strokeWidth:"3"}),e.jsx("path",{className:"opacity-75",fill:"currentColor",d:"M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"})]})})}s.__docgenInfo={description:`Loading spinner. Use children to pass the JAPHub logo for the official rotating logo pattern;\r
otherwise a circular spinner is shown.`,methods:[],displayName:"Spinner",props:{children:{required:!1,tsType:{name:"ReactNode"},description:'Optional: pass JAPHub logo or any element to rotate (e.g. <img src={logo} alt="" />)'},size:{required:!1,tsType:{name:"union",raw:"'sm' | 'md' | 'lg'",elements:[{name:"literal",value:"'sm'"},{name:"literal",value:"'md'"},{name:"literal",value:"'lg'"}]},description:"Size",defaultValue:{value:"'md'",computed:!1}},className:{required:!1,tsType:{name:"string"},description:""}}};const v={title:"Feedback/Spinner",component:s,tags:["autodocs"],argTypes:{size:{control:"select",options:["sm","md","lg"]}}},r={args:{size:"md"}},a={render:()=>e.jsxs("div",{className:"flex items-center gap-8",children:[e.jsx(s,{size:"sm"}),e.jsx(s,{size:"md"}),e.jsx(s,{size:"lg"})]})},t={args:{size:"md",children:e.jsx("div",{className:"flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark text-white font-bold",children:"J"})}};var n,o,l;r.parameters={...r.parameters,docs:{...(n=r.parameters)==null?void 0:n.docs,source:{originalSource:`{
  args: {
    size: 'md'
  }
}`,...(l=(o=r.parameters)==null?void 0:o.docs)==null?void 0:l.source}}};var c,d,m;a.parameters={...a.parameters,docs:{...(c=a.parameters)==null?void 0:c.docs,source:{originalSource:`{
  render: () => <div className="flex items-center gap-8">\r
      <Spinner size="sm" />\r
      <Spinner size="md" />\r
      <Spinner size="lg" />\r
    </div>
}`,...(m=(d=a.parameters)==null?void 0:d.docs)==null?void 0:m.source}}};var p,u,g;t.parameters={...t.parameters,docs:{...(p=t.parameters)==null?void 0:p.docs,source:{originalSource:`{
  args: {
    size: 'md',
    children: <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-japhub-gray-dark text-white font-bold">\r
        J\r
      </div>
  }
}`,...(g=(u=t.parameters)==null?void 0:u.docs)==null?void 0:g.source}}};const N=["Default","Sizes","WithLogo"];export{r as Default,a as Sizes,t as WithLogo,N as __namedExportsOrder,v as default};
