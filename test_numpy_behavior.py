
import numpy as np
import os

arr = np.array([[1, 2, 3]], dtype=np.float32)
f = 'test_behavior.tmp'

if os.path.exists(f): os.remove(f)
if os.path.exists(f + '.npy'): os.remove(f + '.npy')

print(f"Saving to {f}...")
np.save(f, arr)

files = os.listdir('.')
print(f"Files in directory containing 'test_behavior': {[f for f in files if 'test_behavior' in f]}")
print(f"Does exact filename '{f}' exist? {os.path.exists(f)}")
print(f"Does '{f}.npy' exist? {os.path.exists(f + '.npy')}")

# Try to load using exact name
try:
    loaded = np.load(f)
    print(f"Successfully loaded {f}, length: {len(loaded)}")
except Exception as e:
    print(f"Failed to load {f}: {e}")

try:
    loaded = np.load(f + '.npy')
    print(f"Successfully loaded {f}.npy, length: {len(loaded)}")
except Exception as e:
    print(f"Failed to load {f}.npy: {e}")

# Cleanup
if os.path.exists(f): os.remove(f)
if os.path.exists(f + '.npy'): os.remove(f + '.npy')
