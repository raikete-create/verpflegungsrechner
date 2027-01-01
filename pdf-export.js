"use strict";
(function(root){
  const special={"€":128,"‚":130,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
  function pdfHex(value){
    return Array.from(String(value).replace(/−/g,"-").replace(/\u202f/g," ").replace(/\u00a0/g," ")).map(c=>{
      const n=c.charCodeAt(0);return (special[c]??(n>=32&&n<=255?n:63)).toString(16).padStart(2,"0");
    }).join("");
  }
  function wrap(value,limit=85){
    const words=String(value).replace(/\s+/g," ").trim().split(" ");
    let rows=[],line="";
    for(const word of words){
      if(line&&line.length+word.length+1>limit){rows.push(line);line=""}
      if(word.length>limit){if(line){rows.push(line);line=""}for(let i=0;i<word.length;i+=limit)rows.push(word.slice(i,i+limit));}
      else line+=(line?" ":"")+word;
    }
    if(line)rows.push(line);
    return rows;
  }
  function makePdf(report){
    const W=595.28,H=841.89,margin=44,contentW=W-margin*2;
    const palette={ink:[.09,.17,.23],muted:[.31,.39,.45],teal:[.07,.42,.51],white:[1,1,1],green:[.10,.36,.19],yellow:[.48,.35,.04],orange:[.58,.27,.05],red:[.59,.13,.18],neutral:[.25,.32,.38]};
    const out=[];let cmds=[],y=0;
    const color=(rgb)=>rgb.join(" ");
    function text(x,top,value,size=10,bold=false,col=palette.ink){
      cmds.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+color(col)+" rg 1 0 0 1 "+x.toFixed(2)+" "+(H-top).toFixed(2)+" Tm <"+pdfHex(value)+"> Tj ET");
    }
    function rect(x,top,w,h,col){cmds.push(color(col)+" rg "+x.toFixed(2)+" "+(H-top-h).toFixed(2)+" "+w.toFixed(2)+" "+h.toFixed(2)+" re f")}
    function finishPage(){
      rect(margin,H-44,contentW,.7,[.84,.88,.90]);
      text(margin,H-27,"Triathlon-Verpflegungsrechner 2.8.1  |  "+report.date,9,false,palette.muted);
      text(W-margin-36,H-27,"Seite "+(out.length+1),9,false,palette.muted);
      out.push(cmds.join("\n")+"\n");
    }
    function startPage(){
      cmds=[];rect(0,0,W,82,palette.ink);
      text(margin,34,"Verpflegungsplan",24,true,palette.white);
      text(margin,57,report.date+"  •  "+report.subtitle,10,false,palette.white);
      y=110;
    }
    function reserve(height){if(y+height>H-64){finishPage();startPage();}}
    function section(s){reserve(38);text(margin,y,s,14,true,palette.teal);y+=12;rect(margin,y,contentW,1,[.82,.88,.90]);y+=16}
    function paragraph(s,opts={}){
      const size=opts.size||10;const rows=wrap(s,opts.limit||85);
      for(const row of rows){reserve(size+5);text(margin,y,row,size,!!opts.bold,opts.color||palette.ink);y+=size+5}
      y+=4;
    }
    startPage();
    section("Belastung & Umgebung");
    for(const line of report.context)paragraph(line);
    y+=5;section("Verpflegung");
    for(const line of report.products)paragraph(line);
    y+=5;section(report.metricHeading||"Verpflegungsampel");
    for(const metric of report.metrics){
      const rows=wrap(metric.detail,83);
      const height=36+rows.length*14;
      reserve(height+7);
      rect(margin,y-12,contentW,height,[.94,.96,.97]);
      rect(margin,y-12,3,height,palette[metric.state]||palette.neutral);
      text(margin+10,y+2,metric.name,11,true);
      text(margin+10,y+19,metric.value+"  |  "+metric.badge,11,true,palette[metric.state]||palette.neutral);
      rows.forEach((row,i)=>text(margin+10,y+34+i*14,row,9,false,palette.muted));
      y+=height+3;
    }
    y+=5;section("Gesamt & Hinweise");
    for(const line of report.totals)paragraph(line,{bold:true});
    for(const line of report.notes)paragraph(line);
    if(report.measurement){y+=5;section("Schweißmessung");paragraph(report.measurement)}
    paragraph("Orientierungswerte, keine medizinische Sicherheitsfreigabe. Durst, Verträglichkeit und tatsächliche Verluste berücksichtigen.",{size:9,color:palette.muted});
    finishPage();
    const objects=[null,"<< /Type /Catalog /Pages 2 0 R >>",null,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
    const pageIds=[];
    for(const stream of out){
      const pageId=objects.length,streamId=pageId+1;pageIds.push(pageId);
      objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+streamId+" 0 R >>");
      objects.push("<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream");
    }
    objects[2]="<< /Type /Pages /Count "+pageIds.length+" /Kids ["+pageIds.map(id=>id+" 0 R").join(" ")+"] >>";
    let pdf="%PDF-1.4\n",offsets=[0];
    for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+" 0 obj\n"+objects[i]+"\nendobj\n"}
    const xref=pdf.length;
    pdf+="xref\n0 "+objects.length+"\n0000000000 65535 f \n";
    for(let i=1;i<objects.length;i++)pdf+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
    pdf+="trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
    return new TextEncoder().encode(pdf);
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={makePdf,pdfHex,wrap};return}
  root.createFuelPlanPDF=makePdf;
  const $=id=>document.getElementById(id);
  const val=id=>$(id).value;
  const sel=id=>$(id).selectedOptions[0].textContent;
  const fmt=(v)=>Number(v).toLocaleString("de-DE",{maximumFractionDigits:2});
  const optional=(id,unit)=>val(id)===""?"nicht hinterlegt":fmt(val(id))+" "+unit;
  const row=(id,unit,title)=>title+": "+fmt(val(id))+" "+unit;
  function collect(){
    const tiles=[...document.querySelectorAll("#results .tile")];
    if(tiles.length!==5)throw Error("Bitte zunächst gültige Eingaben machen.");
    const now=new Date();
    const context=[sel("mode")+" · "+fmt(val("duration"))+" min · "+sel("location"), $("intensity-info").textContent,
      "Temperatur: "+fmt(val("temp"))+" °C  |  Luftfeuchte: "+optional("humidity","%")+"  |  Schwitzverhalten: "+sel("level")+"  |  Körpergewicht: "+fmt(val("weight"))+" kg",
      "Schweißrate: "+optional("sweat","l/h")+"  |  Schweiß-Natrium: "+optional("sweatna","mg/l"), $("sweat-status").textContent];
    const products=[
      row("sis","Stk.","SiS GO Isotonic Tropisch")+"  |  "+row("sisElectro","Stk.","SiS GO Electrolyte Himbeere"),
      row("betaGel","Stk.","SiS Beta Fuel Gel Erdbeer-Limette")+"  |  "+row("betaDrink","Port.","SiS Beta Fuel 80"),
      "Beta Fuel Mischwasser: "+(Number(val("betaDrink"))>0?fmt(Number(val("betaMixMl"))||600)+" ml/Port."+(Number(val("betaMixMl"))===0?" (Standard)":""):"keine Portionen")+"  |  Gesamt: "+fmt(Number(val("betaDrink"))*(Number(val("betaMixMl"))||600)/1000)+" l",
      row("cube","Sticks","PowerBar Fuel Cubes 30")+" ("+fmt(4*Number(val("cube")))+" Würfel)",
      row("gel","Stk.","Maurten Gel 100")+"  |  "+row("mix","Port.","Maurten Drink Mix 160"),
      row("vital","l","Vital Drink ZEROP Granatapfel-Cranberry")+"  |  "+row("conc","ml/l","Konzentrat"),
      row("salt","g gesamt","Zusätzliches Salz")+"  |  "+row("water","l","Wasser"),row("banana","Stk.","Banane")];
    if(typeof catalogReportRows==="function")products.push(...catalogReportRows());
    for(let i=1;i<=3;i++){
      const count=Number(val("customQty"+i));
      if(count>0){
        const name=val("customName"+i).trim()||"Eigenes Produkt "+i;
        products.push(name+": "+fmt(count)+" Port. · "+fmt(count*Number(val("customKH"+i)))+" g KH · "+fmt(count*Number(val("customNa"+i)))+" mg Natrium · "+fmt(count*Number(val("customMl"+i)))+" ml Getränk");
      }
    }
    const metrics=tiles.map(el=>({
      name:el.querySelector(".top").childNodes[0].textContent.trim(),
      badge:el.querySelector(".badge").textContent,
      value:el.querySelector("strong").textContent,
      detail:el.querySelector("small").textContent,
      state:["green","yellow","orange","red","neutral"].find(x=>el.classList.contains(x))||"neutral"
    }));
    const totals=[...document.querySelectorAll("#totals .total")].map(el=>el.querySelector("small").textContent+": "+el.querySelector("strong").textContent);
    const notes=[...document.querySelectorAll("#note li")].map(el=>el.textContent);
    if(!notes.length){const p=document.querySelector("#note p");if(p)notes.push(p.textContent)}
    let measurement=val("pre")&&val("post")&&val("measfluid")&&val("measmin")?$("measurement").textContent:"";
    return {date:now.toLocaleDateString("de-DE"),subtitle:sel("mode"),context,products,metrics,totals,notes,measurement};
  }
  let file=null,url=null;
  function enableShare(){
    try{return typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]})}catch{return false}
  }
  async function share(){
    if(!file||!enableShare())return;
    try{await navigator.share({files:[file],title:"Verpflegungsplan"});$("pdf-status").textContent="PDF erstellt. Du kannst es erneut speichern oder teilen."}
    catch(e){$("pdf-status").textContent=e.name==="AbortError"?"PDF erstellt. Wähle bei Bedarf erneut Teilen oder Speichern.":"Teilen nicht verfügbar. Verwende „PDF speichern / öffnen“."}
  }
  function exportPdf(){
    const panel=$("pdf-panel"),status=$("pdf-status"),download=$("pdf-download"),shareButton=$("pdf-share");
    panel.hidden=false;
    try{
      const data=makePdf(collect());
      const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
      const name="Verpflegungsplan_"+date+".pdf";
      const blob=new Blob([data],{type:"application/pdf"});
      if(url)URL.revokeObjectURL(url);
      url=URL.createObjectURL(blob);
      file=typeof File==="function"?new File([data],name,{type:"application/pdf"}):null;
      download.href=url;download.download=name;download.hidden=false;
      const canShare=!!file&&enableShare();shareButton.hidden=!canShare;status.textContent="PDF erstellt. Du kannst es speichern, öffnen oder teilen.";
      if(canShare){void share()}else{download.click()}
    }catch(error){download.hidden=true;shareButton.hidden=true;status.textContent="PDF konnte nicht erstellt werden. Prüfe bitte die Eingaben."}
  }
  $("export-pdf").addEventListener("click",exportPdf);
  $("pdf-share").addEventListener("click",share);
})(globalThis);
