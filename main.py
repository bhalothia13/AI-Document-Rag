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
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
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
# HEALTH CHECK
# =====================================================

@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "message": "AI Document Intelligence API is running"
    }


# =====================================================
# UPLOAD PDF
# =====================================================

@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):

    global vectorstore
    global file_name

    # -------------------------------------------------
    # CHECK FILE
    # -------------------------------------------------

    if not file.filename:

        raise HTTPException(
            status_code=400,
            detail="No file selected."
        )


    if not file.filename.lower().endswith(".pdf"):

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )


    temp_pdf_path = None


    try:

        # -------------------------------------------------
        # CREATE TEMPORARY PDF FILE
        # -------------------------------------------------

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".pdf"
        ) as temp_file:

            content = await file.read()

            if not content:

                raise HTTPException(
                    status_code=400,
                    detail="Uploaded PDF is empty."
                )

            temp_file.write(content)

            temp_pdf_path = temp_file.name


        # -------------------------------------------------
        # PROCESS PDF
        # -------------------------------------------------

        print("Processing PDF...")

        chunks = process_pdf(
            temp_pdf_path
        )


        if not chunks:

            raise HTTPException(
                status_code=400,
                detail="No text could be extracted from the PDF."
            )


        print(
            f"Total chunks: {len(chunks)}"
        )


        # -------------------------------------------------
        # CREATE FAISS VECTORSTORE
        # -------------------------------------------------

        print(
            "Creating FAISS vector database..."
        )

        vectorstore = create_vectorstore(
            chunks
        )


        # Save current filename

        file_name = file.filename


        print(
            "Vector database created successfully!"
        )


        # -------------------------------------------------
        # RESPONSE
        # -------------------------------------------------

        return {

            "success": True,

            "message":
                "Document processed successfully.",

            "file_name":
                file.filename,

            "chunks":
                len(chunks)

        }


    except HTTPException:

        raise


    except Exception as e:

        print(
            "UPLOAD ERROR:",
            repr(e)
        )

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


    finally:

        # -------------------------------------------------
        # DELETE TEMPORARY FILE
        # -------------------------------------------------

        if (
            temp_pdf_path
            and os.path.exists(temp_pdf_path)
        ):

            try:

                os.remove(
                    temp_pdf_path
                )

            except Exception as cleanup_error:

                print(
                    "TEMP FILE CLEANUP ERROR:",
                    cleanup_error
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


    # -------------------------------------------------
    # VALIDATE QUESTION
    # -------------------------------------------------

    question = request.question.strip()


    if not question:

        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )


    # -------------------------------------------------
    # CHECK VECTORSTORE
    # -------------------------------------------------

    if vectorstore is None:

        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF first."
        )


    # -------------------------------------------------
    # CHECK LLM
    # -------------------------------------------------

    if llm is None:

        raise HTTPException(
            status_code=503,
            detail="AI model is not ready yet."
        )


    try:

        print(
            "Question:",
            question
        )


        # -------------------------------------------------
        # ASK RAG PIPELINE
        # -------------------------------------------------

        response, docs = ask_question(
            vectorstore,
            llm,
            question
        )


        # -------------------------------------------------
        # CREATE SOURCES
        # -------------------------------------------------

        sources = []

        seen_sources = set()


        for doc in docs:

            metadata = doc.metadata or {}


            source = metadata.get(
                "source",
                "Unknown"
            )


            page = metadata.get(
                "page",
                None
            )


            # PyPDF page numbers normally start from 0

            if isinstance(page, int):

                page = page + 1


            source_name = os.path.basename(
                str(source)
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


        # -------------------------------------------------
        # RESPONSE
        # -------------------------------------------------

        return {

            "success": True,

            "question":
                question,

            "answer":
                str(response),

            "sources":
                sources

        }


    except Exception as e:

        print(
            "QUESTION ERROR:",
            repr(e)
        )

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
