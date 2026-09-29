import { marked } from "https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js";
import DOMPurify from "https://cdn.jsdelivr.net/npm/dompurify@3.3.0/+esm";

import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";


import { auth, db } from "./firebase-config.js";

import {
    collection,
    addDoc,
    serverTimestamp,
    getDocs,
    query,
    orderBy,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";//www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const chatForm = document.querySelector(".chat-input");
const chatInput = document.querySelector(".chat-input input");
const chatMessages = document.querySelector(".chat-messages");
const authContainer = document.querySelector("#auth-container");
const chatContainer = document.querySelector(".chat-container");
const logoutButton = document.querySelector("#logout-button");
const themeToggle = document.getElementById("theme-toggle");
const filePreview = document.getElementById("file-preview");

const fileButton = document.getElementById("file-button");
const fileInput = document.getElementById("file-input");

fileButton.addEventListener("click", function () {
    fileInput.click();
});

fileInput.addEventListener("change", function () {
    const file = fileInput.files[0];

    if (file) {
        filePreview.innerHTML = `
            <div class="selected-file">
                📎 ${file.name}
                <button type="button" id="remove-file">×</button>
            </div>
        `;

        const removeFileButton =
            document.getElementById("remove-file");

        removeFileButton.addEventListener("click", function () {
            fileInput.value = "";
            filePreview.innerHTML = "";
        });
    }
});

themeToggle.addEventListener("click", function () {
    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }
});

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-mode");
}

const googleLoginButton = document.querySelector("#google-login");

const newChatButton =
    document.querySelector("#new-chat-button");

const googleProvider = new GoogleAuthProvider();

let currentConversationId = null;

googleLoginButton.addEventListener("click", async function () {
    try {
        const result = await signInWithPopup(auth, googleProvider);

        console.log(
            "Google sign-in successful:",
            result.user.email
        );

    } catch (error) {
        console.error("Google sign-in error:", error);
        alert(error.message);
    }
});

logoutButton.addEventListener("click", async function () {
    try {
        await signOut(auth);
        console.log("User logged out successfully.");
    } catch (error) {
        console.error("Logout error:", error);
    }
});

onAuthStateChanged(auth, async function (user) {
    authLoading.style.display = "none";

    if (user) {
        authContainer.style.display = "none";
        chatContainer.style.display = "flex";

        const token = await user.getIdToken();

        console.log("Firebase ID token received.");
        console.log("User UID:", user.uid);
        await loadConversations();
    } else {
        authContainer.style.display = "flex";
        chatContainer.style.display = "none";
    }
});

const authLoading =
    document.getElementById("auth-loading");

const loginForm = document.querySelector("#login-form");
const loginEmail = document.querySelector("#login-email");
const loginPassword = document.querySelector("#login-password");
const signupForm = document.querySelector("#signup-form");
const showSignup = document.querySelector("#show-signup");
const signupEmail = document.querySelector("#signup-email");
const signupPassword = document.querySelector("#signup-password");


signupForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = signupEmail.value.trim();
    const password = signupPassword.value;

    try {

        const userCredential =
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

        console.log(
            "Account created:",
            userCredential.user.email
        );

        alert("Account created successfully!");

    } catch (error) {

        console.error("Signup error:", error);

        alert(error.message);

    }

});

showSignup.addEventListener("click", function () {

    loginForm.style.display = "none";
    signupForm.style.display = "flex";

});

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    try {

        const userCredential =
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

        console.log(
            "User signed in:",
            userCredential.user.email
        );

        alert("Login successful!");

    } catch (error) {

        console.error("Login error:", error);

        alert(error.message);

    }

});

// Submit message
chatForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const message = chatInput.value.trim();
    const file = fileInput.files[0];

    if (message === "") {
        return;
    }
    

    addUserMessage(message, file);

        fileInput.value = "";
        filePreview.innerHTML = "";

        chatInput.value = "";

        showThinking();
    sendMessageToServer(message);

});


// Add user message
function addUserMessage(message, file) {

    const messageElement =
        document.createElement("div");

    messageElement.classList.add(
        "message",
        "user-message"
    );

    const messageContent =
        document.createElement("div");

    messageContent.classList.add(
        "message-content"
    );

    const paragraph =
        document.createElement("p");

    paragraph.textContent = message;

    messageContent.appendChild(paragraph);

if (file) {
    const fileElement =
        document.createElement("div");

    fileElement.classList.add("sent-file");

    fileElement.textContent =
        `📎 ${file.name}`;

    messageContent.appendChild(fileElement);
}

    messageElement.appendChild(messageContent);

    chatMessages.appendChild(messageElement);

    scrollToBottom();
}


// Add AI message
function addAIMessage(message) {
    const messageElement =
        document.createElement("div");

    messageElement.classList.add(
        "message",
        "ai-message"
    );

    const formattedMessage =
        DOMPurify.sanitize(
            marked.parse(message)
        );

    messageElement.innerHTML = `
        <div class="message-avatar">🤖</div>

        <div class="message-content">
            ${formattedMessage}
        </div>
    `;

    chatMessages.appendChild(messageElement);

    scrollToBottom();
}


// Thinking indicator
function showThinking() {
    const thinkingElement =
        document.createElement("div");

    thinkingElement.classList.add(
        "message",
        "ai-message"
    );

    thinkingElement.id = "thinking";

    thinkingElement.innerHTML = `
        <div class="message-avatar">🤖</div>

        <div class="message-content">
            <div class="thinking-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;

    chatMessages.appendChild(thinkingElement);

    scrollToBottom();
}


// Remove thinking indicator
function removeThinking() {

    const thinkingElement = document.querySelector("#thinking");

    if (thinkingElement) {
        thinkingElement.remove();
    }
}


// Scroll to bottom
function scrollToBottom() {

    chatMessages.scrollTop = chatMessages.scrollHeight;

}

// async function sendMessageToServer(message) {

//     try {

//         const response = await fetch("/api/chat", {

//             method: "POST",

//             headers: {
//                 "Content-Type": "application/json"
//             },

//             body: JSON.stringify({
//                 message: message
//             })

//         });


//         const data = await response.json();

//         removeThinking();

//         addAIMessage(data.reply);


//     } catch (error) {

//         console.error("Error:", error);

//         removeThinking();

//         addAIMessage(
//             "Sorry, something went wrong. Please try again."
//         );

//     }

// }

async function sendMessageToServer(message) {
    console.log("Sending message to backend:", message);

    try {
        const user = auth.currentUser;

        if (!user) {
            console.error("No authenticated user.");
            return;
        }

        const file = fileInput.files[0];

        console.log("File being sent:", file);

        const token = await user.getIdToken();

        if (!currentConversationId) {
    const conversationRef = await addDoc(
        collection(db, "users", user.uid, "conversations"),
        {
            title: message.length > 40
           ? message.substring(0, 40) + "..."
           : message,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        }
    );

    currentConversationId = conversationRef.id;

    console.log(
        "New conversation created:",
        currentConversationId
    );
}

await addDoc(
    collection(
        db,
        "users",
        user.uid,
        "conversations",
        currentConversationId,
        "messages"
    ),
    {
        role: "user",
        content: message,
        createdAt: serverTimestamp()
    }
);

console.log("User message saved to Firestore.");

        const formData = new FormData();

formData.append("message", message);

if (file) {
    formData.append("file", file);
}

const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
        Authorization: `Bearer ${token}`
    },
    body: formData
});

        console.log("Backend response status:", response.status);

        const data = await response.json();

if (!response.ok) {
    throw new Error(
        data.error || "Server error"
    );
}

console.log(
    "Backend reply:",
    data.reply
);
await addDoc(
    collection(
        db,
        "users",
        user.uid,
        "conversations",
        currentConversationId,
        "messages"
    ),
    {
        role: "assistant",
        content: data.reply,
        createdAt: serverTimestamp()
    }
);

console.log("AI message saved to Firestore.");

await updateDoc(
    doc(
        db,
        "users",
        user.uid,
        "conversations",
        currentConversationId
    ),
    {
        updatedAt: serverTimestamp()
    }
);

console.log("Conversation updated.");

await loadConversations();
removeThinking();
addAIMessage(data.reply);

fileInput.value = "";
filePreview.innerHTML = "";

console.log("File attachment cleared.");

} catch (error) {

    console.error("Error:", error);

    removeThinking();

    addAIMessage(
        "I'm having trouble connecting right now. Please try again in a moment."
    );

}
}

async function loadConversations() {
    const user = auth.currentUser;

    if (!user) {
        return;
    }

    const conversationList =
        document.querySelector("#conversation-list");

    const conversationsQuery = query(
        collection(
            db,
            "users",
            user.uid,
            "conversations"
        ),
        orderBy("updatedAt", "desc")
    );

    const snapshot = await getDocs(conversationsQuery);

    conversationList.innerHTML = "";

    snapshot.forEach(function (conversationDoc) {
        const conversation = conversationDoc.data();

        const conversationWrapper =
    document.createElement("div");

conversationWrapper.classList.add(
    "conversation-wrapper"
);


const conversationButton =
    document.createElement("button");

conversationButton.textContent =
    conversation.title;

conversationButton.classList.add(
    "conversation-item"
);


const deleteButton =
    document.createElement("button");

deleteButton.textContent = "🗑️";

deleteButton.classList.add(
    "delete-conversation"
);

deleteButton.addEventListener(
    "click",
    async function (event) {

        event.stopPropagation();

        const confirmed =
            confirm(
                "Are you sure you want to delete this conversation?"
            );

        if (!confirmed) {
            return;
        }

        const messagesRef = collection(
    db,
    "users",
    user.uid,
    "conversations",
    conversationDoc.id,
    "messages"
);

const messagesSnapshot =
    await getDocs(messagesRef);

for (const messageDoc of messagesSnapshot.docs) {

    await deleteDoc(messageDoc.ref);

}

await deleteDoc(
    doc(
        db,
        "users",
        user.uid,
        "conversations",
        conversationDoc.id
    )
);

        conversationWrapper.remove();

        if (currentConversationId === conversationDoc.id) {
            currentConversationId = null;

            chatMessages.innerHTML = `
                <div class="message ai-message">
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">
                        <p>Hello! 👋</p>
                        <p>I'm Judith AI. How can I help you today?</p>
                    </div>
                </div>
            `;
        }

    }
);


conversationWrapper.appendChild(
    conversationButton
);

conversationWrapper.appendChild(
    deleteButton
);

        conversationButton.addEventListener(
    "click",
    function () {

        document
            .querySelectorAll(".conversation-item")
            .forEach(function (button) {
                button.classList.remove("active");
            });

        conversationButton.classList.add("active");

        loadConversation(conversationDoc.id);
    }
);

        conversationList.appendChild(
    conversationWrapper
);
    });
}



async function loadConversation(conversationId) {
    const user = auth.currentUser;

    if (!user) {
        return;
    }

    currentConversationId = conversationId;

    chatMessages.innerHTML = "";

    const messagesQuery = query(
        collection(
            db,
            "users",
            user.uid,
            "conversations",
            conversationId,
            "messages"
        ),
        orderBy("createdAt", "asc")
    );

    const snapshot = await getDocs(messagesQuery);

    snapshot.forEach(function (doc) {
        const message = doc.data();

        if (message.role === "user") {
            addUserMessage(message.content);
        }

        if (message.role === "assistant") {
            addAIMessage(message.content);
        }
    });

    scrollToBottom();
}

newChatButton.addEventListener("click", function () {
    currentConversationId = null;

    chatMessages.innerHTML = `
        <div class="message ai-message">
            <div class="message-avatar">🤖</div>
            <div class="message-content">
                <p>Hello! 👋</p>
                <p>I'm Judith AI. How can I help you today?</p>
            </div>
        </div>
    `;

    scrollToBottom();

    console.log("New chat started.");
});