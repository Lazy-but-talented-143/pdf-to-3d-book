import os

def make_pdf(filename, num_pages, landscape=False):
    w, h = (792, 612) if landscape else (612, 792)
    objects = []
    
    # 1: Catalog
    objects.append('<< /Type /Catalog /Pages 2 0 R >>')
    # 2: Pages placeholder
    objects.append('')
    
    page_objs = []
    for i in range(num_pages):
        page_id = 3 + i * 2
        content_id = page_id + 1
        page_objs.append(f'{page_id} 0 R')
        
        text = f'Page {i+1} of {num_pages}'
        stream = f'BT /F1 32 Tf 50 {h-80} Td ({text}) Tj ET'
        content_str = f'<< /Length {len(stream)} >>\nstream\n{stream}\nendstream'
        
        page_str = f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {w} {h}] /Contents {content_id} 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >>'
        objects.append(page_str)
        objects.append(content_str)
        
    kids_str = ' '.join(page_objs)
    objects[1] = f'<< /Type /Pages /Kids [{kids_str}] /Count {num_pages} >>'
    
    with open(filename, 'wb') as f:
        f.write(b'%PDF-1.4\n')
        xref = [0]
        offset = len(b'%PDF-1.4\n')
        for i, obj in enumerate(objects):
            xref.append(offset)
            obj_bytes = f'{i+1} 0 obj\n{obj}\nendobj\n'.encode('latin1')
            f.write(obj_bytes)
            offset += len(obj_bytes)
            
        xref_offset = offset
        f.write(b'xref\n')
        f.write(f'0 {len(xref)}\n'.encode('latin1'))
        f.write(b'0000000000 65535 f \n')
        for x in xref[1:]:
            f.write(f'{x:010d} 00000 n \n'.encode('latin1'))
        f.write(b'trailer\n')
        f.write(f'<< /Size {len(xref)} /Root 1 0 R >>\n'.encode('latin1'))
        f.write(b'startxref\n')
        f.write(f'{xref_offset}\n%%EOF\n'.encode('latin1'))

test_dir = 'C:/Users/jalas/.gemini/antigravity/scratch/pdf-to-3d-book/public/tests'
os.makedirs(test_dir, exist_ok=True)
make_pdf(os.path.join(test_dir, 'test_1page.pdf'), 1)
make_pdf(os.path.join(test_dir, 'test_2page.pdf'), 2)
make_pdf(os.path.join(test_dir, 'test_odd_5page.pdf'), 5)
make_pdf(os.path.join(test_dir, 'test_even_20page.pdf'), 20)
make_pdf(os.path.join(test_dir, 'test_landscape.pdf'), 4, landscape=True)

# Corrupted PDF
with open(os.path.join(test_dir, 'test_corrupted.pdf'), 'wb') as f:
    f.write(b'%PDF-1.4 this is completely corrupted binary garbage')

# Empty PDF
with open(os.path.join(test_dir, 'test_empty.pdf'), 'wb') as f:
    pass

print('Created test PDFs successfully in', test_dir)

