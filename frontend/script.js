// ==========================================
// FASTAPI BACKEND URL
// ==========================================

// Cloudflare Tunnel URL
const API_URL =
    "https://clara-treaty-indiana-permalink.trycloudflare.com";


// ==========================================
// GET HTML ELEMENTS
// ==========================================

const uploadForm =
    document.getElementById("uploadForm");

const fileInput =
    document.getElementById("fileInput");

const status =
    document.getElementById("status");

const chatForm =
    document.getElementById("chatForm");

const questionInput =
    document.getElementById("questionInput");

const chatMessages =
    document.getElementById("chatMessages");


// ==========================================
// HELPER FUNCTION
// HANDLE BACKEND RESPONSE
// ==========================================

async function handleResponse(response) {

    const contentType =
        response.headers.get("content-type") || "";

    const responseText =
        await response.text();


    console.log(
        "Response Status:",
        response.status
    );

    console.log(
        "Response Content-Type:",
        contentType
    );

    console.log(
        "Response:",
        responseText
    );


    // ======================================
    // CHECK JSON RESPONSE
    // ======================================

    if (
        contentType.includes("application/json")
    ) {

        try {

            const data =
                JSON.parse(responseText);


            if (!response.ok) {

                throw new Error(
                    data.detail ||
                    data.message ||
                    "Backend request failed."
                );

            }


            return data;

        }

        catch (error) {

            throw new Error(
                "Backend returned invalid JSON."
            );

        }

    }


    // ======================================
    // BACKEND RETURNED HTML / TEXT
    // ======================================

    if (!response.ok) {

        throw new Error(
            `Backend error (${response.status}): ${responseText.substring(0, 200)}`
        );

    }


    throw new Error(
        `Backend returned non-JSON response: ${responseText.substring(0, 200)}`
    );

}


// ==========================================
// UPLOAD PDF
// ==========================================

uploadForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        // ==================================
        // GET SELECTED FILE
        // ==================================

        const file =
            fileInput.files[0];


        if (!file) {

            status.innerText =
                "Please select a PDF.";

            return;

        }


        // ==================================
        // CHECK PDF
        // ==================================

        if (
            !file.name
                .toLowerCase()
                .endsWith(".pdf")
        ) {

            status.innerText =
                "❌ Only PDF files are allowed.";

            return;

        }


        // ==================================
        // CREATE FORM DATA
        // ==================================

        const formData =
            new FormData();


        formData.append(
            "file",
            file
        );


        // ==================================
        // SHOW STATUS
        // ==================================

        status.innerText =
            "📄 Processing document...";


        try {

            // ==================================
            // SEND PDF TO FASTAPI
            // ==================================

            const response =
                await fetch(
                    `${API_URL}/upload`,
                    {
                        method: "POST",
                        body: formData
                    }
                );


            // ==================================
            // HANDLE RESPONSE
            // ==================================

            const data =
                await handleResponse(
                    response
                );


            // ==================================
            // SUCCESS
            // ==================================

            status.innerText =
                `✅ ${data.file_name} processed successfully. ${data.chunks} chunks created.`;


        }

        catch (error) {

            console.error(
                "UPLOAD ERROR:",
                error
            );


            status.innerText =
                `❌ ${error.message}`;

        }

    }
);


// ==========================================
// ASK QUESTION
// ==========================================

chatForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        // ==================================
        // GET QUESTION
        // ==================================

        const question =
            questionInput.value.trim();


        if (!question) {

            return;

        }


        // ==================================
        // ADD USER MESSAGE
        // ==================================

        addMessage(
            question,
            "user"
        );


        // ==================================
        // CLEAR INPUT
        // ==================================

        questionInput.value =
            "";


        // ==================================
        // ADD LOADING MESSAGE
        // ==================================

        addMessage(
            "🔎 Searching your document...",
            "assistant"
        );


        try {

            // ==================================
            // SEND QUESTION TO FASTAPI
            // ==================================

            const response =
                await fetch(
                    `${API_URL}/ask`,
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json"

                        },

                        body:
                            JSON.stringify({

                                question:
                                    question

                            })

                    }
                );


            // ==================================
            // HANDLE RESPONSE
            // ==================================

            const data =
                await handleResponse(
                    response
                );


            // ==================================
            // REMOVE LOADING MESSAGE
            // ==================================

            if (
                chatMessages.lastElementChild
            ) {

                chatMessages
                    .lastElementChild
                    .remove();

            }


            // ==================================
            // ADD AI ANSWER
            // ==================================

            addMessage(
                data.answer,
                "assistant"
            );


            // ==================================
            // ADD SOURCES
            // ==================================

            if (
                data.sources &&
                data.sources.length > 0
            ) {

                let sourceText =
                    "<br><strong>📚 Sources</strong><br>";


                data.sources.forEach(
                    function (source) {

                        sourceText +=
                            `📄 ${source.file} — Page ${source.page}<br>`;

                    }
                );


                addMessage(
                    sourceText,
                    "assistant"
                );

            }


        }

        catch (error) {

            console.error(
                "QUESTION ERROR:",
                error
            );


            // ==================================
            // REMOVE LOADING MESSAGE
            // ==================================

            if (
                chatMessages.lastElementChild
            ) {

                chatMessages
                    .lastElementChild
                    .remove();

            }


            // ==================================
            // SHOW ERROR
            // ==================================

            addMessage(
                `❌ ${error.message}`,
                "assistant"
            );

        }

    }
);


// ==========================================
// ADD CHAT MESSAGE
// ==========================================

function addMessage(
    message,
    role
) {

    const messageDiv =
        document.createElement("div");


    // ======================================
    // MESSAGE CLASS
    // ======================================

    messageDiv.className =
        `message ${role}`;


    // ======================================
    // ADD MESSAGE
    // ======================================

    messageDiv.innerHTML =
        message;


    // ======================================
    // APPEND MESSAGE
    // ======================================

    chatMessages.appendChild(
        messageDiv
    );


    // ======================================
    // AUTO SCROLL
    // ======================================

    chatMessages.scrollTop =
        chatMessages.scrollHeight;

}
