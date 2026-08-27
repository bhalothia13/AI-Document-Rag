// ============================================================
// AI DOCUMENT INTELLIGENCE - script.js
// Frontend: Vercel
// Backend: FastAPI running locally + Cloudflare Tunnel
// ============================================================


// ============================================================
// 1. FASTAPI BACKEND URL
// ============================================================

const API_URL =
    "https://collectors-retrieved-standards-bow.trycloudflare.com";


// ============================================================
// 2. GET HTML ELEMENTS
// ============================================================

const uploadForm = document.getElementById("uploadForm");
const fileInput = document.getElementById("fileInput");
const uploadButton = document.getElementById("uploadButton");

const uploadMessage =
    document.getElementById("uploadMessage");

const documentName =
    document.getElementById("documentName");

const chatForm =
    document.getElementById("chatForm");

const questionInput =
    document.getElementById("questionInput");

const sendButton =
    document.getElementById("sendButton");

const chatMessages =
    document.getElementById("chatMessages");

const systemStatus =
    document.getElementById("systemStatus");


// ============================================================
// 3. BACKEND RESPONSE HANDLER
// ============================================================

async function handleResponse(response) {

    const text = await response.text();

    console.log("Backend status:", response.status);
    console.log("Backend response:", text);


    let data = null;


    // Try to parse JSON
    if (text) {

        try {

            data = JSON.parse(text);

        } catch (error) {

            console.error(
                "Invalid JSON received from backend:",
                text
            );

            throw new Error(
                `Backend returned an invalid response (${response.status}).`
            );
        }
    }


    // Handle HTTP errors
    if (!response.ok) {

        throw new Error(
            data?.detail ||
            data?.message ||
            `Backend error: ${response.status}`
        );
    }


    return data || {};
}


// ============================================================
// 4. UPLOAD PDF
// ============================================================

if (uploadForm) {

    uploadForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            // Get selected file
            const file =
                fileInput?.files?.[0];


            // No file selected
            if (!file) {

                showUploadError(
                    "Please select a PDF file."
                );

                return;
            }


            // Check extension
            if (
                !file.name
                    .toLowerCase()
                    .endsWith(".pdf")
            ) {

                showUploadError(
                    "Only PDF files are allowed."
                );

                return;
            }


            // Check MIME type when available
            if (
                file.type &&
                file.type !== "application/pdf"
            ) {

                showUploadError(
                    "Please select a valid PDF file."
                );

                return;
            }


            // Create FormData
            const formData =
                new FormData();


            formData.append(
                "file",
                file
            );


            // Loading state
            if (uploadButton) {

                uploadButton.disabled = true;

                uploadButton.innerHTML =
                    "⏳ Processing...";
            }


            if (uploadMessage) {

                uploadMessage.innerHTML =
                    `
                    <div class="success-message">
                        📄 Processing your document...
                    </div>
                    `;
            }


            if (systemStatus) {

                systemStatus.innerHTML =
                    `
                    <span class="status-dot"></span>
                    Processing...
                    `;
            }


            try {

                console.log(
                    "Uploading to:",
                    `${API_URL}/upload`
                );


                // IMPORTANT:
                // No Content-Type header here.
                // Browser automatically sets multipart/form-data boundary.
                const response =
                    await fetch(
                        `${API_URL}/upload`,
                        {
                            method: "POST",
                            body: formData
                        }
                    );


                const data =
                    await handleResponse(
                        response
                    );


                console.log(
                    "Upload successful:",
                    data
                );


                // Get filename
                const uploadedFileName =
                    data.file_name ||
                    data.filename ||
                    file.name;


                // Get chunks
                const chunks =
                    data.chunks ||
                    data.chunk_count ||
                    0;


                // Update document name
                if (documentName) {

                    documentName.innerHTML =
                        `
                        📄 ${escapeHTML(
                            uploadedFileName
                        )}
                        `;
                }


                // Success message
                if (uploadMessage) {

                    uploadMessage.innerHTML =
                        `
                        <div class="success-message">
                            ✅ Document processed successfully!
                            <br>
                            📑 ${chunks} chunks created.
                        </div>
                        `;
                }


                // Status
                if (systemStatus) {

                    systemStatus.innerHTML =
                        `
                        <span class="status-dot"></span>
                        Document Ready
                        `;
                }


                // Clear previous chat
                if (chatMessages) {

                    chatMessages.innerHTML = "";


                    addAssistantMessage(
                        `
                        Your document is ready! 🎉
                        <br><br>
                        You can now ask questions about
                        <strong>
                            ${escapeHTML(
                                uploadedFileName
                            )}
                        </strong>.
                        `
                    );
                }

            }

            catch (error) {

                console.error(
                    "UPLOAD ERROR:",
                    error
                );


                showUploadError(
                    error.message
                );


                if (systemStatus) {

                    systemStatus.innerHTML =
                        `
                        <span class="status-dot"></span>
                        Error
                        `;
                }
            }

            finally {

                if (uploadButton) {

                    uploadButton.disabled = false;

                    uploadButton.innerHTML =
                        "🚀 Process Document";
                }
            }
        }
    );
}


// ============================================================
// 5. ASK QUESTION
// ============================================================

if (chatForm) {

    chatForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const question =
                questionInput?.value?.trim();


            // Empty question
            if (!question) {
                return;
            }


            // Show user message
            addUserMessage(
                question
            );


            // Clear input
            questionInput.value = "";


            // Disable controls
            questionInput.disabled = true;


            if (sendButton) {
                sendButton.disabled = true;
            }


            // Loading message
            const loadingMessage =
                addAssistantMessage(
                    "🔎 Searching your document..."
                );


            try {

                console.log(
                    "Asking:",
                    `${API_URL}/ask`
                );


                const response =
                    await fetch(
                        `${API_URL}/ask`,
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({
                                question: question
                            })
                        }
                    );


                const data =
                    await handleResponse(
                        response
                    );


                console.log(
                    "Answer received:",
                    data
                );


                // Remove loading message
                if (loadingMessage) {

                    loadingMessage.remove();
                }


                // Get answer
                const answer =
                    data.answer ||
                    data.response ||
                    data.result ||
                    "No answer was returned by the backend.";


                // Show answer
                addAssistantMessage(
                    formatAnswer(answer)
                );


                // Show sources
                if (
                    Array.isArray(
                        data.sources
                    ) &&
                    data.sources.length > 0
                ) {

                    addSources(
                        data.sources
                    );
                }

            }

            catch (error) {

                console.error(
                    "QUESTION ERROR:",
                    error
                );


                // Remove loading
                if (loadingMessage) {

                    loadingMessage.remove();
                }


                // Show error
                addAssistantMessage(
                    `
                    ❌ ${escapeHTML(
                        error.message
                    )}
                    `
                );
            }

            finally {

                // Enable controls
                questionInput.disabled = false;


                if (sendButton) {

                    sendButton.disabled = false;
                }


                questionInput.focus();
            }
        }
    );
}


// ============================================================
// 6. USER MESSAGE
// ============================================================

function addUserMessage(message) {

    if (!chatMessages) {
        return;
    }


    removeEmptyChat();


    const messageDiv =
        document.createElement("div");


    messageDiv.className =
        "message user";


    messageDiv.innerHTML =
        `
        <div class="message-content">
            ${escapeHTML(message)}
        </div>
        `;


    chatMessages.appendChild(
        messageDiv
    );


    scrollChat();
}


// ============================================================
// 7. ASSISTANT MESSAGE
// ============================================================

function addAssistantMessage(message) {

    if (!chatMessages) {

        return null;
    }


    removeEmptyChat();


    const messageDiv =
        document.createElement("div");


    messageDiv.className =
        "message assistant";


    messageDiv.innerHTML =
        `
        <div class="message-content">
            ${message}
        </div>
        `;


    chatMessages.appendChild(
        messageDiv
    );


    scrollChat();


    return messageDiv;
}


// ============================================================
// 8. SOURCES
// ============================================================

function addSources(sources) {

    if (!chatMessages) {
        return;
    }


    const sourceDiv =
        document.createElement("div");


    sourceDiv.className =
        "message assistant";


    let html =
        `
        <div class="message-content">
            <strong>📚 Sources</strong>
            <br><br>
        `;


    sources.forEach(
        function (source) {

            // Handle different possible backend formats
            if (
                typeof source === "string"
            ) {

                html +=
                    `
                    📄 ${escapeHTML(
                        source
                    )}
                    <br>
                    `;

                return;
            }


            const file =
                source.file ||
                source.filename ||
                source.source ||
                "Unknown document";


            const page =
                source.page !== undefined &&
                source.page !== null
                    ? ` — Page ${source.page}`
                    : "";


            html +=
                `
                📄 ${escapeHTML(file)}
                ${escapeHTML(page)}
                <br>
                `;
        }
    );


    html +=
        `
        </div>
        `;


    sourceDiv.innerHTML =
        html;


    chatMessages.appendChild(
        sourceDiv
    );


    scrollChat();
}


// ============================================================
// 9. REMOVE EMPTY CHAT
// ============================================================

function removeEmptyChat() {

    const emptyChat =
        document.getElementById(
            "emptyChat"
        );


    if (emptyChat) {

        emptyChat.remove();
    }
}


// ============================================================
// 10. UPLOAD ERROR
// ============================================================

function showUploadError(message) {

    if (!uploadMessage) {
        return;
    }


    uploadMessage.innerHTML =
        `
        <div class="error-message">
            ❌ ${escapeHTML(message)}
        </div>
        `;
}


// ============================================================
// 11. SCROLL CHAT
// ============================================================

function scrollChat() {

    if (!chatMessages) {
        return;
    }


    chatMessages.scrollTop =
        chatMessages.scrollHeight;
}


// ============================================================
// 12. ESCAPE HTML
// ============================================================

function escapeHTML(value) {

    const div =
        document.createElement("div");


    div.textContent =
        value === null ||
        value === undefined
            ? ""
            : String(value);


    return div.innerHTML;
}


// ============================================================
// 13. FORMAT ANSWER
// ============================================================

function formatAnswer(answer) {

    return escapeHTML(
        answer
    )
    .replace(
        /\n/g,
        "<br>"
    );
}


// ============================================================
// 14. TEST BACKEND CONNECTION
// ============================================================

async function testBackend() {

    try {

        console.log(
            "Testing FastAPI backend..."
        );


        const response =
            await fetch(
                `${API_URL}/docs`,
                {
                    method: "GET"
                }
            );


        if (response.ok) {

            console.log(
                "✅ FastAPI backend is connected."
            );


            if (systemStatus) {

                systemStatus.innerHTML =
                    `
                    <span class="status-dot"></span>
                    Backend Connected
                    `;
            }


            return true;
        }


        console.error(
            "Backend returned:",
            response.status
        );

    }

    catch (error) {

        console.error(
            "❌ Cannot connect to FastAPI:",
            error
        );


        if (systemStatus) {

            systemStatus.innerHTML =
                `
                <span class="status-dot"></span>
                Backend Offline
                `;
        }
    }


    return false;
}


// ============================================================
// 15. START BACKEND TEST
// ============================================================

testBackend();
