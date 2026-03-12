import{j as e}from"./jsx-runtime-Cf8x2fCZ.js";import{c as n}from"./cn-DOIGBiOF.js";import{B as o}from"./Badge-aZtJC5WG.js";import{C as u}from"./Card-CREXcjOl.js";import"./index-yBjzXJbu.js";import"./index-BioFo8Zg.js";function i({className:l,...r}){return e.jsx("div",{className:"w-full overflow-x-auto",children:e.jsx("table",{className:n("w-full border-collapse text-left text-sm text-japhub-black",l),...r})})}function x({className:l,...r}){return e.jsx("thead",{className:n("border-b border-neutral-200 bg-japhub-gray-light/50",l),...r})}function h({className:l,...r}){return e.jsx("tbody",{className:n("divide-y divide-neutral-100",l),...r})}function s({hover:l=!0,className:r,...m}){return e.jsx("tr",{className:n("transition-colors duration-motion-fast",l&&"hover:bg-neutral-50",r),...m})}function t({className:l,...r}){return e.jsx("th",{className:n("px-4 py-3 text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium",l),...r})}function a({className:l,...r}){return e.jsx("td",{className:n("px-4 py-3",l),...r})}i.__docgenInfo={description:"",methods:[],displayName:"Table"};x.__docgenInfo={description:"",methods:[],displayName:"TableHeader"};h.__docgenInfo={description:"",methods:[],displayName:"TableBody"};s.__docgenInfo={description:"",methods:[],displayName:"TableRow",props:{hover:{required:!1,tsType:{name:"boolean"},description:"",defaultValue:{value:"true",computed:!1}}}};t.__docgenInfo={description:"",methods:[],displayName:"TableHead"};a.__docgenInfo={description:"",methods:[],displayName:"TableCell"};const R={title:"Data Display/Table",component:i,tags:["autodocs"]},d={render:()=>e.jsx(u,{variant:"outline",className:"overflow-hidden",children:e.jsxs(i,{children:[e.jsx(x,{children:e.jsxs(s,{children:[e.jsx(t,{children:"ID"}),e.jsx(t,{children:"Descrição"}),e.jsx(t,{children:"Status"}),e.jsx(t,{className:"text-right",children:"Valor"})]})}),e.jsxs(h,{children:[e.jsxs(s,{children:[e.jsx(a,{children:"#001"}),e.jsx(a,{children:"Fornecedor A"}),e.jsx(a,{children:e.jsx(o,{variant:"success",children:"Pago"})}),e.jsx(a,{className:"text-right",children:"R$ 1.250,00"})]}),e.jsxs(s,{children:[e.jsx(a,{children:"#002"}),e.jsx(a,{children:"Fornecedor B"}),e.jsx(a,{children:e.jsx(o,{variant:"warning",children:"Pendente"})}),e.jsx(a,{className:"text-right",children:"R$ 3.400,00"})]}),e.jsxs(s,{children:[e.jsx(a,{children:"#003"}),e.jsx(a,{children:"Fornecedor C"}),e.jsx(a,{children:e.jsx(o,{variant:"neutral",children:"Rascunho"})}),e.jsx(a,{className:"text-right",children:"R$ 890,00"})]})]})]})})};var c,b,T;d.parameters={...d.parameters,docs:{...(c=d.parameters)==null?void 0:c.docs,source:{originalSource:`{
  render: () => <Card variant="outline" className="overflow-hidden">\r
      <Table>\r
        <TableHeader>\r
          <TableRow>\r
            <TableHead>ID</TableHead>\r
            <TableHead>Descrição</TableHead>\r
            <TableHead>Status</TableHead>\r
            <TableHead className="text-right">Valor</TableHead>\r
          </TableRow>\r
        </TableHeader>\r
        <TableBody>\r
          <TableRow>\r
            <TableCell>#001</TableCell>\r
            <TableCell>Fornecedor A</TableCell>\r
            <TableCell>\r
              <Badge variant="success">Pago</Badge>\r
            </TableCell>\r
            <TableCell className="text-right">R$ 1.250,00</TableCell>\r
          </TableRow>\r
          <TableRow>\r
            <TableCell>#002</TableCell>\r
            <TableCell>Fornecedor B</TableCell>\r
            <TableCell>\r
              <Badge variant="warning">Pendente</Badge>\r
            </TableCell>\r
            <TableCell className="text-right">R$ 3.400,00</TableCell>\r
          </TableRow>\r
          <TableRow>\r
            <TableCell>#003</TableCell>\r
            <TableCell>Fornecedor C</TableCell>\r
            <TableCell>\r
              <Badge variant="neutral">Rascunho</Badge>\r
            </TableCell>\r
            <TableCell className="text-right">R$ 890,00</TableCell>\r
          </TableRow>\r
        </TableBody>\r
      </Table>\r
    </Card>
}`,...(T=(b=d.parameters)==null?void 0:b.docs)==null?void 0:T.source}}};const w=["Default"];export{d as Default,w as __namedExportsOrder,R as default};
