import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{r as j}from"./index-BioFo8Zg.js";import{r as S}from"./index-CRmY8kra.js";import{c as D}from"./cn-DOIGBiOF.js";import{B as l}from"./Button-ggp5Yaej.js";import{m as c,a as O}from"./motion-CixTNNrJ.js";import{A as B,X as E}from"./x-Cl53VdWK.js";import"./index-yBjzXJbu.js";import"./index-BLHw34Di.js";import"./createLucideIcon-WR8a8HO1.js";const F={sm:"w-80",md:"w-96",lg:"w-[28rem]",xl:"w-[32rem]"};function y({isOpen:t,onClose:s,title:r,children:k,footer:d,side:i="right",size:v="md",className:N}){if(j.useEffect(()=>(t?document.body.style.overflow="hidden":document.body.style.overflow="",()=>{document.body.style.overflow=""}),[t]),!t)return null;const C=e.jsx(B,{children:e.jsxs(c.div,{initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},className:"fixed inset-0 z-40",children:[e.jsx("div",{className:"absolute inset-0 bg-black/50",onClick:s,"aria-hidden":!0}),e.jsxs(c.div,{initial:{x:i==="right"?"100%":"-100%"},animate:{x:0},exit:{x:i==="right"?"100%":"-100%"},transition:{duration:O.slow,ease:"easeInOut"},className:D("absolute top-0 flex h-full flex-col border-neutral-200 bg-japhub-white shadow-xl",i==="right"?"right-0 border-l":"left-0 border-r",F[v],N),role:"dialog","aria-modal":"true","aria-labelledby":"drawer-title",children:[e.jsxs("div",{className:"flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3",children:[e.jsx("h2",{id:"drawer-title",className:"text-lg font-semibold text-japhub-gray-dark",children:r}),e.jsx(l,{variant:"ghost",size:"sm",onClick:s,className:"p-1.5","aria-label":"Fechar",children:e.jsx(E,{className:"h-4 w-4 text-japhub-gray-medium"})})]}),e.jsx("div",{className:"flex-1 overflow-y-auto px-4 py-4",children:k}),d&&e.jsx("div",{className:"shrink-0 border-t border-neutral-200 bg-neutral-50 px-4 py-3",children:d})]})]})});return S.createPortal(C,document.body)}const q={title:"Feedback/Drawer",component:y,tags:["autodocs"],argTypes:{side:{control:"select",options:["left","right"]},size:{control:"select",options:["sm","md","lg","xl"]}}},a={render:function(){const[s,r]=j.useState(!1);return e.jsxs(e.Fragment,{children:[e.jsx(l,{onClick:()=>r(!0),children:"Abrir drawer"}),e.jsx(y,{isOpen:s,onClose:()=>r(!1),title:"Título do drawer",footer:e.jsx(l,{onClick:()=>r(!1),children:"Fechar"}),children:e.jsx("p",{className:"text-sm text-japhub-gray-medium",children:"Conteúdo do drawer."})})]})}},o={args:{side:"right"}},n={args:{side:"left"}};var m,u,p;a.parameters={...a.parameters,docs:{...(m=a.parameters)==null?void 0:m.docs,source:{originalSource:`{
  render: function Render() {
    const [open, setOpen] = useState(false);
    return <>\r
        <Button onClick={() => setOpen(true)}>Abrir drawer</Button>\r
        <Drawer isOpen={open} onClose={() => setOpen(false)} title="Título do drawer" footer={<Button onClick={() => setOpen(false)}>Fechar</Button>}>\r
          <p className="text-sm text-japhub-gray-medium">Conteúdo do drawer.</p>\r
        </Drawer>\r
      </>;
  }
}`,...(p=(u=a.parameters)==null?void 0:u.docs)==null?void 0:p.source}}};var x,f,h;o.parameters={...o.parameters,docs:{...(x=o.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    side: 'right'
  }
}`,...(h=(f=o.parameters)==null?void 0:f.docs)==null?void 0:h.source}}};var g,b,w;n.parameters={...n.parameters,docs:{...(g=n.parameters)==null?void 0:g.docs,source:{originalSource:`{
  args: {
    side: 'left'
  }
}`,...(w=(b=n.parameters)==null?void 0:b.docs)==null?void 0:w.source}}};const G=["Default","RightSide","LeftSide"];export{a as Default,n as LeftSide,o as RightSide,G as __namedExportsOrder,q as default};
