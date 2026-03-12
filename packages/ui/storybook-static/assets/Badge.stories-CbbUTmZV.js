import{j as r}from"./jsx-runtime-Cf8x2fCZ.js";import{B as a}from"./Badge-aZtJC5WG.js";import"./index-yBjzXJbu.js";import"./cn-DOIGBiOF.js";const f={title:"Data Display/Badge",component:a,tags:["autodocs"],argTypes:{variant:{control:"select",options:["neutral","primary","success","error","warning","info"]},size:{control:"select",options:["sm","md"]}}},e={args:{children:"Badge",variant:"neutral",size:"md"}},s={render:()=>r.jsxs("div",{className:"flex flex-wrap gap-2",children:[r.jsx(a,{variant:"neutral",children:"Neutral"}),r.jsx(a,{variant:"primary",children:"Primary"}),r.jsx(a,{variant:"success",children:"Success"}),r.jsx(a,{variant:"error",children:"Error"}),r.jsx(a,{variant:"warning",children:"Warning"}),r.jsx(a,{variant:"info",children:"Info"})]})},n={render:()=>r.jsxs("div",{className:"flex flex-wrap items-center gap-4",children:[r.jsx(a,{size:"sm",children:"Small"}),r.jsx(a,{size:"md",children:"Medium"})]})};var i,t,d;e.parameters={...e.parameters,docs:{...(i=e.parameters)==null?void 0:i.docs,source:{originalSource:`{
  args: {
    children: 'Badge',
    variant: 'neutral',
    size: 'md'
  }
}`,...(d=(t=e.parameters)==null?void 0:t.docs)==null?void 0:d.source}}};var c,o,l;s.parameters={...s.parameters,docs:{...(c=s.parameters)==null?void 0:c.docs,source:{originalSource:`{
  render: () => <div className="flex flex-wrap gap-2">\r
      <Badge variant="neutral">Neutral</Badge>\r
      <Badge variant="primary">Primary</Badge>\r
      <Badge variant="success">Success</Badge>\r
      <Badge variant="error">Error</Badge>\r
      <Badge variant="warning">Warning</Badge>\r
      <Badge variant="info">Info</Badge>\r
    </div>
}`,...(l=(o=s.parameters)==null?void 0:o.docs)==null?void 0:l.source}}};var m,g,p;n.parameters={...n.parameters,docs:{...(m=n.parameters)==null?void 0:m.docs,source:{originalSource:`{
  render: () => <div className="flex flex-wrap items-center gap-4">\r
      <Badge size="sm">Small</Badge>\r
      <Badge size="md">Medium</Badge>\r
    </div>
}`,...(p=(g=n.parameters)==null?void 0:g.docs)==null?void 0:p.source}}};const h=["Default","Variants","Sizes"];export{e as Default,n as Sizes,s as Variants,h as __namedExportsOrder,f as default};
