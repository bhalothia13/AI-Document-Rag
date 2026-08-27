import os
import tempfile

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from document_processor import process_pdf
from rag_pipeline import (
    create_vectorstore,
    load_llm,
    ask_question
)


# =====================================================
# FASTAPI APP
# =====================================================

app = FastAPI(
    title="AI Document Intelligence API"
)


# =====================================================
# CORS
# =====================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# =====================================================
# GLOBAL VARIABLES
# =====================================================

vectorstore = None
llm = None
file_name = None


# =====================================================
# LOAD LLM
# =====================================================

@app.on_event("startup")
def startup_event():

    global llm

    print("Loading Hugging Face model...")

    llm = load_llm()

    print("Model loaded successfully!")


# =====================================================
# UPLOAD PDF
# =====================================================

@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):

    global vectorstore
    global file_name

    if not file.filename.lower().endswith(".pdf"):

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )


    temp_pdf_path = None


    try:

        # ---------------------------------------------
        # CREATE TEMP FILE
        # ---------------------------------------------

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".pdf"
        ) as temp_file:

            content = await file.read()

            temp_file.write(content)

            temp_pdf_path = temp_file.name


        # ---------------------------------------------
        # PROCESS PDF
        # ---------------------------------------------

        print("Processing PDF...")

        chunks = process_pdf(
            temp_pdf_path
        )

        print(
            f"Total chunks: {len(chunks)}"
        )


        # ---------------------------------------------
        # CREATE VECTORSTORE
        # ---------------------------------------------

        print(
            "Creating FAISS vector database..."
        )

        vectorstore = create_vectorstore(
            chunks
        )


        file_name = file.filename


        return {

            "success": True,

            "message":
                "Document processed successfully.",

            "file_name":
                file.filename,

            "chunks":
                len(chunks)

        }


    except Exception as e:

        print("UPLOAD ERROR:", e)

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


    finally:

        if (
            temp_pdf_path
            and os.path.exists(temp_pdf_path)
        ):

            os.remove(
                temp_pdf_path
            )


# =====================================================
# QUESTION MODEL
# =====================================================

class QuestionRequest(BaseModel):

    question: str


# =====================================================
# ASK QUESTION
# =====================================================

@app.post("/ask")
async def ask_document_question(
    request: QuestionRequest
):

    global vectorstore
    global llm


    if vectorstore is None:

        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF first."
        )


    try:

        response, docs = ask_question(
            vectorstore,
            llm,
            request.question
        )


        sources = []

        seen_sources = set()


        for doc in docs:

            source = doc.metadata.get(
                "source",
                "Unknown"
            )

            page = doc.metadata.get(
                "page",
                None
            )


            if isinstance(page, int):

                page = page + 1


            source_name = os.path.basename(
                source
            )


            source_key = (
                source_name,
                page
            )


            if source_key not in seen_sources:

                sources.append({

                    "file":
                        source_name,

                    "page":
                        page

                })

                seen_sources.add(
                    source_key
                )


        return {

            "success": True,

            "question":
                request.question,

            "answer":
                response,

            "sources":
                sources

        }


    except Exception as e:

        print("QUESTION ERROR:", e)

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =====================================================
# SERVE FRONTEND
# =====================================================

app.mount(
    "/",
    StaticFiles(
        directory="frontend",
        html=True
    ),
    name="frontend"
)