from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import face, health

app = FastAPI(
    title="Face Recognition Service",
    description="Microservice for face detection, liveness checks, and face verification",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(face.router)
app.include_router(health.router)

@app.get("/")
def read_root():
    return {
        "service": "Face Recognition Service",
        "version": "1.0.0",
        "status": "running"
    }
