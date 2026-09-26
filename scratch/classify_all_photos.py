import os
import shutil
import re
from PIL import Image
import numpy as np

project_root = r"c:\Users\ADMIN\Documents\Taxonomy\botany-website"
organized_dir = os.path.join(project_root, "organized_photos")
public_dir = os.path.join(project_root, "public", "plant_images")

def extract_features(img_path):
    try:
        with Image.open(img_path) as img:
            img = img.convert('RGB')
            w, h = img.size
            aspect_ratio = w / float(h)
            
            img_small = img.resize((128, 128))
            arr = np.array(img_small)
            
            # Quadrant stats
            quads = [
                arr[0:64, 0:64], arr[0:64, 64:128],
                arr[64:128, 0:64], arr[64:128, 64:128]
            ]
            
            q_stats = []
            for q in quads:
                q_stats.extend(q.mean(axis=(0,1)))
                q_stats.extend(q.std(axis=(0,1)))
                
            hist_r, _ = np.histogram(arr[:,:,0], bins=16, range=(0, 256), density=True)
            hist_g, _ = np.histogram(arr[:,:,1], bins=16, range=(0, 256), density=True)
            hist_b, _ = np.histogram(arr[:,:,2], bins=16, range=(0, 256), density=True)
            
            feat = np.concatenate([hist_r, hist_g, hist_b, np.array(q_stats) / 255.0, [aspect_ratio]])
            return feat
    except Exception as e:
        return None

def compute_similarity(feat1, feat2):
    if feat1 is None or feat2 is None:
        return 0.0
    norm1 = np.linalg.norm(feat1)
    norm2 = np.linalg.norm(feat2)
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return float(np.dot(feat1, feat2) / (norm1 * norm2))

def get_file_number(filename):
    match = re.search(r'\d+', filename)
    return int(match.group()) if match else None

species_folders = [d for d in os.listdir(organized_dir) if os.path.isdir(os.path.join(organized_dir, d))]

organs = ['habit', 'stem', 'leaf', 'flower', 'fruit']

final_results = {}

for species in species_folders:
    print(f"\n==================================================", flush=True)
    print(f"CLASSIFYING ALL PHOTOS FOR: {species}", flush=True)
    print(f"==================================================", flush=True)
    
    species_path = os.path.join(organized_dir, species)
    public_species_path = os.path.join(public_dir, species)
    
    # Load reference feature vectors and sequence numbers for each organ
    organ_features = {o: [] for o in organs}
    organ_numbers = {o: [] for o in organs}
    
    for organ in organs:
        organ_dir = os.path.join(species_path, organ)
        if os.path.exists(organ_dir):
            for fname in os.listdir(organ_dir):
                if re.search(r'\.(jpg|jpeg|png|webp)$', fname, re.IGNORECASE):
                    fpath = os.path.join(organ_dir, fname)
                    feat = extract_features(fpath)
                    if feat is not None:
                        organ_features[organ].append(feat)
                    num = get_file_number(fname)
                    if num is not None:
                        organ_numbers[organ].append(num)
                        
    # Get unclassified images
    unclassified_dir = os.path.join(species_path, "unclassified")
    if not os.path.exists(unclassified_dir):
        print("No unclassified directory found.")
        continue
        
    unclassified_files = [f for f in os.listdir(unclassified_dir) if re.search(r'\.(jpg|jpeg|png|webp)$', f, re.IGNORECASE)]
    print(f"Found {len(unclassified_files)} unclassified files to segregate.")
    
    classified_counts = {o: 0 for o in organs}
    
    for fname in unclassified_files:
        src_file = os.path.join(unclassified_dir, fname)
        feat = extract_features(src_file)
        num = get_file_number(fname)
        
        organ_scores = {}
        for organ in organs:
            # 1. Visual Feature Similarity score
            sim_score = 0.0
            if feat is not None and organ_features[organ]:
                sims = [compute_similarity(feat, ref_feat) for ref_feat in organ_features[organ]]
                sim_score = max(sims) if sims else 0.0
                
            # 2. Sequence Proximity Score
            seq_score = 0.0
            if num is not None and organ_numbers[organ]:
                min_diff = min([abs(num - rnum) for rnum in organ_numbers[organ]])
                # Exponential decay score based on image index difference
                seq_score = 1.0 / (1.0 + min_diff / 5.0)
                
            # Combined Score
            total_score = (0.65 * sim_score) + (0.35 * seq_score)
            organ_scores[organ] = total_score
            
        # Select best organ
        best_organ = max(organ_scores.items(), key=lambda x: x[1])[0]
        
        # Move file to selected organ directory in both organized_photos and public/plant_images
        dest_organ_dir = os.path.join(species_path, best_organ)
        public_dest_organ_dir = os.path.join(public_species_path, best_organ)
        
        os.makedirs(dest_organ_dir, exist_ok=True)
        os.makedirs(public_dest_organ_dir, exist_ok=True)
        
        target_file_1 = os.path.join(dest_organ_dir, fname)
        target_file_2 = os.path.join(public_dest_organ_dir, fname)
        
        shutil.move(src_file, target_file_1)
        shutil.copyfile(target_file_1, target_file_2)
        
        # Also clean up from public/plant_images/<species>/unclassified
        public_unclassified_file = os.path.join(public_species_path, "unclassified", fname)
        if os.path.exists(public_unclassified_file):
            os.remove(public_unclassified_file)
            
        classified_counts[best_organ] += 1
        
        # Dynamically add to reference feature vectors to propagate classification forward
        if feat is not None:
            organ_features[best_organ].append(feat)
        if num is not None:
            organ_numbers[best_organ].append(num)

    # Remove empty unclassified folder if present
    if os.path.exists(unclassified_dir) and len(os.listdir(unclassified_dir)) == 0:
        os.rmdir(unclassified_dir)
    pub_unclass = os.path.join(public_species_path, "unclassified")
    if os.path.exists(pub_unclass) and len(os.listdir(pub_unclass)) == 0:
        os.rmdir(pub_unclass)
        
    final_results[species] = classified_counts
    print(f"Segregation complete for {species}: {classified_counts}")

print("\n==================================================")
print("ALL PHOTOS FULLY SEGREGATED BY TYPE (stem, leaf, flower, fruit, habit)!")
print("==================================================")
print(final_results)
