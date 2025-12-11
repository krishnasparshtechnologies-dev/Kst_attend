import base64
import numpy as np
import cv2
from PIL import Image
import io

def base64_to_image(base64_string: str) -> np.ndarray:
    if ',' in base64_string:
        base64_string = base64_string.split(',')[1]
    
    image_data = base64.b64decode(base64_string)
    image = Image.open(io.BytesIO(image_data))
    image_rgb = image.convert('RGB')
    return np.array(image_rgb)

def image_to_bytes(image: np.ndarray) -> bytes:
    pil_image = Image.fromarray(image)
    buffer = io.BytesIO()
    pil_image.save(buffer, format='JPEG')
    return buffer.getvalue()

def bytes_to_image(image_bytes: bytes) -> np.ndarray:
    image = Image.open(io.BytesIO(image_bytes))
    return np.array(image)
