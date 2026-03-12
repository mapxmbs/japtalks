import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{r as m}from"./index-BioFo8Zg.js";import{r as N}from"./index-CRmY8kra.js";import{c as O}from"./cn-DOIGBiOF.js";import{B as a}from"./Button-ggp5Yaej.js";import{m as x,a as f}from"./motion-CixTNNrJ.js";import{A as S,X as B}from"./x-Cl53VdWK.js";import"./index-yBjzXJbu.js";import"./index-BLHw34Di.js";import"./createLucideIcon-WR8a8HO1.js";const F={sm:"max-w-sm",md:"max-w-xl",lg:"max-w-2xl",xl:"max-w-4xl"};function u({isOpen:n,onClose:t,title:o,description:l,children:i,footer:r,size:v="md",className:w}){if(m.useEffect(()=>{if(!n)return;const s=z=>{z.key==="Escape"&&t()},p=window.scrollY;return document.body.style.position="fixed",document.body.style.top=`-${p}px`,document.body.style.width="100%",document.body.style.overflow="hidden",document.addEventListener("keydown",s),()=>{document.body.style.position="",document.body.style.top="",document.body.style.width="",document.body.style.overflow="",document.removeEventListener("keydown",s),requestAnimationFrame(()=>window.scrollTo(0,p))}},[n,t]),!n)return null;const C=e.jsx(S,{children:e.jsx(x.div,{initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:f.fast},className:"fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-sm",onClick:s=>s.target===s.currentTarget&&t(),role:"dialog","aria-modal":"true","aria-labelledby":"modal-title","aria-describedby":l?"modal-description":void 0,children:e.jsxs(x.div,{initial:{opacity:0,scale:.96,y:8},animate:{opacity:1,scale:1,y:0},exit:{opacity:0,scale:.96,y:8},transition:{duration:f.base},className:O("relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-japhub-2xl border border-neutral-200 bg-japhub-white shadow-2xl",F[v],w),onClick:s=>s.stopPropagation(),children:[e.jsxs("div",{className:"flex shrink-0 items-start justify-between border-b border-neutral-200 px-6 py-5",children:[e.jsxs("div",{children:[e.jsx("h3",{id:"modal-title",className:"font-sans text-2xl font-semibold text-japhub-black",children:o}),l&&e.jsx("p",{id:"modal-description",className:"mt-1 text-sm text-japhub-gray-medium",children:l})]}),e.jsx(a,{type:"button",variant:"ghost",size:"sm",onClick:t,className:"rounded-full p-2","aria-label":"Fechar",children:e.jsx(B,{className:"h-4 w-4"})})]}),e.jsx("div",{className:"flex-1 overflow-y-auto px-6 py-5",children:i}),r&&e.jsx("div",{className:"flex shrink-0 justify-end gap-2 border-t border-neutral-200 bg-japhub-gray-light px-6 py-4",children:r})]})})});return N.createPortal(C,document.body)}const Y={title:"Feedback/Modal",component:u,tags:["autodocs"],argTypes:{size:{control:"select",options:["sm","md","lg","xl"]}}},d={render:function(){const[t,o]=m.useState(!1);return e.jsxs(e.Fragment,{children:[e.jsx(a,{onClick:()=>o(!0),children:"Abrir modal"}),e.jsx(u,{isOpen:t,onClose:()=>o(!1),title:"Título do modal",description:"Descrição opcional do conteúdo.",footer:e.jsxs(e.Fragment,{children:[e.jsx(a,{variant:"ghost",onClick:()=>o(!1),children:"Cancelar"}),e.jsx(a,{onClick:()=>o(!1),children:"Confirmar"})]}),children:e.jsx("p",{className:"text-sm text-japhub-gray-medium",children:"Conteúdo do modal. Formulários ou qualquer conteúdo podem ser colocados aqui."})})]})}},c={render:function(){const[t,o]=m.useState("md"),[l,i]=m.useState(!1);return e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"flex gap-2",children:["sm","md","lg","xl"].map(r=>e.jsx(a,{onClick:()=>{o(r),i(!0)},children:r},r))}),e.jsx(u,{isOpen:l,onClose:()=>i(!1),title:`Modal ${t}`,size:t,footer:e.jsx(a,{onClick:()=>i(!1),children:"Fechar"}),children:e.jsxs("p",{className:"text-sm text-japhub-gray-medium",children:["Tamanho: ",t]})})]})}};var h,y,b;d.parameters={...d.parameters,docs:{...(h=d.parameters)==null?void 0:h.docs,source:{originalSource:`{
  render: function Render() {
    const [open, setOpen] = useState(false);
    return <>\r
        <Button onClick={() => setOpen(true)}>Abrir modal</Button>\r
        <Modal isOpen={open} onClose={() => setOpen(false)} title="Título do modal" description="Descrição opcional do conteúdo." footer={<>\r
              <Button variant="ghost" onClick={() => setOpen(false)}>\r
                Cancelar\r
              </Button>\r
              <Button onClick={() => setOpen(false)}>Confirmar</Button>\r
            </>}>\r
          <p className="text-sm text-japhub-gray-medium">\r
            Conteúdo do modal. Formulários ou qualquer conteúdo podem ser colocados aqui.\r
          </p>\r
        </Modal>\r
      </>;
  }
}`,...(b=(y=d.parameters)==null?void 0:y.docs)==null?void 0:b.source}}};var j,g,k;c.parameters={...c.parameters,docs:{...(j=c.parameters)==null?void 0:j.docs,source:{originalSource:`{
  render: function Render() {
    const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
    const [open, setOpen] = useState(false);
    return <>\r
        <div className="flex gap-2">\r
          {(['sm', 'md', 'lg', 'xl'] as const).map(s => <Button key={s} onClick={() => {
          setSize(s);
          setOpen(true);
        }}>\r
              {s}\r
            </Button>)}\r
        </div>\r
        <Modal isOpen={open} onClose={() => setOpen(false)} title={\`Modal \${size}\`} size={size} footer={<Button onClick={() => setOpen(false)}>Fechar</Button>}>\r
          <p className="text-sm text-japhub-gray-medium">Tamanho: {size}</p>\r
        </Modal>\r
      </>;
  }
}`,...(k=(g=c.parameters)==null?void 0:g.docs)==null?void 0:k.source}}};const _=["Default","Sizes"];export{d as Default,c as Sizes,_ as __namedExportsOrder,Y as default};
