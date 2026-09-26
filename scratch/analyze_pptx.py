import zipfile
import xml.etree.ElementTree as ET
import os
import glob

pptx_files = [
    r"c:\Users\ADMIN\Documents\Taxonomy\botany-website\Brugmansia\arborea\Brugmansia arborea.pptx",
    r"c:\Users\ADMIN\Documents\Taxonomy\botany-website\Brugmansia\Brugmansia savolens\selected\brigmansia.pptx",
    r"c:\Users\ADMIN\Documents\Taxonomy\botany-website\Portal\leucoxylon\Vitex leucoxylon  L.pptx"
]

for pptx_path in pptx_files:
    if not os.path.exists(pptx_path):
        print(f"NOT FOUND: {pptx_path}")
        continue
    print(f"\n==========================================")
    print(f"ANALYZING: {os.path.basename(pptx_path)}")
    print(f"==========================================")
    
    with zipfile.ZipFile(pptx_path, 'r') as z:
        # Find slide xmls
        slide_files = [f for f in z.namelist() if f.startswith('ppt/slides/slide') and f.endswith('.xml')]
        slide_files.sort(key=lambda x: int(''.join(filter(str.isdigit, os.path.basename(x)))))
        
        for slide in slide_files:
            slide_data = z.read(slide)
            root = ET.fromstring(slide_data)
            
            # Extract all text elements
            texts = [node.text for node in root.iter() if node.text and node.text.strip()]
            print(f"\n--- {slide} ---")
            print("Text content:", " | ".join(texts[:10]))
            
            # Check relationships for images
            rel_file = f"ppt/slides/_rels/{os.path.basename(slide)}.rels"
            if rel_file in z.namelist():
                rel_data = z.read(rel_file)
                rel_root = ET.fromstring(rel_data)
                for rel in rel_root.iter():
                    target = rel.attrib.get('Target', '')
                    if 'media' in target:
                        print(f"  Embedded media: {target}")
