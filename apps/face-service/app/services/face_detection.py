import face_recognition
import numpy as np
import cv2
from typing import List, Tuple

class FaceDetectionService:
    def detect_faces(self, image: np.ndarray) -> Tuple[bool, int, List]:
        face_locations = face_recognition.face_locations(image)
        detected = len(face_locations) > 0
        face_count = len(face_locations)
        return detected, face_count, face_locations
    
    def generate_embedding(self, image: np.ndarray) -> np.ndarray:
        face_encodings = face_recognition.face_encodings(image)
        if len(face_encodings) == 0:
            raise ValueError("No face detected in image")
        return face_encodings[0]
    
    def compare_faces(self, known_embedding: np.ndarray, unknown_embedding: np.ndarray, tolerance: float = 0.6) -> Tuple[bool, float]:
        distance = face_recognition.face_distance([known_embedding], unknown_embedding)[0]
        matched = distance <= tolerance
        confidence = 1.0 - distance
        return matched, confidence

face_detection_service = FaceDetectionService()
