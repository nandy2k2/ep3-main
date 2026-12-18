"""Build shared Help JSON, workflow diagrams and the downloadable Word manual."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from purchase_new_manual_content import DOCUMENT, BASE_URL

ROOT = Path(__file__).resolve().parents[1]
IMAGE_DIR = ROOT / 'public/help/purchase-new/images'
WORD = ROOT / 'public/help/Purchase_New_User_Manual.docx'
IMAGE_DIR.mkdir(parents=True, exist_ok=True)

def font(size):
    for path in ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc']:
        if Path(path).exists(): return ImageFont.truetype(path, size)
    return ImageFont.load_default(size=size)

def box(draw, rect, label, fill='#f1f5f7', size=29):
    draw.rounded_rectangle(rect, radius=9, fill=fill, outline='#72858f', width=2)
    width = rect[2] - rect[0] - 30
    lines = []
    for raw in label.split('\n'):
        line = ''
        for word in raw.split():
            attempt = f'{line} {word}'.strip()
            if draw.textbbox((0, 0), attempt, font=font(size))[2] > width and line:
                lines.append(line); line = word
            else: line = attempt
        lines.append(line)
    height = len(lines) * (size + 8)
    y = (rect[1] + rect[3] - height) / 2
    for line in lines:
        w = draw.textbbox((0, 0), line, font=font(size))[2]
        draw.text(((rect[0]+rect[2]-w)/2, y), line, fill='#182c35', font=font(size))
        y += size + 8

def arrow(draw, x, y1, y2):
    draw.line((x, y1, x, y2-10), fill='#267a69', width=5)
    draw.polygon([(x-10,y2-14),(x+10,y2-14),(x,y2)], fill='#267a69')

def flow(name, title, nodes, note):
    im = Image.new('RGB', (1500, 900), 'white'); d = ImageDraw.Draw(im)
    d.text((55, 25), title, font=font(36), fill='#172a34')
    h = 690 / len(nodes)
    for i, label in enumerate(nodes):
        top = 100 + i*h
        box(d, (85, top, 1415, top+h-23), label, size=29)
        if i < len(nodes)-1: arrow(d, 750, top+h-23, top+h)
    box(d, (65, 805, 1435, 885), note, fill='#fff8eb', size=24)
    im.save(IMAGE_DIR / f'{name}.png')

flow('flow-overview', 'Purchase New: procurement to recorded payment', [
    'Requester: Draft indent, then Submit',
    'Configured Department and Institution levels: Approved indent',
    'Mapped purchase officer: RFP, RFP approval and vendor assignment',
    'Separate vendor portal: quotation; officer comparison; PO approval',
    'Vendor delivery schedule; Quality: accepted and returned quantities',
    'Vendor invoice for accepted goods; Finance approves invoice',
    'Payment voucher; Finance approves again; payment state Paid'
], 'Stock issue / shortage / IT routing is an alternative fulfilment branch. Do not procure demand twice.')
flow('flow-finance', 'Finance: two approval passes, not one', [
    'Vendor creates invoice against accepted, uninvoiced quantity',
    'FinancePayment levels 1, 2, ... approve the INVOICE',
    'Invoice status Approved: payment voucher can be prepared',
    'Recorder enters amount, mode, date and supporting reference',
    'Create payment voucher: Voucher Pending',
    'FinancePayment levels 1, 2, ... approve the VOUCHER',
    'Voucher Approved and invoice payment status Paid'
], 'Recording metadata is not a bank transfer. No active FinancePayment levels means automatic approval.')
im=Image.new('RGB',(1500,850),'white');d=ImageDraw.Draw(im)
d.text((45,25),'Indent approval: standard route and separate Store stage',font=font(34),fill='#172a34')
left=['Normal Submit action','Department levels, if configured','Institution levels, if configured','Approved']
right=['Record already at Store stage','Store level 1','Further Store levels','Approved (no Department handoff)']
for x,nodes in [(45,left),(780,right)]:
    for i,label in enumerate(nodes):
        y=110+i*150;box(d,(x,y,x+675,y+115),label,size=28)
        if i<3:arrow(d,x+337,y+115,y+150)
box(d,(45,730,1455,830),'Missing levels are skipped. The Create store indent label alone does not force a Store stage.\nHigher-level rejection can return to a previous level; inspect the updated status.',fill='#fff8eb',size=25)
im.save(IMAGE_DIR/'flow-approvals.png')

def hyperlink(p, label, url=None, anchor=None):
    node=OxmlElement('w:hyperlink')
    if url: node.set(qn('r:id'),p.part.relate_to(url,RT.HYPERLINK,is_external=True))
    if anchor: node.set(qn('w:anchor'),anchor)
    r=OxmlElement('w:r');props=OxmlElement('w:rPr');f=OxmlElement('w:rFonts')
    f.set(qn('w:ascii'),'Times New Roman');f.set(qn('w:hAnsi'),'Times New Roman');props.append(f)
    c=OxmlElement('w:color');c.set(qn('w:val'),'175D85');props.append(c)
    r.append(props);t=OxmlElement('w:t');t.text=label;r.append(t);node.append(r);p._p.append(node)

def bookmark(p, name, n):
    start=OxmlElement('w:bookmarkStart');start.set(qn('w:id'),str(n));start.set(qn('w:name'),name)
    end=OxmlElement('w:bookmarkEnd');end.set(qn('w:id'),str(n));p._p.insert(1 if p._p.pPr is not None else 0,start);p._p.append(end)

doc=Document();section=doc.sections[0]
section.page_width=Inches(8.5);section.page_height=Inches(11)
section.top_margin=section.bottom_margin=section.left_margin=section.right_margin=Inches(1)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2','Heading 3','Caption','Header','Footer','List Number','List Bullet']:
    st=doc.styles[name];st.font.name='Times New Roman';st.font.color.rgb=RGBColor(0,0,0)
    rf=st.element.get_or_add_rPr().rFonts
    if rf is not None:
        for attr in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:
            rf.attrib.pop(qn('w:'+attr),None)
    st.paragraph_format.space_after=Pt(6)
doc.styles['Normal'].font.size=Pt(12);doc.styles['Normal'].paragraph_format.line_spacing=1.1
for name,size in [('Title',19),('Subtitle',12),('Heading 1',15),('Heading 2',13),('Heading 3',12),('Caption',10),('Header',9),('Footer',9)]:doc.styles[name].font.size=Pt(size)
for name in ['Heading 1','Heading 2','Heading 3']:
    doc.styles[name].paragraph_format.space_before=Pt(14);doc.styles[name].paragraph_format.keep_with_next=True
for border in doc.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):border.set(qn('w:val'),'nil')
doc.core_properties.title='Purchase New User Manual';doc.core_properties.subject='Step-by-step procurement, approvals and vendor portal operations';doc.core_properties.author='Kahan Technologies Pvt Ltd.'
header=section.header.paragraphs[0];header.text='Purchase New user manual';header.alignment=WD_ALIGN_PARAGRAPH.RIGHT
footer=section.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
footer.add_run('Page ')
for field,tail in [('PAGE',' of '),('NUMPAGES','')]:
    element=OxmlElement('w:fldSimple');element.set(qn('w:instr'),field);footer._p.append(element);footer.add_run(tail)
setting=OxmlElement('w:updateFields');setting.set(qn('w:val'),'true');doc.settings.element.append(setting)

def add_image(block):
    path=ROOT/'public'/block['src'].lstrip('/')
    if not path.exists():raise FileNotFoundError(path)
    image=Image.open(path);width=6.5;height=width*image.height/image.width
    if height>4.65:width*=4.65/height
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.keep_with_next=True
    shape=p.add_run().add_picture(str(path),width=Inches(width));shape._inline.docPr.set('descr',block['alt'])
    cap=doc.add_paragraph(block['caption'],'Caption');cap.paragraph_format.keep_with_next=False;cap.alignment=WD_ALIGN_PARAGRAPH.CENTER

doc.add_paragraph('Purchase New User Manual','Title')
doc.add_paragraph('Step-by-step staff and vendor operating handbook','Subtitle')
doc.add_paragraph('Reviewed 15 December 2026. Application: '+BASE_URL)
doc.add_paragraph('Use the named pages, role handoffs and checks in this guide to complete a purchase from indent to invoice and payment-voucher approval. This handbook covers Purchase new, not Purchase 2.')
doc.add_paragraph('24 actual application screenshots use demonstration data. Three workflow diagrams explain the standard indent route, procurement handoffs and the two finance approval passes. No production credentials or transactions are included.')
add_image({'src':'/help/purchase-new/images/flow-overview.png','alt':'Procurement overview','caption':'Start with a submitted indent; finish only after the separate payment-voucher approval.'})
doc.add_page_break();doc.add_paragraph('Contents','Heading 1')
doc.add_paragraph('Select a chapter title to jump to its procedure. Page links within chapters open the application after login.')
for s in DOCUMENT['sections']:
    p=doc.add_paragraph();p.paragraph_format.space_after=Pt(3);p.paragraph_format.line_spacing=1.0
    hyperlink(p,s['title'],anchor=s['id'].replace('-','_'))
doc.add_page_break()

def add_table(rows):
    cols=len(rows[0]);tab=doc.add_table(rows=1,cols=cols);tab.autofit=False
    widths=([2.05,4.45] if cols==2 else [1.3,3.4,1.8])
    for i,w in enumerate(widths):tab.columns[i].width=Inches(w)
    for ri,row in enumerate(rows):
        cells=tab.rows[0].cells if ri==0 else tab.add_row().cells
        for ci,value in enumerate(row):
            cells[ci].width=Inches(widths[ci]);p=cells[ci].paragraphs[0]
            p.paragraph_format.line_spacing=1.0;p.paragraph_format.space_after=Pt(2.5)
            if str(value).startswith('/'):hyperlink(p,str(value),url=BASE_URL+str(value))
            else:p.add_run(str(value))
            for r in p.runs:r.font.name='Times New Roman';r.font.size=Pt(10.5);r.bold=ri==0
            tcpr=cells[ci]._tc.get_or_add_tcPr();borders=OxmlElement('w:tcBorders')
            for edge in ['top','left','bottom','right']:
                b=OxmlElement('w:'+edge);b.set(qn('w:val'),'single');b.set(qn('w:sz'),'4');b.set(qn('w:color'),'D9D9D9');borders.append(b)
            tcpr.append(borders)
            if ri==0:
                shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'F0F2F4');tcpr.append(shade);p.paragraph_format.keep_with_next=True
        pr=tab.rows[ri]._tr.get_or_add_trPr();nosplit=OxmlElement('w:cantSplit');pr.append(nosplit)
        if ri==0:
            repeat=OxmlElement('w:tblHeader');repeat.set(qn('w:val'),'true');pr.append(repeat)
    doc.add_paragraph().paragraph_format.space_after=Pt(0)

for n,s in enumerate(DOCUMENT['sections'],1):
    p=doc.add_paragraph(s['title'],'Heading 1');bookmark(p,s['id'].replace('-','_'),n)
    for block in s['blocks']:
        kind=block['type']
        if kind=='text':doc.add_paragraph(block['text'])
        elif kind=='heading':doc.add_paragraph(block['text'],'Heading 2')
        elif kind=='link':
            p=doc.add_paragraph();hyperlink(p,block['text'],url=BASE_URL+block['path']);p.paragraph_format.space_after=Pt(5)
        elif kind=='steps':
            doc.add_paragraph('Procedure','Heading 2')
            for i,value in enumerate(block['items'],1):
                p=doc.add_paragraph(style='List Number');p.add_run(value)
                # A new concrete numbering instance starts each procedure at 1.
                if i==1:
                    numroot=doc.part.numbering_part.element;abstract=OxmlElement('w:abstractNum');aid=200+n
                    abstract.set(qn('w:abstractNumId'),str(aid));lvl=OxmlElement('w:lvl');lvl.set(qn('w:ilvl'),'0')
                    for tag,val in [('start','1'),('numFmt','decimal'),('lvlText','%1.'),('lvlJc','left')]:
                        element=OxmlElement('w:'+tag);element.set(qn('w:val'),val);lvl.append(element)
                    abstract.append(lvl);numroot.append(abstract);num=OxmlElement('w:num');num.set(qn('w:numId'),str(aid));ref=OxmlElement('w:abstractNumId');ref.set(qn('w:val'),str(aid));num.append(ref);numroot.append(num)
                props=p._p.get_or_add_pPr();number=OxmlElement('w:numPr');ilvl=OxmlElement('w:ilvl');ilvl.set(qn('w:val'),'0');numid=OxmlElement('w:numId');numid.set(qn('w:val'),str(200+n));number.append(ilvl);number.append(numid);props.append(number)
        elif kind=='table':add_table(block['rows'])
        elif kind=='image':add_image(block)

WORD.parent.mkdir(parents=True,exist_ok=True);doc.save(WORD)
(ROOT/'src/help/purchaseNew.json').write_text(json.dumps(DOCUMENT,ensure_ascii=False,indent=2)+'\n')
report={'sections':len(DOCUMENT['sections']),'screenshots':24,'workflow_diagrams':3,'words':sum(len(str(b.get('text','')).split())+sum(len(str(v).split()) for v in b.get('items',[]))+sum(len(str(c).split()) for row in b.get('rows',[]) for c in row) for s in DOCUMENT['sections'] for b in s['blocks']),'word_file':str(WORD)}
(ROOT/'public/help/purchase-new/build-summary.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
