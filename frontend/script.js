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
            "/upload",
            {
                method: "POST",
                body: formData
            }
        );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail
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


    addMessage(
        question,
        "user"
    );


    questionInput.value = "";


    addMessage(
        "🔎 Searching your document...",
        "assistant"
    );


    try {

        const response = await fetch(
            "/ask",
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
                data.detail
            );

        }


        // Remove loading message

        chatMessages.lastElementChild.remove();


        // Add answer

        addMessage(
            data.answer,
            "assistant"
        );


        // Add sources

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

        chatMessages.lastElementChild.remove();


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


    chatMessages.scrollTop =
        chatMessages.scrollHeight;

}
