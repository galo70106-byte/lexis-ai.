
import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from openai import OpenAI

app = FastAPI(title="Lexis AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)


class ChatRequest(BaseModel):
    personality: str = Field(
        default="Eres Lexis, una IA útil, clara y amable.",
        max_length=3000
    )
    memory: str = Field(default="", max_length=3000)
    messages: list[Message] = Field(min_length=1, max_length=16)


@app.get("/health")
def health():
    return {"status": "ok", "name": "Lexis AI"}


@app.post("/chat")
def chat(data: ChatRequest):
    key = os.getenv("OPENAI_API_KEY")

    if not key:
        raise HTTPException(
            status_code=503,
            detail="El servidor aún no tiene configurada la clave API."
        )

    instructions = (
        data.personality.strip()
        or "Eres Lexis, una IA clara y amable."
    )

    instructions += (
        "\nResponde en el idioma del usuario. "
        "Sé honesta y no digas que guardaste datos "
        "permanentemente si no es cierto."
    )

    if data.memory.strip():
        instructions += (
            "\nMemoria proporcionada por el usuario:\n"
            + data.memory.strip()
        )

    try:
        client = OpenAI(api_key=key)

        result = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
            instructions=instructions,
            input=[
                {"role": m.role, "content": m.content}
                for m in data.messages
            ],
            max_output_tokens=900
        )

        return {"reply": result.output_text}

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"No se pudo completar la respuesta ({type(exc).__name__})."
        )
      
