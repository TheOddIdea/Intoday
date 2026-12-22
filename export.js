function download(ext,bytes){
 const link=document.createElement('a')
 link.download='InToday-'+today+'.'+ext
 link.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
// Store-only ZIP for an OOXML workbook. All user values are inline strings.
function zip(files){
 const enc=new TextEncoder(),output=[],dir=[]
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
 let offset=0
 for(let [name,text] of Object.entries(files)){
 const bytes=enc.encode(text),path=enc.encode(name)
 let crc=-1
 for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const head=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(path.length),0,0]
 output.push(new Uint8Array([80,75,3,4,...head,...path]),bytes)
 dir.push(80,75,1,2,20,0,...head,...Array(10).fill(0),...u32(offset),...path)
 offset+=30+path.length+bytes.length
 }
 const n=Object.keys(files).length
 return new Blob([...output,new Uint8Array(dir),new Uint8Array([80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(dir.length),...u32(offset),0,0])])
}
function exportTable(ext,table){
 if(ext==='csv')return download(ext,'\uFEFF'+table.map(row=>row.map(v=>'"'+(/^\s*[=+\-@]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(',')).join('\r\n'))
 const base='http://schemas.openxmlformats.org/',ns=base+'spreadsheetml/2006/main',rel=base+'officeDocument/2006/relationships',
 relation=(kind,path)=>`<Relationships xmlns="${base}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${kind}" Target="${path}"/></Relationships>`
 download(ext,zip({
 '[Content_Types].xml':`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
 '_rels/.rels':relation('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Attendance" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':relation('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><cols><col min="1" max="6" width="28" customWidth="1"/></cols><sheetData>${table.map(row=>'<row>'+row.map(v=>`<c t="inlineStr"><is><t xml:space="preserve">${esc(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')}</t></is></c>`).join('')+'</row>').join('')}</sheetData></worksheet>`
 }))
}
