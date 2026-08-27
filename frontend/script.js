// ==========================================
// FASTAPI BACKEND URL
// ==========================================

const API_URL = "https://clara-treaty-indiana-permalink.trycloudflare.com";

// ==========================================
// GET HTML ELEMENTS
// ==========================================

const uploadForm = document.getElementById("uploadForm");

const fileInput = document.getElementById("fileInput");

const status = document.getElementById("status");

const chatForm = document.getElementById("chatForm");

const questionInput = document.getElementById("questionInput");

const chatMessages = document.getElementById("chatMessages");


// ==========================================
// UPLOAD PDF
// ==========================================

uploadForm.addEventListener("submit", async function (event) {

    event.preventDefault();


    const file = fileInput.files[0];


    if (!file) {

        status.innerText =
            "Please select a PDF.";

        return;
    }


    const formData = new FormData();

    formData.append(
        "file",
        file
    );


    status.innerText =
        "📄 Processing document...";


    try {

        const response = await fetch(
            `${API_URL}/upload`,
            {
                method: "POST",
                body: formData
            }
        );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail || "Failed to process document."
            );

        }


        status.innerText =
            `✅ ${data.file_name} processed successfully. ${data.chunks} chunks created.`;


    }

    catch (error) {

        status.innerText =
            `❌ ${error.message}`;

    }

});


// ==========================================
// ASK QUESTION
// ==========================================

chatForm.addEventListener("submit", async function (event) {

    event.preventDefault();


    const question =
        questionInput.value.trim();


    if (!question) {

        return;

    }


    // ======================================
    // ADD USER MESSAGE
    // ======================================

    addMessage(
        question,
        "user"
    );


    questionInput.value = "";


    // ======================================
    // ADD LOADING MESSAGE
    // ======================================

    addMessage(
        "🔎 Searching your document...",
        "assistant"
    );


    try {

        // ==================================
        // SEND QUESTION TO FASTAPI
        // ==================================

        const response = await fetch(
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
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail || "Failed to generate answer."
            );

        }


        // ==================================
        // REMOVE LOADING MESSAGE
        // ==================================

        if (chatMessages.lastElementChild) {

            chatMessages.lastElementChild.remove();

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

        // ==================================
        // REMOVE LOADING MESSAGE
        // ==================================

        if (chatMessages.lastElementChild) {

            chatMessages.lastElementChild.remove();

        }


        // ==================================
        // SHOW ERROR
        // ==================================

        addMessage(
            `❌ ${error.message}`,
            "assistant"
        );

    }

});


// ==========================================
// ADD CHAT MESSAGE
// ==========================================

function addMessage(
    message,
    role
) {

    const messageDiv =
        document.createElement("div");


    messageDiv.className =
        `message ${role}`;


    messageDiv.innerHTML =
        message;


    chatMessages.appendChild(
        messageDiv
    );


    // ======================================
    // AUTO SCROLL
    // ======================================

    chatMessages.scrollTop =
        chatMessages.scrollHeight;

}
